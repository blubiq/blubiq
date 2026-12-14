






import { __, _n, sprintf } from '../i18n';







export type MailClient =
	'original' | 'gmail' | 'outlook' | 'outlook-new' | 'yahoo' | 'apple';

export interface ClientNote {
	key: string;
	text: string;
	 
	tone: 'warn' | 'info';
}

export interface Simulation {
	html: string;
	notes: ClientNote[];
}

 
export const GMAIL_CLIP_BYTES = 102 * 1024;

 
const DROP: Record< Exclude< MailClient, 'original' >, string[] > = {
	gmail: [ 'box-shadow', 'position', 'text-shadow' ],
	outlook: [
		'border-radius',
		'box-shadow',
		'max-width',
		'float',
		'position',
		'opacity',
		'text-shadow',
		'overflow',
	],
	'outlook-new': [ 'position' ],
	yahoo: [ 'position', 'text-shadow' ],
	apple: [],
};







const vmlAttr = ( attrs: string, name: string ): string | undefined =>
	new RegExp( `\\b${ name }="([^"]*)"`, 'i' ).exec( attrs )?.[ 1 ];






const hexColor = ( value?: string ): string | undefined =>
	value && /^#[0-9a-f]{3,8}$/i.test( value ) ? value : undefined;








export function vmlFillCss( fill: string ): string {
	const type = vmlAttr( fill, 'type' ) ?? 'solid';
	const color = hexColor( vmlAttr( fill, 'color' ) );
	const out: string[] = [];
	if ( color ) {
		out.push( `background-color:${ color }` );
	}
	if ( type === 'gradient' ) {
		const to = hexColor( vmlAttr( fill, 'color2' ) );
		const angle =
			( ( Number( vmlAttr( fill, 'angle' ) ) || 0 ) + 90 ) % 360;
		if ( color && to ) {
			out.push(
				`background-image:linear-gradient(${ angle }deg,${ color },${ to })`
			);
		}
	}
	const src = vmlAttr( fill, 'src' );
	if ( src && /^https?:\/\//i.test( src ) ) {
		out.push( `background-image:url('${ src.replace( /'/g, '%27' ) }')` );
		out.push(
			type === 'tile'
				? 'background-repeat:repeat'
				: 'background-size:cover;background-position:center;background-repeat:no-repeat'
		);
	}
	return out.join( ';' );
}












export function drawVml( html: string ): {
	html: string;
	body: string;
	shapes: number;
} {
	let shapes = 0;
	let body = '';
	let out = html.replace(
		/<v:background\b[^>]*>\s*<v:fill\b([^>]*?)\/?>(?:\s*<\/v:fill>)?\s*<\/v:background>/gi,
		( _all: string, fill: string ) => {
			body = vmlFillCss( fill );
			return '';
		}
	);
	out = out.replace(
		/<v:(roundrect|rect)\b([^>]*)>\s*(?:<v:fill\b([^>]*?)\/?>(?:\s*<\/v:fill>)?)?\s*<v:textbox\b[^>]*>/gi,
		( _all: string, shape: string, attrs: string, fill?: string ) => {
			shapes++;
			const width = Number(
				/width:\s*(\d+(?:\.\d+)?)px/i.exec( attrs )?.[ 1 ] ?? 0
			);
			const css: string[] = [ 'display:block' ];
			if ( width ) {
				css.push( `width:${ width }px`, 'max-width:100%' );
			}
			const arc = parseFloat( vmlAttr( attrs, 'arcsize' ) ?? '' );
			if ( shape.toLowerCase() === 'roundrect' && arc > 0 && width ) {
				css.push(
					`border-radius:${ Math.round(
						( arc / 100 ) * ( width / 2 )
					) }px`
				);
			}
			const color = hexColor( vmlAttr( attrs, 'fillcolor' ) );
			if ( color ) {
				css.push( `background-color:${ color }` );
			}
			if ( fill ) {
				css.push( vmlFillCss( fill ) );
			}
			return `<div data-zz-vml-shape="" style="${ css
				.filter( Boolean )
				.join( ';' ) }">`;
		}
	);
	out = out.replace( /<\/v:textbox>\s*<\/v:(?:roundrect|rect)>/gi, '</div>' );
	return { html: out, body, shapes };
}

type Counts = Record< string, number >;









function rewrite(
	client: Exclude< MailClient, 'original' >,
	property: string,
	value: string,
	counts: Counts
): string | null {
	const bump = ( key: string ) =>
		( counts[ key ] = ( counts[ key ] ?? 0 ) + 1 );
	if ( DROP[ client ].includes( property ) ) {
		bump( property );
		return null;
	}
	if ( property === 'background-image' || property === 'background' ) {
		const gradient = /(linear|radial)-gradient\(/i.test( value );
		const image = /url\(/i.test( value );
		
		if ( client === 'outlook' && ( gradient || image ) ) {
			bump( gradient ? 'gradient' : 'background-image' );
			return property === 'background' ? firstColor( value ) : null;
		}
		
		if ( client === 'gmail' && gradient ) {
			bump( 'gradient' );
			const urls = value.match( /url\([^)]*\)/gi );
			return urls ? urls.join( ', ' ) : null;
		}
	}
	if ( client === 'outlook' && /rgba\(/i.test( value ) ) {
		bump( 'rgba' );
		return value.replace(
			/rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,[^)]*\)/gi,
			'rgb($1,$2,$3)'
		);
	}
	return value;
}

 
function firstColor( value: string ): string | null {
	const found = /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/i.exec( value );
	return found ? found[ 0 ] : null;
}








export function rewriteStyle(
	client: Exclude< MailClient, 'original' >,
	style: string,
	counts: Counts
): string {
	const out: string[] = [];
	
	let depth = 0;
	let part = '';
	const parts: string[] = [];
	for ( const char of style ) {
		if ( char === '(' ) {
			depth++;
		} else if ( char === ')' ) {
			depth = Math.max( 0, depth - 1 );
		}
		if ( char === ';' && depth === 0 ) {
			parts.push( part );
			part = '';
		} else {
			part += char;
		}
	}
	parts.push( part );
	for ( const declaration of parts ) {
		const colon = declaration.indexOf( ':' );
		if ( colon < 1 ) {
			continue;
		}
		const property = declaration.slice( 0, colon ).trim().toLowerCase();
		const value = declaration.slice( colon + 1 ).trim();
		const next = rewrite( client, property, value, counts );
		if ( next !== null && next !== '' ) {
			out.push( `${ property }:${ next }` );
		}
	}
	return out.join( ';' );
}







export function simulate( html: string, client: MailClient ): Simulation {
	if ( client === 'original' ) {
		return { html, notes: [] };
	}
	const counts: Counts = {};
	const notes: ClientNote[] = [];
	let source = html;
	let vml = 0;
	let vmlBody = '';
	if ( client === 'outlook' ) {
		
		source = source
			.replace( /<!--\[if !mso\]><!-->[\s\S]*?<!--<!\[endif\]-->/gi, '' )
			.replace(
				/<!--\[if [^\]]*mso[^\]]*\]>([\s\S]*?)<!\[endif\]-->/gi,
				'$1'
			)
			
			.replace( /<noscript>\s*<xml>[\s\S]*?<\/xml>\s*<\/noscript>/gi, '' )
			.replace( /<xml>[\s\S]*?<\/xml>/gi, '' );
		
		const drawn = drawVml( source );
		source = drawn.html.replace( /<\/?(v|o|w):[^>]*>/gi, '' );
		vmlBody = drawn.body;
		vml = drawn.shapes + ( drawn.body ? 1 : 0 );
	}
	const doc = new DOMParser().parseFromString( source, 'text/html' );
	
	const fonts = doc.querySelectorAll( 'link[rel="stylesheet"]' );
	if ( client !== 'apple' && fonts.length ) {
		fonts.forEach( ( link ) => link.remove() );
		notes.push( {
			key: 'fonts',
			tone: 'info',
			text: __(
				'The site’s fonts don’t load: the fallback font (Arial or similar) shows.',
				'blubiq'
			),
		} );
	}
	doc.querySelectorAll< HTMLElement >( '[style]' ).forEach( ( el ) => {
		const original = el.getAttribute( 'style' ) ?? '';
		
		if ( el.hasAttribute( 'data-zz-vml-shape' ) ) {
			return;
		}
		let style = rewriteStyle(
			client as Exclude< MailClient, 'original' >,
			original,
			counts
		);
		
		if (
			client === 'outlook' &&
			el.tagName === 'IMG' &&
			/max-width/i.test( original ) &&
			! /max-width/i.test( style )
		) {
			const width = el.getAttribute( 'width' );
			style += width ? `;width:${ width }px` : ';max-width:100%';
		}
		if ( style ) {
			el.setAttribute( 'style', style );
		} else {
			el.removeAttribute( 'style' );
		}
	} );
	
	
	if ( vmlBody ) {
		doc.body.setAttribute(
			'style',
			`${ doc.body.getAttribute( 'style' ) ?? '' };${ vmlBody }`
		);
	}
	if ( client === 'outlook' ) {
		
		doc.querySelectorAll( '[background]' ).forEach( ( el ) =>
			el.removeAttribute( 'background' )
		);
		
		const gifs = Array.from( doc.querySelectorAll( 'img' ) ).filter(
			( img ) => /\.gif(\?|$)|\/conto|countdown/i.test( img.src )
		);
		if ( gifs.length ) {
			notes.push( {
				key: 'gif',
				tone: 'info',
				text: __(
					'Animated images (including the countdown) stop at the first frame.',
					'blubiq'
				),
			} );
		}
	}
	if ( vml ) {
		notes.push( {
			key: 'vml',
			tone: 'info',
			text: sprintf(
				/* translators: %d: How many backgrounds. */
				_n(
					'%d background (gradient, image or corners) is redrawn for Outlook with VML, the drawing format Outlook understands: here you see it as Outlook draws it.',
					'%d backgrounds (gradients, images or corners) are redrawn for Outlook with VML, the drawing format Outlook understands: here you see them as Outlook draws them.',
					vml,
					'blubiq'
				),
				vml
			),
		} );
	}
	if ( client === 'outlook' ) {
		notes.push( {
			key: 'fix',
			tone: 'info',
			text: __(
				'An element that doesn’t look right here is fixed in the editor: select it and in Advanced › Show only if › Email clients choose “In all except Outlook for Windows”; then make a simpler copy “Only in Outlook for Windows”. The email stays a single one: each client reads its own part.',
				'blubiq'
			),
		} );
	}
	if ( client === 'outlook-new' ) {
		notes.push( {
			key: 'new',
			tone: 'info',
			text: __(
				'The new Outlook for Windows, Outlook for Mac and Outlook.com use the browser engine: they see the normal version (with corners, gradients and background images), not the parts for classic Outlook.',
				'blubiq'
			),
		} );
	}
	let out = '<!DOCTYPE html>' + doc.documentElement.outerHTML;
	if ( client === 'gmail' ) {
		const bytes = new Blob( [ html ] ).size;
		if ( bytes > GMAIL_CLIP_BYTES ) {
			
			const cut = Math.max(
				0,
				Math.floor( out.length * ( GMAIL_CLIP_BYTES / bytes ) )
			);
			out =
				out.slice( 0, cut ) +
				'<div style="padding:16px;font:14px Arial,sans-serif;color:#5f6368">[' +
				__( 'Message clipped', 'blubiq' ) +
				'] <u>' +
				__( 'View entire message', 'blubiq' ) +
				'</u></div>';
			notes.push( {
				key: 'clip',
				tone: 'warn',
				text: sprintf(
					/* translators: %d: Size in KB. */
					__(
						'The email weighs %d KB: above 102 KB Gmail clips it and the bottom is only visible with “View entire message”.',
						'blubiq'
					),
					Math.round( bytes / 1024 )
				),
			} );
		}
	}
	const explain: Record< string, ( n: number ) => string > = {
		'border-radius': ( n ) =>
			sprintf(
				/* translators: %d: How many elements. */
				_n(
					'Rounded corners squared off (%d element): Word’s engine doesn’t draw them.',
					'Rounded corners squared off (%d elements): Word’s engine doesn’t draw them.',
					n,
					'blubiq'
				),
				n
			),
		'box-shadow': ( n ) =>
			sprintf(
				/* translators: %d: How many elements. */
				_n(
					'Shadows removed (%d element).',
					'Shadows removed (%d elements).',
					n,
					'blubiq'
				),
				n
			),
		gradient: ( n ) =>
			sprintf(
				/* translators: %d: How many backgrounds. */
				_n(
					'Gradients not read (%d background): the first color stays.',
					'Gradients not read (%d backgrounds): the first color stays.',
					n,
					'blubiq'
				),
				n
			),
		'background-image': ( n ) =>
			sprintf(
				/* translators: %d: How many backgrounds. */
				_n(
					'Background image not shown (%d): the background color stays.',
					'Background images not shown (%d): the background color stays.',
					n,
					'blubiq'
				),
				n
			),
		'max-width': () =>
			__(
				'Maximum widths ignored: for Outlook, blubiq adds a table as wide as the email, so the width stays right.',
				'blubiq'
			),
		float: () =>
			__(
				'Text around images uses the align attribute, which Outlook reads.',
				'blubiq'
			),
		rgba: () =>
			__(
				'Transparent colors made solid (overlays and tints).',
				'blubiq'
			),
	};
	for ( const [ key, n ] of Object.entries( counts ) ) {
		if ( explain[ key ] ) {
			notes.push( {
				key,
				tone: key === 'max-width' || key === 'float' ? 'info' : 'warn',
				text: explain[ key ]( n ),
			} );
		}
	}
	return { html: out, notes };
}

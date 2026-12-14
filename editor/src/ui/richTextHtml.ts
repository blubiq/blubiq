




import { cleanImageAttrs, highlightColor } from './textImage';

const INLINE_TAGS: Record< string, string > = {
	STRONG: 'strong',
	B: 'strong',
	EM: 'em',
	I: 'em',
	
	U: 'u',
	S: 's',
	STRIKE: 's',
	DEL: 's',
	A: 'a',
	BR: 'br',
	MARK: 'mark',
	SUP: 'sup',
	SUB: 'sub',
	SPAN: 'span',
};
const BLOCK_TAGS: Record< string, string > = {
	P: 'p',
	DIV: 'p',
	H2: 'h2',
	H3: 'h3',
	H4: 'h4',
	H5: 'h5',
	H6: 'h6',
	UL: 'ul',
	OL: 'ol',
	LI: 'li',
	BLOCKQUOTE: 'blockquote',
	IMG: 'img',
};

 
const DROPPED = new Set( [
	'SCRIPT',
	'STYLE',
	'TEMPLATE',
	'IFRAME',
	'OBJECT',
	'SVG',
	'NOSCRIPT',
] );







export function textColor( style: string | null ): string {
	const found = /(?:^|;)\s*color\s*:\s*([^;]+)/i.exec( style ?? '' );
	const value = ( found?.[ 1 ] ?? '' ).trim().toLowerCase();
	return /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.test( value ) ||
		/^var\(--zz-color-[a-z0-9-]{1,40}\)$/.test( value ) ||
		/^rgba?\(\s*[\d.]+%?\s*,\s*[\d.]+%?\s*,\s*[\d.]+%?\s*(?:,\s*[\d.]+%?\s*)?\)$/.test(
			value
		)
		? value
		: '';
}







export function spanStyle( style: string | null ): string {
	const out: string[] = [];
	const color = textColor( style );
	if ( color ) {
		out.push( `color:${ color }` );
	}
	const size = /(?:^|;)\s*font-size\s*:\s*([\d.]+)em\s*(?:;|$)/i.exec(
		style ?? ''
	);
	const em = Number( size?.[ 1 ] );
	if ( size && em >= 0.3 && em <= 5 ) {
		out.push( `font-size:${ Math.round( em * 100 ) / 100 }em` );
	}
	const font =
		/(?:^|;)\s*font-family\s*:\s*var\(--zz-font-(heading|body|accent|subheading)\)\s*(?:;|$)/i.exec(
			style ?? ''
		);
	if ( font ) {
		out.push( `font-family:var(--zz-font-${ font[ 1 ].toLowerCase() })` );
	}
	return out.join( ';' );
}






export function markColor( style: string | null ): string {
	const found = /(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/i.exec(
		style ?? ''
	);
	return found ? highlightColor( found[ 1 ] ) : '';
}

const escapeText = ( text: string ) =>
	text
		.replace( /&/g, '&amp;' )
		.replace( /</g, '&lt;' )
		.replace( />/g, '&gt;' );

 
export type BlockAlign = 'left' | 'center' | 'right' | 'justify';

 
export const ALIGNABLE = [
	'p',
	'h2',
	'h3',
	'h4',
	'h5',
	'h6',
	'li',
	'blockquote',
];







export function blockAlign( el: Element ): BlockAlign | '' {
	const found = /(?:^|\s)zz-align-(left|center|right|justify)(?:\s|$)/.exec(
		el.getAttribute( 'class' ) ?? ''
	);
	if ( found ) {
		return found[ 1 ] as BlockAlign;
	}
	const css =
		/(?:^|;)\s*text-align\s*:\s*(left|center|right|justify|start|end)\b/i.exec(
			el.getAttribute( 'style' ) ?? ''
		) ??
		/^(left|center|right|justify)$/i.exec(
			el.getAttribute( 'align' ) ?? ''
		);
	if ( ! css ) {
		return '';
	}
	const value = css[ 1 ].toLowerCase();
	if ( value === 'start' ) {
		return 'left';
	}
	return ( value === 'end' ? 'right' : value ) as BlockAlign;
}








export function cleanRichHtml( root: Node, allowBlock: boolean ): string {
	let out = '';
	root.childNodes.forEach( ( child ) => {
		if ( child.nodeType === 3 ) {
			out += escapeText( child.textContent ?? '' );
			return;
		}
		if ( child.nodeType !== 1 ) {
			return;
		}
		const el = child as HTMLElement;
		if ( DROPPED.has( el.tagName ) ) {
			return;
		}
		const tag =
			INLINE_TAGS[ el.tagName ] ??
			( allowBlock ? BLOCK_TAGS[ el.tagName ] : undefined );
		const inner = cleanRichHtml( el, allowBlock );
		if ( ! tag ) {
			
			out +=
				! allowBlock && BLOCK_TAGS[ el.tagName ]
					? ` ${ inner }`
					: inner;
			return;
		}
		if ( tag === 'br' ) {
			out += '<br>';
			return;
		}
		
		if ( tag === 'img' ) {
			const src = el.getAttribute( 'src' ) ?? '';
			if ( ! /^(https?:)?\/\//i.test( src ) && ! src.startsWith( '/' ) ) {
				return;
			}
			const quote = ( value: string ) => value.replace( /"/g, '&quot;' );
			let img = `<img src="${ quote( src ) }" alt="${ quote(
				el.getAttribute( 'alt' ) ?? ''
			) }"`;
			for ( const name of [ 'width', 'height' ] ) {
				const value = el.getAttribute( name ) ?? '';
				if ( /^\d{1,5}$/.test( value ) ) {
					img += ` ${ name }="${ value }"`;
				}
			}
			
			out += `${ img }${ cleanImageAttrs( el ) } loading="lazy">`;
			return;
		}
		if ( tag === 'span' && ! inner ) {
			return;
		}
		let attrs = '';
		
		if ( tag === 'span' ) {
			const style = spanStyle( el.getAttribute( 'style' ) );
			if ( style ) {
				attrs += ` style="${ style }"`;
			}
		}
		
		if ( tag === 'mark' ) {
			const color = markColor( el.getAttribute( 'style' ) );
			if ( color ) {
				attrs += ` style="background-color:${ color }"`;
			}
		}
		
		if ( ALIGNABLE.includes( tag ) ) {
			const align = blockAlign( el );
			if ( align ) {
				attrs += ` class="zz-align-${ align }"`;
			}
		}
		if ( tag === 'a' ) {
			
			for ( const name of [ 'href', 'target', 'rel', 'title' ] ) {
				const value = el.getAttribute( name );
				if ( value ) {
					attrs += ` ${ name }="${ value.replace( /"/g, '&quot;' ) }"`;
				}
			}
		}
		out += `<${ tag }${ attrs }>${ inner }</${ tag }>`;
	} );
	return out;
}

 
const BLOCK = /^\s*<(p|h[1-6]|ul|ol|blockquote|div)[\s>]/i;

const escapeHtml = ( text: string ): string =>
	text
		.replace( /&/g, '&amp;' )
		.replace( /</g, '&lt;' )
		.replace( />/g, '&gt;' )
		.replace( /"/g, '&quot;' );








export function toEditable( html: string, inline = false ): string {
	
	const value = html.replace( />\s*\n\s*</g, '><' ).trim();
	if ( inline ) {
		return value;
	}
	if ( ! value ) {
		return '<p><br></p>';
	}
	return BLOCK.test( value ) ? value : `<p>${ value }</p>`;
}









export function fromEditable( html: string, inline = false ): string {
	
	const body = new DOMParser().parseFromString( html, 'text/html' ).body;
	let out = cleanRichHtml( body, ! inline )
		
		.replace( /<span>([\s\S]*?)<\/span>/gi, '$1' );
	if ( inline ) {
		out = out.replace( /\s+/g, ' ' ).replace( /(<br>\s*)+$/i, '' );
	}
	
	out = out.replace( /<p><\/p>/gi, '' );
	
	out = out.replace( /(<p>(\s|\u00a0|<br>)*<\/p>\s*)+$/i, '' );
	
	out = out.replace( /<br>(\s*<\/p>\s*)$/i, '$1' );
	const text = out
		.replace( /<[^>]+>/g, '' )
		.replace( /\u00a0|&nbsp;/g, ' ' )
		.trim();
	return text ? out.trim() : '';
}

 
const BLOCK_END = /<\/(p|h[2-6]|ul|ol|li|blockquote)>\s*/gi;








export function prettyHtml( html: string ): string {
	return html
		.replace( /\s*\n\s*/g, '' )
		.replace( BLOCK_END, ( closing ) => `${ closing.trim() }\n` )
		.replace(
			/<(ul|ol|blockquote)>\s*/gi,
			( open ) => `${ open.trim() }\n`
		)
		.replace( /<br>(?!\n)/gi, '<br>\n' )
		.trim();
}








export function pasteToHtml( text: string, inline = false ): string {
	if ( inline ) {
		return escapeHtml( text.replace( /\s+/g, ' ' ).trim() );
	}
	const paragraphs = text
		.replace( /\r\n?/g, '\n' )
		.split( /\n\s*\n/ )
		.map( ( block ) => block.trim() )
		.filter( Boolean );
	if ( paragraphs.length < 2 ) {
		return escapeHtml( text.trim() ).replace( /\n/g, '<br>' );
	}
	return paragraphs
		.map(
			( block ) =>
				`<p>${ escapeHtml( block ).replace( /\n/g, '<br>' ) }</p>`
		)
		.join( '' );
}









export function linkHref( input: string ): string | null {
	const url = input.trim();
	if ( ! url ) {
		return null;
	}
	if ( /^(https?:|mailto:|tel:|\/|#|\?)/i.test( url ) ) {
		return url;
	}
	if ( /^[a-z][a-z0-9+.-]*:/i.test( url ) ) {
		return null;
	}
	if ( /^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test( url ) ) {
		return `mailto:${ url }`;
	}
	return `https://${ url }`;
}









export function plainToInline( value: string ): string {
	if ( /<[a-z][^>]*>/i.test( value ) ) {
		return value;
	}
	return value
		.replace( /&(?![a-z]+;|#\d+;)/gi, '&amp;' )
		.replace( /</g, '&lt;' )
		.replace( />/g, '&gt;' )
		.replace( /\r?\n/g, '<br>' );
}










import { cleanRichHtml, linkHref } from './richTextHtml';

 
const DROP = new Set( [
	'HEAD',
	'STYLE',
	'SCRIPT',
	'META',
	'LINK',
	'TITLE',
	'XML',
	'IMG',
	'SVG',
	'OBJECT',
	'IFRAME',
	'TEMPLATE',
	'NOSCRIPT',
	'BUTTON',
	'INPUT',
	'SELECT',
	'TEXTAREA',
] );

const BLOCKS = 'p|h[2-6]|ul|ol|li|blockquote';

const escapeText = ( text: string ) =>
	text
		.replace( /&/g, '&amp;' )
		.replace( /</g, '&lt;' )
		.replace( />/g, '&gt;' );

 
interface Look {
	bold?: boolean;
	italic?: boolean;
	underline?: boolean;
	strike?: boolean;
	vertical?: 'sup' | 'sub';
	hidden?: boolean;
	listMarker?: boolean;
	list?: number;
}

function look( el: HTMLElement ): Look {
	const style = ( el.getAttribute( 'style' ) ?? '' ).toLowerCase();
	const out: Look = {};
	const prop = ( name: string ) =>
		new RegExp( `(?:^|;)\\s*${ name }\\s*:\\s*([^;]+)` )
			.exec( style )?.[ 1 ]
			?.trim();
	const weight = prop( 'font-weight' );
	if ( weight ) {
		out.bold = /bold|bolder|[6-9]00/.test( weight );
	}
	const fontStyle = prop( 'font-style' );
	if ( fontStyle ) {
		out.italic = /italic|oblique/.test( fontStyle );
	}
	const decoration =
		( prop( 'text-decoration' ) ?? '' ) +
		' ' +
		( prop( 'text-decoration-line' ) ?? '' );
	if ( decoration.includes( 'underline' ) ) {
		out.underline = true;
	}
	if ( decoration.includes( 'line-through' ) ) {
		out.strike = true;
	}
	const vertical = prop( 'vertical-align' );
	if ( vertical === 'super' ) {
		out.vertical = 'sup';
	} else if ( vertical === 'sub' ) {
		out.vertical = 'sub';
	}
	if ( prop( 'display' ) === 'none' || prop( 'mso-hide' ) === 'all' ) {
		out.hidden = true;
	}
	const list = prop( 'mso-list' );
	if ( list === 'ignore' ) {
		
		out.listMarker = true;
	} else if ( list ) {
		out.list = Number( /level(\d+)/.exec( list )?.[ 1 ] ?? 1 );
	}
	return out;
}

 
function wrap( html: string, l: Look, el: HTMLElement ): string {
	if ( ! html ) {
		return html;
	}
	let out = html;
	if ( l.vertical ) {
		out = `<${ l.vertical }>${ out }</${ l.vertical }>`;
	}
	
	if ( l.underline && ! el.closest( 'a' ) ) {
		out = `<u>${ out }</u>`;
	}
	if ( l.strike ) {
		out = `<s>${ out }</s>`;
	}
	if ( l.italic ) {
		out = `<em>${ out }</em>`;
	}
	if ( l.bold ) {
		out = `<strong>${ out }</strong>`;
	}
	return out;
}

 
interface ListItem {
	level: number;
	ordered: boolean;
	html: string;
}

 
export function buildList( items: ListItem[] ): string {
	let out = '';
	const open: string[] = [];
	items.forEach( ( item ) => {
		const level = Math.max( 1, Math.min( 9, item.level ) );
		while ( open.length > level ) {
			out += `</li></${ open.pop() }>`;
		}
		if ( open.length === level ) {
			out += '</li>';
		}
		while ( open.length < level ) {
			const tag = item.ordered ? 'ol' : 'ul';
			out += `<${ tag }>`;
			open.push( tag );
			if ( open.length < level ) {
				out += '<li>';
			}
		}
		out += `<li>${ item.html }`;
	} );
	while ( open.length ) {
		out += `</li></${ open.pop() }>`;
	}
	return out;
}

 
function orderedMarker( el: HTMLElement ): boolean {
	const marker = Array.from( el.querySelectorAll( 'span' ) ).find(
		( span ) => look( span ).listMarker
	);
	const text = ( marker?.textContent ?? '' ).replace( /\u00a0/g, ' ' ).trim();
	return /^\(?([0-9]+|[a-z]|[ivxlc]+)[.)]/i.test( text );
}

const isEmpty = ( html: string ) =>
	! html
		.replace( /<br>/g, 'x' )
		.replace( /<[^>]+>/g, '' )
		.replace( /&nbsp;|\u00a0|\s/g, '' );

function children( parent: Node ): string {
	let out = '';
	let list: ListItem[] = [];
	const flush = () => {
		if ( list.length ) {
			out += buildList( list );
			list = [];
		}
	};
	parent.childNodes.forEach( ( child ) => {
		if ( child.nodeType === 1 ) {
			const el = child as HTMLElement;
			const l = look( el );
			if ( l.list && /^(P|DIV|H[1-6])$/.test( el.tagName ) ) {
				list.push( {
					level: l.list,
					ordered: orderedMarker( el ),
					html: children( el ).trim(),
				} );
				return;
			}
		} else if (
			child.nodeType === 3 &&
			list.length &&
			! ( child.textContent ?? '' ).trim()
		) {
			
			return;
		}
		flush();
		out += node( child );
	} );
	flush();
	return out;
}

function node( child: Node ): string {
	if ( child.nodeType === 3 ) {
		
		return escapeText(
			( child.textContent ?? '' ).replace( /\s*[\r\n]+\s*/g, ' ' )
		);
	}
	if ( child.nodeType !== 1 ) {
		return '';
	}
	const el = child as HTMLElement;
	const tag = el.tagName.toUpperCase();
	if ( DROP.has( tag ) ) {
		return '';
	}
	const l = look( el );
	if ( l.hidden || l.listMarker ) {
		return '';
	}
	if ( tag === 'BR' ) {
		return '<br>';
	}
	const inner = children( el );
	switch ( tag ) {
		case 'B':
		case 'STRONG':
			
			return l.bold === false
				? wrap( inner, { ...l, bold: false }, el )
				: wrap( inner, { ...l, bold: true }, el );
		case 'I':
		case 'EM':
			return wrap( inner, { ...l, italic: l.italic !== false }, el );
		case 'U':
		case 'INS':
			return wrap( inner, { ...l, underline: true }, el );
		case 'S':
		case 'STRIKE':
		case 'DEL':
			return wrap( inner, { ...l, strike: true }, el );
		case 'SUP':
		case 'SUB':
			return wrap(
				inner,
				{ ...l, vertical: tag === 'SUP' ? 'sup' : 'sub' },
				el
			);
		case 'A': {
			const raw = el.getAttribute( 'href' ) ?? '';
			
			const href =
				raw && ! raw.startsWith( '#' ) ? linkHref( raw ) : null;
			if ( ! href || ! inner.trim() ) {
				return wrap( inner, l, el );
			}
			const blank =
				el.getAttribute( 'target' ) === '_blank'
					? ' target="_blank" rel="noopener"'
					: '';
			return `<a href="${ href.replace( /"/g, '&quot;' ) }"${ blank }>${ wrap(
				inner,
				{ ...l, underline: false },
				el
			) }</a>`;
		}
		case 'H1':
		case 'H2':
		case 'H3':
		case 'H4':
		case 'H5':
		case 'H6': {
			
			const level = Math.max( 2, Number( tag[ 1 ] ) );
			return isEmpty( inner )
				? ''
				: `<h${ level }>${ wrap( inner, l, el ).trim() }</h${ level }>`;
		}
		case 'P':
		case 'DIV': {
			const cls = el.className;
			if ( /MsoTitle\b/.test( cls ) && ! isEmpty( inner ) ) {
				return `<h2>${ inner.trim() }</h2>`;
			}
			if ( /MsoSubtitle\b/.test( cls ) && ! isEmpty( inner ) ) {
				return `<h3>${ inner.trim() }</h3>`;
			}
			if (
				/MsoQuote|MsoIntenseQuote/.test( cls ) &&
				! isEmpty( inner )
			) {
				return `<blockquote><p>${ inner.trim() }</p></blockquote>`;
			}
			
			if (
				tag === 'DIV' &&
				new RegExp( `<(${ BLOCKS })[\\s>]` ).test( inner )
			) {
				return inner;
			}
			
			return isEmpty( inner )
				? '<p><br></p>'
				: `<p>${ wrap( inner, l, el ).trim() }</p>`;
		}
		case 'UL':
		case 'OL':
		case 'BLOCKQUOTE':
			return `<${ tag.toLowerCase() }>${ inner }</${ tag.toLowerCase() }>`;
		case 'LI':
			return `<li>${ wrap( inner, l, el ).trim() }</li>`;
		case 'TR': {
			
			const cells = Array.from( el.children )
				.map( ( cell ) =>
					children( cell )
						.replace(
							new RegExp( `</?(${ BLOCKS })[^>]*>`, 'g' ),
							' '
						)
						.trim()
				)
				.filter( Boolean );
			return cells.length ? `<p>${ cells.join( ' · ' ) }</p>` : '';
		}
		default:
			return wrap( inner, l, el );
	}
}







export function pastedHtml( html: string, inline = false ): string {
	const source = html
		
		.replace( /<!--\[if[\s\S]*?<!\[endif\]-->/gi, '' )
		.replace( /<!\[(?:if|endif)[^>]*\]>/gi, '' );
	
	const body = new DOMParser().parseFromString( source, 'text/html' ).body;
	let out = children( body )
		
		.replace( new RegExp( `\\s+(<\\/?(${ BLOCKS })[\\s>])`, 'g' ), '$1' )
		.replace( new RegExp( `(<\\/(${ BLOCKS })>)\\s+`, 'g' ), '$1' )
		
		.replace(
			new RegExp( `(<\\/(${ BLOCKS })>)<br>`, 'g' ),
			'$1<p><br></p>'
		)
		.trim();
	
	for ( let i = 0; i < 3; i++ ) {
		out = out.replace( /<\/(strong|em|u|s|sup|sub)><\1>/g, '' );
	}
	
	out = out
		.replace( /^(<p><br><\/p>)+/, '' )
		.replace( /(<p><br><\/p>)+$/, '' );
	if ( inline ) {
		out = out.replace( /<p><br><\/p>|<br>/g, ' ' );
	}
	const clean = new DOMParser().parseFromString( out, 'text/html' ).body;
	const result = cleanRichHtml( clean, ! inline );
	return inline ? result.replace( /\s+/g, ' ' ).trim() : result;
}







export function hasRichHtml( html: string ): boolean {
	return /<(p|h[1-6]|ul|ol|li|b|strong|i|em|u|a|br|span|div|table)[\s>]/i.test(
		html
	);
}

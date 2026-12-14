











 
const STYLE_PROPERTIES: Record< string, RegExp > = {
	background: /^background(-color|-image)?$/,
	padding: /^padding(-(top|right|bottom|left|block|inline)(-start|-end)?)?$/,
	margin: /^margin(-(top|right|bottom|left|block|inline)(-start|-end)?)?$/,
	radius: /^border(-(top|bottom)-(left|right))?-radius$/,
	border: /^border(-(top|right|bottom|left))?(-(width|color|style))?$/,
	shadow: /^box-shadow$/,
	color: /^color$/,
	typography:
		/^(color|font(-size|-weight|-family|-style)?|line-height|letter-spacing|text-transform|text-decoration)$/,
	textAlign: /^text-align$/,
	width: /^width$/,
	maxWidth: /^max-width$/,
	height: /^height$/,
	minHeight: /^min-height$/,
	opacity: /^opacity$/,
	gap: /^(row-|column-)?gap$/,
	direction: /^flex-direction$/,
	justify: /^justify-content$/,
	align: /^align-items$/,
	overflow: /^overflow(-x|-y)?$/,
	position: /^(position|top|right|bottom|left|inset|z-index)$/,
};

 
const HIDING: Record< string, RegExp > = {
	display: /^none\b/i,
	visibility: /^hidden\b/i,
	opacity: /^(0+(\.0*)?|\.0+)%?(\s*!important)?$/i,
};

export interface CodeConflict {
	 
	key: string;
	 
	properties: string[];
	 
	hover: boolean;
}

interface Declaration {
	property: string;
	value: string;
	 
	selector: string;
}







function rules( css: string ): { selector: string; body: string }[] {
	const text = css.replace( /\/\*[\s\S]*?(\*\/|$)/g, '' );
	const out: { selector: string; body: string }[] = [];
	let loose = '';
	let pos = 0;
	while ( pos < text.length ) {
		const open = text.indexOf( '{', pos );
		const semi = text.indexOf( ';', pos );
		if ( semi !== -1 && ( open === -1 || semi < open ) ) {
			loose += text.slice( pos, semi + 1 );
			pos = semi + 1;
			continue;
		}
		if ( open === -1 ) {
			loose += text.slice( pos );
			break;
		}
		let depth = 1;
		let close = open + 1;
		while ( close < text.length && depth > 0 ) {
			if ( text[ close ] === '{' ) {
				depth++;
			} else if ( text[ close ] === '}' ) {
				depth--;
			}
			close++;
		}
		const selector = text.slice( pos, open ).trim();
		const body = text.slice( open + 1, close - 1 );
		pos = close;
		if ( /^@(media|supports|container|layer)\b/i.test( selector ) ) {
			out.push( ...rules( body ) );
		} else if ( selector && ! selector.startsWith( '@' ) ) {
			out.push( { selector, body } );
		}
	}
	if ( loose.trim() ) {
		out.unshift( { selector: '', body: loose } );
	}
	return out;
}

 
function declarations( body: string, selector: string ): Declaration[] {
	return body
		.replace( /\{[^{}]*\}/g, '' )
		.split( ';' )
		.map( ( part ) => {
			const colon = part.indexOf( ':' );
			return colon > 0
				? {
						property: part.slice( 0, colon ).trim().toLowerCase(),
						value: part.slice( colon + 1 ).trim(),
						selector,
					}
				: null;
		} )
		.filter(
			( d ): d is Declaration => !! d && /^[a-z-]+$/.test( d.property )
		);
}

 
function onElement( selector: string ): 'self' | 'hover' | null {
	const parts = selector.split( ',' ).map( ( s ) => s.trim() );
	if (
		parts.some(
			( s ) => s === '' || s === '&' || /^(:root|html|body)$/.test( s )
		)
	) {
		return 'self';
	}
	if (
		parts.some( ( s ) =>
			/^&:(hover|focus-visible|focus-within)$/.test( s )
		)
	) {
		return 'hover';
	}
	return null;
}

 
export function elementDeclarations(
	css: string | undefined
): ( Declaration & { on: 'self' | 'hover' } )[] {
	if ( ! css?.trim() ) {
		return [];
	}
	return rules( css ).flatMap( ( rule ) => {
		const on = onElement( rule.selector );
		return on
			? declarations( rule.body, rule.selector ).map( ( d ) => ( {
					...d,
					on,
				} ) )
			: [];
	} );
}

 
function hasValue( value: unknown ): boolean {
	if ( value === undefined || value === null || value === '' ) {
		return false;
	}
	if ( typeof value === 'object' ) {
		return Object.values( value as Record< string, unknown > ).some(
			hasValue
		);
	}
	return true;
}






export function codeConflicts(
	style: Record< string, unknown > | undefined
): CodeConflict[] {
	const css =
		typeof style?.customCss === 'string' ? style.customCss : undefined;
	const found = elementDeclarations( css );
	if ( ! found.length || ! style ) {
		return [];
	}
	const hoverStyle = ( style.hover ?? {} ) as Record< string, unknown >;
	const out: CodeConflict[] = [];
	for ( const [ key, pattern ] of Object.entries( STYLE_PROPERTIES ) ) {
		const normal = hasValue( style[ key ] )
			? found.filter(
					( d ) => d.on === 'self' && pattern.test( d.property )
				)
			: [];
		
		const hoverKey = key === 'typography' ? 'color' : key;
		const hover = hasValue( hoverStyle[ hoverKey ] )
			? found.filter(
					( d ) => d.on === 'hover' && pattern.test( d.property )
				)
			: [];
		if ( normal.length ) {
			out.push( {
				key,
				properties: [ ...new Set( normal.map( ( d ) => d.property ) ) ],
				hover: false,
			} );
		}
		if ( hover.length ) {
			out.push( {
				key,
				properties: [ ...new Set( hover.map( ( d ) => d.property ) ) ],
				hover: true,
			} );
		}
	}
	return out;
}







export function hidingDeclarations( css: string | undefined ): string[] {
	return elementDeclarations( css )
		.filter(
			( d ) =>
				d.on === 'self' && HIDING[ d.property ]?.test( d.value.trim() )
		)
		.map( ( d ) => `${ d.property }: ${ d.value.trim() }` );
}










export function withoutProperties(
	css: string,
	properties: string[],
	hover = false
): string {
	const drop = new Set( properties );
	const clean = ( body: string ) =>
		body
			.split( ';' )
			.filter( ( part ) => {
				const colon = part.indexOf( ':' );
				return (
					colon <= 0 ||
					part.includes( '{' ) ||
					! drop.has( part.slice( 0, colon ).trim().toLowerCase() )
				);
			} )
			.join( ';' );
	const rewrite = ( text: string ): string => {
		let out = '';
		let loose = '';
		let pos = 0;
		const flushLoose = () => {
			if ( loose ) {
				out += hover ? loose : clean( loose );
				loose = '';
			}
		};
		while ( pos < text.length ) {
			const open = text.indexOf( '{', pos );
			const semi = text.indexOf( ';', pos );
			if ( semi !== -1 && ( open === -1 || semi < open ) ) {
				loose += text.slice( pos, semi + 1 );
				pos = semi + 1;
				continue;
			}
			if ( open === -1 ) {
				loose += text.slice( pos );
				break;
			}
			flushLoose();
			let depth = 1;
			let close = open + 1;
			while ( close < text.length && depth > 0 ) {
				if ( text[ close ] === '{' ) {
					depth++;
				} else if ( text[ close ] === '}' ) {
					depth--;
				}
				close++;
			}
			const head = text.slice( pos, open );
			const selector = head.trim();
			const body = text.slice( open + 1, close - 1 );
			pos = close;
			if ( /^@(media|supports|container|layer)\b/i.test( selector ) ) {
				out += `${ head }{${ rewrite( body ) }}`;
				continue;
			}
			const on = onElement( selector );
			if ( ( on === 'self' && ! hover ) || ( on === 'hover' && hover ) ) {
				const kept = clean( body );
				if ( kept.replace( /[\s;]/g, '' ) ) {
					out += `${ head }{${ kept }}`;
				}
				continue;
			}
			out += `${ head }{${ body }}`;
		}
		flushLoose();
		return out;
	};
	return rewrite( css )
		.replace( /\n{3,}/g, '\n\n' )
		.replace( /;\s*;/g, ';' )
		.trim();
}

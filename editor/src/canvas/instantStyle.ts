













import { canvasNode } from './frame';
import { isLength } from '../inspector/freeValues';

 
export type InstantDecls = Record< string, string >;

const TOKEN = /^[a-z0-9][a-z0-9-]*$/;
const COLOR_LITERAL =
	/^(#|rgb|hsl|oklch|oklab|lab|lch|color\(|transparent$|currentcolor$)/i;
const LENGTH = /^-?\d*\.?\d+[a-z%]*$/i;

 
export function colorCss( value: string ): string | null {
	if ( COLOR_LITERAL.test( value ) ) {
		return value;
	}
	return TOKEN.test( value ) ? `var(--zz-color-${ value })` : null;
}

 
const tokenOr = ( group: string, value: string ): string =>
	TOKEN.test( value ) && ! LENGTH.test( value )
		? `var(--zz-${ group }-${ value })`
		: value;

const ALIGN: Record< string, string > = {
	start: 'flex-start',
	end: 'flex-end',
	center: 'center',
	stretch: 'stretch',
	baseline: 'baseline',
};

const ALIGN_TEXT: Record< string, string > = {
	start: 'start',
	center: 'center',
	end: 'end',
};

const JUSTIFY: Record< string, string > = {
	start: 'flex-start',
	end: 'flex-end',
	center: 'center',
	between: 'space-between',
	around: 'space-around',
	evenly: 'space-evenly',
};

const FONT_STYLES = [ 'normal', 'italic', 'oblique' ];

const SIDES = [ 'top', 'right', 'bottom', 'left' ] as const;








function tokenOrLength( group: string, value: unknown ): string | null {
	if ( typeof value !== 'string' && typeof value !== 'number' ) {
		return null;
	}
	const text = String( value );
	if ( isLength( text ) ) {
		return text;
	}
	return TOKEN.test( text ) ? `var(--zz-${ group }-${ text })` : null;
}

 
const lengthCss = ( value: unknown ): string | null =>
	typeof value === 'string' && isLength( value ) ? value : null;









function boxCss(
	value: unknown,
	all: string,
	side: ( name: string ) => string
): InstantDecls | null {
	if ( typeof value === 'object' && value !== null ) {
		const out: InstantDecls = {};
		for ( const name of SIDES ) {
			const css = tokenOrLength(
				'space',
				( value as Record< string, unknown > )[ name ]
			);
			if ( css ) {
				out[ side( name ) ] = css;
			}
		}
		return Object.keys( out ).length ? out : null;
	}
	const css = tokenOrLength( 'space', value );
	return css ? { [ all ]: css } : null;
}

 
const one = ( property: string, css: string | null ): InstantDecls | null =>
	css ? { [ property ]: css } : null;












export function instantCss(
	key: string,
	value: unknown,
	type: string,
	font?: ( key: string ) => string | undefined
): InstantDecls | null {
	if ( value === undefined || value === null || value === '' ) {
		return null;
	}
	const text = String( value );
	switch ( key ) {
		case 'color':
		case 'background.color':
		case 'border.color': {
			const color = colorCss( text );
			const property = {
				color: 'color',
				'background.color': 'background-color',
				'border.color': 'border-color',
			}[ key ];
			return color ? { [ property ]: color } : null;
		}
		case 'textAlign':
			
			return type === 'image' ? null : { 'text-align': text };
		case 'typography.weight':
			return /^\d{3}$/.test( text ) ? { 'font-weight': text } : null;
		case 'typography.transform':
			return { 'text-transform': text };
		case 'typography.style':
			return FONT_STYLES.includes( text ) ? { 'font-style': text } : null;
		case 'typography.italic':
			return { 'font-style': value ? 'italic' : 'normal' };
		case 'typography.lineHeight':
			return { 'line-height': text };
		case 'typography.font': {
			if ( ! TOKEN.test( text ) ) {
				return null;
			}
			const family = font?.( text );
			return {
				'font-family': family
					? `var(--zz-font-${ text }, ${ family })`
					: `var(--zz-font-${ text })`,
			};
		}
		case 'align':
			return ALIGN[ text ]
				? {
						'align-items': ALIGN[ text ],
						'--zz-align-text': ALIGN_TEXT[ text ] ?? 'match-parent',
					}
				: null;
		case 'justify':
			return JUSTIFY[ text ]
				? { 'justify-content': JUSTIFY[ text ] }
				: null;
		case 'direction':
			return {
				'flex-direction': text,
				'--zz-row-text': text.startsWith( 'row' )
					? 'match-parent'
					: 'initial',
			};
		case 'wrap':
			return { 'flex-wrap': value ? 'wrap' : 'nowrap' };
		case 'radius':
			if ( typeof value === 'object' ) {
				
				const corners = value as Record< string, unknown >;
				return {
					'border-radius': [
						'topLeft',
						'topRight',
						'bottomRight',
						'bottomLeft',
					]
						.map(
							( corner ) =>
								tokenOrLength( 'radius', corners[ corner ] ) ??
								'0'
						)
						.join( ' ' ),
					overflow: 'hidden',
				};
			}
			return { 'border-radius': tokenOr( 'radius', text ) };
		case 'shadow':
			return { 'box-shadow': tokenOr( 'shadow', text ) };
		case 'border.style':
			return { 'border-style': text };
		case 'overflow':
			return { overflow: text };
		
		case 'margin':
			return boxCss( value, 'margin', ( side ) => `margin-${ side }` );
		case 'padding':
			return boxCss( value, 'padding', ( side ) => `padding-${ side }` );
		case 'border.width':
			return boxCss(
				value,
				'border-width',
				( side ) => `border-${ side }-width`
			);
		case 'gap':
			return one( 'gap', tokenOrLength( 'space', value ) );
		case 'width':
			return one( 'width', lengthCss( value ) );
		case 'minHeight':
			return one( 'min-height', lengthCss( value ) );
		case 'height':
			
			return one(
				type === 'image' ? '--zz-image-height' : 'height',
				lengthCss( value )
			);
		case 'maxWidth':
			return one(
				type === 'image' ? '--zz-image-max' : 'max-width',
				tokenOrLength( 'container', value )
			);
		case 'contentWidth':
			
			return one( 'max-width', tokenOrLength( 'container', value ) );
		case 'typography.size':
			return one( 'font-size', lengthCss( value ) );
		case 'typography.letterSpacing':
			return one( 'letter-spacing', lengthCss( value ) );
		case 'typography.wordSpacing':
			return one( 'word-spacing', lengthCss( value ) );
		case 'position.top':
		case 'position.right':
		case 'position.bottom':
		case 'position.left':
			return one( key.slice( 'position.'.length ), lengthCss( value ) );
		case 'position.zIndex':
			return /^-?\d+$/.test( text ) ? { 'z-index': text } : null;
		case 'opacity':
			return Number.isFinite( Number( value ) )
				? { opacity: String( Number( value ) ) }
				: null;
		default:
			return null;
	}
}










export function applyInstant(
	id: string,
	decls: InstantDecls,
	inner = false
): void {
	const target = targetOf( canvasNode( id ), inner );
	if ( target ) {
		setDecls( target, decls );
	}
}

 
function targetOf(
	el: HTMLElement | null | undefined,
	inner: boolean
): HTMLElement | null {
	if ( ! el ) {
		return null;
	}
	return inner
		? el.querySelector< HTMLElement >( ':scope > .zz-section__inner' )
		: el;
}

 
const stamps = new WeakMap< HTMLElement, Map< string, number > >();
let clock = 0;

 
function setDecls( target: HTMLElement, decls: InstantDecls ): void {
	const own = stamps.get( target ) ?? new Map< string, number >();
	stamps.set( target, own );
	const stamp = ++clock;
	for ( const [ property, value ] of Object.entries( decls ) ) {
		target.style.setProperty( property, value );
		own.set( property, stamp );
	}
	target.ownerDocument.defaultView?.setTimeout( () => {
		if ( ! target.isConnected ) {
			return;
		}
		
		for ( const property of Object.keys( decls ) ) {
			if ( own.get( property ) === stamp ) {
				target.style.removeProperty( property );
				own.delete( property );
			}
		}
	}, 6000 );
}

 
interface Live {
	decls: InstantDecls;
	inner: boolean;
	at: number;
}

 
const live = new Map< string, Map< string, Live > >();

 
const LIVE_MS = 3000;












export function previewInstant(
	id: string,
	key: string,
	decls: InstantDecls | null,
	inner = false
): void {
	const target = targetOf( canvasNode( id ), inner );
	const byKey = live.get( id ) ?? new Map< string, Live >();
	const before = byKey.get( key );
	if ( target && before ) {
		for ( const property of Object.keys( before.decls ) ) {
			if ( ! decls || ! ( property in decls ) ) {
				target.style.removeProperty( property );
			}
		}
	}
	if ( ! decls ) {
		byKey.delete( key );
	} else {
		byKey.set( key, { decls, inner, at: Date.now() } );
		if ( target ) {
			setDecls( target, decls );
		}
	}
	if ( byKey.size ) {
		live.set( id, byKey );
	} else {
		live.delete( id );
	}
}








export function settleInstant( id: string, key: string ): void {
	const byKey = live.get( id );
	byKey?.delete( key );
	if ( byKey && ! byKey.size ) {
		live.delete( id );
	}
}









export function reapplyLive( id: string, el: HTMLElement ): void {
	const byKey = live.get( id );
	if ( ! byKey ) {
		return;
	}
	const now = Date.now();
	for ( const [ key, entry ] of byKey ) {
		if ( now - entry.at > LIVE_MS ) {
			byKey.delete( key );
			continue;
		}
		const target = targetOf( el, entry.inner );
		if ( target ) {
			setDecls( target, entry.decls );
		}
	}
	if ( ! byKey.size ) {
		live.delete( id );
	}
}

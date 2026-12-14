






export type ScrollTopCorner =
	| 'bottom-right'
	| 'bottom-left'
	| 'bottom-center'
	| 'top-right'
	| 'top-left'
	| 'top-center';
 
export type ScrollTopSides = Record<
	'top' | 'right' | 'bottom' | 'left',
	string
>;
export type ScrollTopMotion = 'fade' | 'slide' | 'scale';
export type ScrollTopTrigger = 'scroll' | 'first-section';

export interface ScrollTopSettings {
	enabled: boolean;
	corner: ScrollTopCorner;
	 
	offsets: ScrollTopSides;
	 
	radius: string;
	 
	size: number;
	 
	iconSize: number;
	 
	padding: ScrollTopSides;
	 
	background: string;
	color: string;
	 
	hoverBackground: string;
	hoverColor: string;
	 
	icon: string;
	 
	label: string;
	trigger: ScrollTopTrigger;
	after: number;
	motion: ScrollTopMotion;
	duration: number;
	smooth: boolean;
}

 
export interface ScrollTopState {
	settings: ScrollTopSettings;
	svg?: string;
}

export const DEFAULT_SCROLL_TOP: ScrollTopSettings = {
	enabled: false,
	corner: 'bottom-right',
	offsets: { top: '24px', right: '24px', bottom: '24px', left: '24px' },
	radius: '12px',
	size: 44,
	iconSize: 22,
	padding: { top: '0px', right: '0px', bottom: '0px', left: '0px' },
	background: 'primary',
	color: 'primary-contrast',
	hoverBackground: '',
	hoverColor: '',
	icon: 'lucide:chevron-up',
	label: '',
	trigger: 'scroll',
	after: 400,
	motion: 'fade',
	duration: 250,
	smooth: true,
};

 
export const SCROLL_TOP_SIZE = { min: 24, max: 160 };

 
export const SCROLL_TOP_ICON = { min: 8, max: 120 };








export function colorCss( value: string ): string {
	return /^[a-z0-9-]+$/.test( value ) ? `var(--zz-color-${ value })` : value;
}






export function scrollTopVars(
	settings: ScrollTopSettings
): Record< string, string > {
	return {
		'--zz-st-bg': colorCss( settings.background ),
		'--zz-st-fg': colorCss( settings.color ),
		'--zz-st-bg-h': settings.hoverBackground
			? colorCss( settings.hoverBackground )
			: 'var(--zz-st-bg)',
		'--zz-st-fg-h': settings.hoverColor
			? colorCss( settings.hoverColor )
			: 'var(--zz-st-fg)',
		'--zz-st-radius': settings.radius,
		'--zz-st-size': `${ settings.size }px`,
		'--zz-st-icon': `${ settings.iconSize }px`,
		'--zz-st-pad': [ 'top', 'right', 'bottom', 'left' ]
			.map( ( side ) => settings.padding[ side as keyof ScrollTopSides ] )
			.join( ' ' ),
		'--zz-st-top': settings.offsets.top,
		'--zz-st-right': settings.offsets.right,
		'--zz-st-bottom': settings.offsets.bottom,
		'--zz-st-left': settings.offsets.left,
		'--zz-st-ms': `${ settings.duration }ms`,
	};
}

 
export function scrollTopClasses( settings: ScrollTopSettings ): string[] {
	return [
		'zz-scrolltop',
		`zz-scrolltop--${ settings.corner }`,
		`zz-scrolltop--${ settings.motion }`,
	];
}

 
export function sizeFrom( value: unknown ): number {
	const amount = parseFloat( String( value ?? '' ) );
	if ( ! Number.isFinite( amount ) ) {
		return DEFAULT_SCROLL_TOP.size;
	}
	return Math.round(
		Math.min( SCROLL_TOP_SIZE.max, Math.max( SCROLL_TOP_SIZE.min, amount ) )
	);
}

const RADIUS = /^\d+(?:\.\d+)?(?:px|%|em|rem)$/;








export function radiusFrom( value: unknown ): string {
	if ( typeof value === 'string' && RADIUS.test( value ) ) {
		return value;
	}
	if ( typeof value === 'object' && value !== null ) {
		const corners = value as Record< string, unknown >;
		const parts = [
			'topLeft',
			'topRight',
			'bottomRight',
			'bottomLeft',
		].map( ( corner ) => corners[ corner ] );
		if (
			parts.every(
				( part ) =>
					part === undefined ||
					( typeof part === 'string' && RADIUS.test( part ) )
			)
		) {
			return parts.map( ( part ) => part ?? '0px' ).join( ' ' );
		}
	}
	return DEFAULT_SCROLL_TOP.radius;
}

const SIDE = /^\d+(?:\.\d+)?(?:px|rem|em|%|vw|vh)$/;








export function sidesFrom(
	before: ScrollTopSides,
	changes: Partial< Record< keyof ScrollTopSides, string | undefined > >,
	start: ScrollTopSides
): ScrollTopSides {
	const next = { ...before };
	for ( const [ side, value ] of Object.entries( changes ) ) {
		const key = side as keyof ScrollTopSides;
		next[ key ] = value && SIDE.test( value ) ? value : start[ key ];
	}
	return next;
}







export type SmoothMode = 'standard' | 'smooth' | 'inertia';

export interface SmoothScrollSettings {
	mode: SmoothMode;
	 
	intensity: number;
	 
	duration: number;
	 
	anchors: boolean;
	 
	noTouch: boolean;
	 
	offset: number;
	 
	snap: 'none' | 'proximity' | 'mandatory';
	 
	overscroll: boolean;
	scrollbar: ScrollbarSettings;
}

 
export interface ScrollbarSettings {
	mode: 'browser' | 'custom' | 'hidden';
	 
	width: number;
	 
	radius: number;
	 
	inset: number;
	 
	opacity: number;
	 
	thumb: string;
	thumbHover: string;
	track: string;
	 
	horizontal: boolean;
	 
	everywhere: boolean;
}

export const DEFAULT_SCROLLBAR: ScrollbarSettings = {
	mode: 'browser',
	width: 10,
	radius: 8,
	inset: 2,
	opacity: 100,
	thumb: 'primary',
	thumbHover: '',
	track: '',
	horizontal: true,
	everywhere: false,
};

export const DEFAULT_SMOOTH_SCROLL: SmoothScrollSettings = {
	mode: 'standard',
	intensity: 5,
	duration: 1000,
	anchors: true,
	noTouch: true,
	offset: 0,
	snap: 'none',
	overscroll: true,
	scrollbar: DEFAULT_SCROLLBAR,
};

 
export const SCROLL_LIMITS = {
	width: { min: 2, max: 24 },
	radius: { min: 0, max: 12 },
	inset: { min: 0, max: 6 },
	opacity: { min: 10, max: 100 },
	offset: { min: 0, max: 300 },
};

 
export const SMOOTH_INTENSITY = { min: 1, max: 10 };
export const SMOOTH_DURATION = { min: 300, max: 3000 };







export function smoothCss( settings: SmoothScrollSettings ): string {
	let css = '';
	if (
		settings.mode === 'smooth' ||
		( settings.mode === 'inertia' && settings.anchors )
	) {
		css +=
			'@media (prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}}';
	}
	return (
		css +
		'html.zz-scroll-inertia{scroll-behavior:auto!important}' +
		'html.zz-is-dragging{scroll-behavior:auto!important}' +
		extrasCss( settings )
	);
}







const colorValue = ( value: string ) => {
	if ( ! value ) {
		return 'transparent';
	}
	return /^[a-z0-9-]+$/.test( value ) ? `var(--zz-color-${ value })` : value;
};







export function extrasCss( settings: SmoothScrollSettings ): string {
	let css = '';
	if ( settings.offset > 0 ) {
		css += `html{scroll-padding-top:${ Math.round( settings.offset ) }px}`;
	}
	if ( settings.snap !== 'none' ) {
		css += `@media (prefers-reduced-motion:no-preference){html{scroll-snap-type:y ${ settings.snap }}.zz-page>.zz-section{scroll-snap-align:start}}`;
	}
	if ( ! settings.overscroll ) {
		css += 'html,body{overscroll-behavior-y:none}';
	}
	return css + scrollbarCss( settings.scrollbar ?? DEFAULT_SCROLLBAR );
}






export function scrollbarCss( bar: ScrollbarSettings ): string {
	const root = bar.everywhere ? '*' : 'html';
	let css = bar.horizontal ? '' : 'html,body{overflow-x:clip}';
	if ( bar.mode === 'hidden' ) {
		return (
			css +
			`${ root }{scrollbar-width:none}${ root }::-webkit-scrollbar{display:none}`
		);
	}
	if ( bar.mode !== 'custom' ) {
		return css;
	}
	const alpha = ( color: string ) => {
		const value = colorValue( color );
		return bar.opacity < 100
			? `color-mix(in srgb,${ value } ${ bar.opacity }%,transparent)`
			: value;
	};
	const thumb = alpha( bar.thumb );
	const hover = bar.thumbHover ? alpha( bar.thumbHover ) : thumb;
	const track = colorValue( bar.track );
	const width = Math.round( bar.width );
	const inset = Math.min( bar.inset, Math.floor( ( width - 2 ) / 2 ) );
	css +=
		`${ root }::-webkit-scrollbar{width:${ width }px;height:${ width }px;background:${ track }}` +
		`${ root }::-webkit-scrollbar-track{background:${ track }}` +
		`${ root }::-webkit-scrollbar-thumb{background:${ thumb };background-clip:padding-box;border:${ inset }px solid transparent;border-radius:${ bar.radius }px}` +
		`${ root }::-webkit-scrollbar-thumb:hover{background:${ hover };background-clip:padding-box}` +
		`${ root }::-webkit-scrollbar-corner{background:${ track }}` +
		`@supports not selector(::-webkit-scrollbar){${ root }{scrollbar-color:${ thumb } ${ track };scrollbar-width:${
			width <= 8 ? 'thin' : 'auto'
		}}}`;
	return css;
}

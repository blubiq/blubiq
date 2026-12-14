






import { __ } from '../i18n';

 
export type ImageWrap =
	| 'inline'
	| 'left'
	| 'center'
	| 'right'
	| 'wrap-left'
	| 'wrap-right'
	| 'behind'
	| 'front';

export interface TextImageSettings {
	wrap: ImageWrap;
	 
	width: number | null;
	 
	radius: number | 'full';
	 
	gap: number | null;
	 
	border: number;
	borderColor: string;
	shadow: boolean;
	alt: string;
}

export const WRAPS: Array< {
	value: ImageWrap;
	label: string;
	help: string;
} > = [
	{
		value: 'inline',
		label: __( 'Inline with the text', 'blubiq' ),
		help: __( 'Sits in the line like a word.', 'blubiq' ),
	},
	{
		value: 'left',
		label: __( 'Left', 'blubiq' ),
		help: __( 'On its own line, left-aligned.', 'blubiq' ),
	},
	{
		value: 'center',
		label: __( 'Center', 'blubiq' ),
		help: __( 'On its own line, centered.', 'blubiq' ),
	},
	{
		value: 'right',
		label: __( 'Right', 'blubiq' ),
		help: __( 'On its own line, right-aligned.', 'blubiq' ),
	},
	{
		value: 'wrap-left',
		label: __( 'Text wraps around, left', 'blubiq' ),
		help: __(
			'The image on the left and the text flowing next to it.',
			'blubiq'
		),
	},
	{
		value: 'wrap-right',
		label: __( 'Text wraps around, right', 'blubiq' ),
		help: __(
			'The image on the right and the text flowing next to it.',
			'blubiq'
		),
	},
	{
		value: 'behind',
		label: __( 'Behind the text', 'blubiq' ),
		help: __(
			'Stays where it is, under the words, without moving them.',
			'blubiq'
		),
	},
	{
		value: 'front',
		label: __( 'In front of the text', 'blubiq' ),
		help: __(
			'Stays where it is, over the words, without moving them.',
			'blubiq'
		),
	},
];

const WRAP_VALUES = WRAPS.map( ( item ) => item.value );

 
const DEFAULT_WRAP: ImageWrap = 'left';

export const DEFAULT_IMAGE: TextImageSettings = {
	wrap: DEFAULT_WRAP,
	width: null,
	radius: 0,
	gap: null,
	border: 0,
	borderColor: '',
	shadow: false,
	alt: '',
};





export const GAPS = [ 0, 4, 8, 12, 16, 24, 32, 48, 64 ];






export const nearestGap = ( px: number ): number =>
	GAPS.reduce( ( best, gap ) =>
		Math.abs( gap - px ) < Math.abs( best - px ) ? gap : best
	);

const clamp = ( value: number, min: number, max: number ) =>
	Math.min( max, Math.max( min, Math.round( value ) ) );






export function imageColor( value: string ): string {
	const color = value.trim().toLowerCase();
	return /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.test( color ) ||
		/^var\(--zz-color-[a-z0-9-]{1,40}\)$/.test( color ) ||
		/^rgba?\(\s*[\d.]+%?\s*,\s*[\d.]+%?\s*,\s*[\d.]+%?\s*(?:,\s*[\d.]+%?\s*)?\)$/.test(
			color
		)
		? color
		: '';
}






function readStyle( style: string ): Partial< TextImageSettings > {
	const out: Partial< TextImageSettings > = {};
	const get = ( name: string ) =>
		new RegExp( `(?:^|;)\\s*${ name }\\s*:\\s*([^;]+)`, 'i' )
			.exec( style )?.[ 1 ]
			?.trim() ?? '';
	const width = /^(\d{1,3}(?:\.\d+)?)%$/.exec( get( 'width' ) );
	if ( width ) {
		out.width = clamp( Number( width[ 1 ] ), 5, 100 );
	}
	const radius = get( 'border-radius' );
	if ( radius === '50%' ) {
		out.radius = 'full';
	} else if ( /^\d{1,3}px$/.test( radius ) ) {
		out.radius = clamp( parseInt( radius, 10 ), 0, 200 );
	}
	const border = /^(\d{1,2})px\s+solid\s+(.+)$/i.exec( get( 'border' ) );
	if ( border ) {
		const color = imageColor( border[ 2 ] );
		if ( color ) {
			out.border = clamp( Number( border[ 1 ] ), 0, 20 );
			out.borderColor = color;
		}
	}
	return out;
}







export function readImage( img: Element ): TextImageSettings {
	const classes = ( img.getAttribute( 'class' ) ?? '' ).split( /\s+/ );
	const wrap =
		WRAP_VALUES.find( ( value ) =>
			classes.includes( `zz-img-${ value }` )
		) ?? DEFAULT_WRAP;
	const gap = classes
		.map( ( name ) => /^zz-img-gap-(\d{1,2})$/.exec( name )?.[ 1 ] )
		.find( Boolean );
	return {
		...DEFAULT_IMAGE,
		wrap,
		shadow: classes.includes( 'zz-img-shadow' ),
		gap:
			gap !== undefined && GAPS.includes( Number( gap ) )
				? Number( gap )
				: null,
		alt: img.getAttribute( 'alt' ) ?? '',
		...readStyle( img.getAttribute( 'style' ) ?? '' ),
	};
}






export function imageAttrs( settings: TextImageSettings ): {
	className: string;
	style: string;
} {
	const classes: string[] = [];
	if ( settings.wrap !== DEFAULT_WRAP ) {
		classes.push( `zz-img-${ settings.wrap }` );
	}
	if ( settings.gap !== null ) {
		classes.push( `zz-img-gap-${ nearestGap( settings.gap ) }` );
	}
	if ( settings.shadow ) {
		classes.push( 'zz-img-shadow' );
	}
	const style: string[] = [];
	if ( settings.width !== null ) {
		style.push( `width:${ clamp( settings.width, 5, 100 ) }%` );
	}
	if ( settings.radius === 'full' ) {
		style.push( 'border-radius:50%' );
	} else if ( settings.radius > 0 ) {
		style.push( `border-radius:${ clamp( settings.radius, 0, 200 ) }px` );
	}
	const color = imageColor( settings.borderColor );
	if ( settings.border > 0 && color ) {
		style.push(
			`border:${ clamp( settings.border, 0, 20 ) }px solid ${ color }`
		);
	}
	return { className: classes.join( ' ' ), style: style.join( ';' ) };
}







export function writeImage( img: HTMLElement, settings: TextImageSettings ) {
	const { className, style } = imageAttrs( settings );
	for ( const [ name, value ] of [
		[ 'class', className ],
		[ 'style', style ],
	] ) {
		if ( value ) {
			img.setAttribute( name, value );
		} else {
			img.removeAttribute( name );
		}
	}
	img.setAttribute( 'alt', settings.alt );
	
	if ( settings.width !== null ) {
		img.removeAttribute( 'height' );
	}
}







export function cleanImageAttrs( img: Element ): string {
	const { className, style } = imageAttrs( readImage( img ) );
	return `${ className ? ` class="${ className }"` : '' }${
		style ? ` style="${ style }"` : ''
	}`;
}







export function widthPercent( px: number, column: number ): number {
	if ( column <= 0 ) {
		return 100;
	}
	return clamp( ( px / column ) * 100, 5, 100 );
}








export function imageColumn(
	img: HTMLElement,
	root: HTMLElement
): HTMLElement {
	const view = img.ownerDocument.defaultView;
	const wrap = readImage( img ).wrap;
	if ( wrap === 'behind' || wrap === 'front' ) {
		return root;
	}
	let el = img.parentElement;
	while ( el && el !== root ) {
		const display = view?.getComputedStyle( el ).display ?? 'block';
		if ( ! display.startsWith( 'inline' ) && display !== 'contents' ) {
			return el;
		}
		el = el.parentElement;
	}
	return root;
}

 
export const highlightColor = imageColor;

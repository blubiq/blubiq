







export interface ShadowParts {
	x: number;
	y: number;
	blur: number;
	spread: number;
	 
	color: string;
	inset: boolean;
}

 
export const SHADOW_START: ShadowParts = {
	x: 0,
	y: 6,
	blur: 18,
	spread: 0,
	color: 'rgba(0, 0, 0, 0.18)',
	inset: false,
};

const TOKEN = /^[a-z][a-z0-9-]*$/;
const COLOR_VAR = /^var\(--zz-color-([a-z][a-z0-9-]*)\)$/;







export function parseShadow( value: unknown ): ShadowParts | null {
	if ( typeof value !== 'string' || TOKEN.test( value ) ) {
		return null;
	}
	const text = value.trim();
	const match =
		/^(-?\d*\.?\d+)(?:px)?\s+(-?\d*\.?\d+)(?:px)?\s+(\d*\.?\d+)(?:px)?(?:\s+(-?\d*\.?\d+)(?:px)?)?\s+(.+)$/.exec(
			text.replace( /^inset\s+/i, '' )
		);
	if ( ! match ) {
		return null;
	}
	const colorText = match[ 5 ].trim();
	return {
		x: Number( match[ 1 ] ),
		y: Number( match[ 2 ] ),
		blur: Number( match[ 3 ] ),
		spread: match[ 4 ] === undefined ? 0 : Number( match[ 4 ] ),
		color: COLOR_VAR.exec( colorText )?.[ 1 ] ?? colorText,
		inset: /^inset\s+/i.test( text ),
	};
}






export function shadowCss( parts: ShadowParts ): string {
	const color = TOKEN.test( parts.color )
		? `var(--zz-color-${ parts.color })`
		: parts.color;
	return `${ parts.inset ? 'inset ' : '' }${ parts.x }px ${ parts.y }px ${
		parts.blur
	}px ${ parts.spread }px ${ color }`;
}

export interface Filters {
	blur?: number;
	brightness?: number;
	contrast?: number;
	saturate?: number;
	hue?: number;
}

 
export const FILTERS: [
	keyof Filters,
	number,
	number,
	number,
	number,
	string,
	string,
][] = [
	[ 'blur', 0, 0, 20, 0.5, 'px', 'blur' ],
	[ 'brightness', 100, 0, 200, 1, '%', 'brightness' ],
	[ 'contrast', 100, 0, 200, 1, '%', 'contrast' ],
	[ 'saturate', 100, 0, 200, 1, '%', 'saturate' ],
	[ 'hue', 0, 0, 360, 1, 'deg', 'hue-rotate' ],
];









export function withFilter(
	filters: Filters | undefined,
	key: keyof Filters,
	next: number | undefined
): Filters | undefined {
	const out: Filters = { ...( filters ?? {} ) };
	const neutral = FILTERS.find( ( each ) => each[ 0 ] === key )?.[ 1 ];
	if ( next === undefined || next === neutral ) {
		delete out[ key ];
	} else {
		out[ key ] = next;
	}
	return Object.keys( out ).length ? out : undefined;
}






export function filterCss( filters: Filters | undefined ): string {
	return FILTERS.filter( ( [ key ] ) => filters?.[ key ] !== undefined )
		.map(
			( [ key, , , , , unit, fn ] ) =>
				`${ fn }(${ filters![ key ] }${ unit })`
		)
		.join( ' ' );
}

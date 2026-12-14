






export interface Cmyk {
	c: number;
	m: number;
	y: number;
	k: number;
}

const clamp = ( value: number ) =>
	Math.max( 0, Math.min( 100, Number.isFinite( value ) ? value : 0 ) );






export function baseHex( color: string ): string | null {
	const raw = color.trim().replace( /^#/, '' ).toLowerCase();
	if ( /^[0-9a-f]{3}$/.test( raw ) ) {
		return `#${ raw
			.split( '' )
			.map( ( c ) => c + c )
			.join( '' ) }`;
	}
	if ( /^[0-9a-f]{6}([0-9a-f]{2})?$/.test( raw ) ) {
		return `#${ raw.slice( 0, 6 ) }`;
	}
	return null;
}






export function hexToCmyk( color: string ): Cmyk {
	const hex = baseHex( color ) ?? '#000000';
	const [ r, g, b ] = [ 1, 3, 5 ].map(
		( i ) => parseInt( hex.slice( i, i + 2 ), 16 ) / 255
	);
	const k = 1 - Math.max( r, g, b );
	if ( k >= 1 ) {
		return { c: 0, m: 0, y: 0, k: 100 };
	}
	const part = ( v: number ) =>
		Math.round( ( ( 1 - v - k ) / ( 1 - k ) ) * 100 );
	return {
		c: part( r ),
		m: part( g ),
		y: part( b ),
		k: Math.round( k * 100 ),
	};
}






export function cmykToHex( cmyk: Cmyk ): string {
	const k = clamp( cmyk.k ) / 100;
	return (
		'#' +
		[ cmyk.c, cmyk.m, cmyk.y ]
			.map( ( v ) =>
				Math.round( 255 * ( 1 - clamp( v ) / 100 ) * ( 1 - k ) )
					.toString( 16 )
					.padStart( 2, '0' )
			)
			.join( '' )
	);
}






export const cmykText = ( cmyk: Cmyk ): string =>
	`cmyk(${ cmyk.c }%, ${ cmyk.m }%, ${ cmyk.y }%, ${ cmyk.k }%)`;

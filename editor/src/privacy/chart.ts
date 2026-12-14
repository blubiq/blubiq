





 
export function niceScale(
	max: number,
	steps = 4
): { max: number; ticks: number[] } {
	if ( max <= 0 ) {
		return {
			max: steps,
			ticks: Array.from( { length: steps + 1 }, ( _, i ) => i ),
		};
	}
	const raw = max / steps;
	const power = 10 ** Math.floor( Math.log10( raw ) );
	const step =
		[ 1, 2, 2.5, 5, 10 ]
			.map( ( f ) => f * power )
			.find( ( s ) => s >= raw ) ?? 10 * power;
	const top = Math.ceil( max / step ) * step;
	const ticks: number[] = [];
	for ( let tick = 0; tick <= top + step / 2; tick += step ) {
		ticks.push( Math.round( tick * 1000 ) / 1000 );
	}
	return { max: top, ticks };
}

 
export const rateScale = (): { max: number; ticks: number[] } => ( {
	max: 1,
	ticks: [ 0, 0.25, 0.5, 0.75, 1 ],
} );

 
export const useColumns = ( points: number ): boolean => points <= 45;

 
export const columnWidth = ( band: number ): number =>
	Math.max( 2, Math.min( 24, band * 0.7 ) );









export function columnPath(
	x: number,
	y: number,
	width: number,
	bottom: number
): string {
	const height = bottom - y;
	if ( height <= 0 ) {
		return '';
	}
	const r = Math.min( 4, width / 2, height );
	return [
		`M${ x },${ bottom }`,
		`V${ y + r }`,
		`Q${ x },${ y } ${ x + r },${ y }`,
		`H${ x + width - r }`,
		`Q${ x + width },${ y } ${ x + width },${ y + r }`,
		`V${ bottom }`,
		'Z',
	].join( '' );
}

 
export const nearestIndex = (
	x: number,
	band: number,
	count: number
): number => Math.max( 0, Math.min( count - 1, Math.floor( x / band ) ) );

 
export function labelEvery( count: number, max: number ): number {
	return Math.max( 1, Math.ceil( count / Math.max( 1, max ) ) );
}









export function donutArcs(
	values: number[],
	radius: number,
	inner: number,
	gap = 0.03
): string[] {
	const total = values.reduce(
		( sum, value ) => sum + Math.max( 0, value ),
		0
	);
	if ( ! total ) {
		return values.map( () => '' );
	}
	const shown = values.filter( ( value ) => value > 0 ).length;
	let start = -Math.PI / 2;
	return values.map( ( value ) => {
		if ( value <= 0 ) {
			return '';
		}
		const sweep = ( value / total ) * Math.PI * 2;
		const pad = shown > 1 ? Math.min( gap, sweep / 3 ) : 0;
		const a0 = start + pad / 2;
		
		const a1 = start + sweep - pad / 2 - ( shown === 1 ? 0.0001 : 0 );
		start += sweep;
		const large = a1 - a0 > Math.PI ? 1 : 0;
		const point = ( r: number, a: number ) =>
			`${ ( r * Math.cos( a ) ).toFixed( 3 ) },${ ( r * Math.sin( a ) ).toFixed( 3 ) }`;
		return [
			`M${ point( radius, a0 ) }`,
			`A${ radius },${ radius } 0 ${ large } 1 ${ point( radius, a1 ) }`,
			`L${ point( inner, a1 ) }`,
			`A${ inner },${ inner } 0 ${ large } 0 ${ point( inner, a0 ) }`,
			'Z',
		].join( '' );
	} );
}






export interface Band {
	 
	start: number;
	end: number;
}

 
export type Distribution =
	'start' | 'center' | 'end' | 'between' | 'around' | 'evenly' | 'stretch';

 
export function distributionOf( css: string ): Distribution {
	const value = css.trim();
	if ( /space-between/.test( value ) ) {
		return 'between';
	}
	if ( /space-around/.test( value ) ) {
		return 'around';
	}
	if ( /space-evenly/.test( value ) ) {
		return 'evenly';
	}
	if ( /center/.test( value ) ) {
		return 'center';
	}
	if ( /(^|\s)(end|flex-end|right|bottom)$/.test( value ) ) {
		return 'end';
	}
	return 'start';
}










export function trackBands(
	sizes: number[],
	gap: number,
	available: number,
	distribution: Distribution = 'start'
): Band[] {
	const n = sizes.length;
	if ( ! n ) {
		return [];
	}
	const used =
		sizes.reduce( ( sum, size ) => sum + size, 0 ) + gap * ( n - 1 );
	const free = Math.max( 0, available - used );
	let offset = 0;
	let extra = 0;
	switch ( distribution ) {
		case 'center':
			offset = free / 2;
			break;
		case 'end':
			offset = free;
			break;
		case 'between':
			extra = n > 1 ? free / ( n - 1 ) : 0;
			break;
		case 'around':
			extra = free / n;
			offset = extra / 2;
			break;
		case 'evenly':
			extra = free / ( n + 1 );
			offset = extra;
			break;
	}
	const bands: Band[] = [];
	let at = offset;
	for ( const size of sizes ) {
		bands.push( { start: at, end: at + size } );
		at += size + gap + extra;
	}
	return bands;
}






export function gridLines( bands: Band[] ): number[] {
	if ( ! bands.length ) {
		return [];
	}
	const lines = [ bands[ 0 ].start ];
	for ( let i = 1; i < bands.length; i++ ) {
		lines.push( ( bands[ i - 1 ].end + bands[ i ].start ) / 2 );
	}
	lines.push( bands[ bands.length - 1 ].end );
	return lines;
}

 
export function nearestLine( lines: number[], position: number ): number {
	let best = 0;
	lines.forEach( ( line, i ) => {
		if (
			Math.abs( line - position ) < Math.abs( lines[ best ] - position )
		) {
			best = i;
		}
	} );
	return best + 1;
}

 
export interface Placement {
	start?: number;
	end?: number;
	span?: number;
}











export function draggedLines(
	lines: number[],
	start: number,
	end: number,
	edge: 'start' | 'end',
	position: number
): { start: number; end: number } {
	const line = nearestLine( lines, position );
	if ( edge === 'start' ) {
		return { start: Math.min( line, end - 1 ), end };
	}
	return { start, end: Math.max( line, start + 1 ) };
}












export function placementAfterDrag(
	before: Placement | undefined,
	lines: { start: number; end: number },
	edge: 'start' | 'end'
): Placement {
	const span = Math.max( 1, lines.end - lines.start );
	if ( edge === 'end' && before?.start === undefined ) {
		return { span };
	}
	return { start: lines.start, span };
}

 
export function placementText( value: Placement | undefined ): string {
	if ( ! value ) {
		return '';
	}
	const { start, end, span } = value;
	if ( start !== undefined && end !== undefined ) {
		return `${ start } / ${ end }`;
	}
	if ( start !== undefined && span !== undefined ) {
		return `${ start } / span ${ span }`;
	}
	if ( span !== undefined && end !== undefined ) {
		return `span ${ span } / ${ end }`;
	}
	if ( span !== undefined ) {
		return `span ${ span }`;
	}
	if ( start !== undefined ) {
		return String( start );
	}
	return end !== undefined ? `auto / ${ end }` : '';
}








export function trackAt( bands: Band[], position: number ): number {
	let best = 0;
	let distance = Infinity;
	bands.forEach( ( band, i ) => {
		const d =
			position < band.start
				? band.start - position
				: Math.max( 0, position - band.end );
		if ( d < distance ) {
			best = i;
			distance = d;
		}
	} );
	return best;
}

 
export interface Cell {
	row: number;
	column: number;
}

 
export interface Box {
	left: number;
	top: number;
	width: number;
	height: number;
}









export function cellsBox(
	columns: Band[],
	rows: Band[],
	from: Cell,
	to: Cell
): Box | null {
	const c1 = columns[ Math.min( from.column, to.column ) ];
	const c2 = columns[ Math.max( from.column, to.column ) ];
	const r1 = rows[ Math.min( from.row, to.row ) ];
	const r2 = rows[ Math.max( from.row, to.row ) ];
	if ( ! c1 || ! c2 || ! r1 || ! r2 ) {
		return null;
	}
	return {
		left: c1.start,
		top: r1.start,
		width: c2.end - c1.start,
		height: r2.end - r1.start,
	};
}









export function movedStart(
	track: number,
	span: number,
	tracks: number
): number {
	const last = Math.max( 1, tracks - span + 1 );
	return Math.min( Math.max( 1, track + 1 ), last );
}

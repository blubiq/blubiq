






 
export const AREA_NAME = /^[a-z][a-z0-9-]{0,30}$/;
export const MAX_AREA_CELLS = 24;

export type AreaMatrix = string[][];

export interface AreaBox {
	name: string;
	 
	row: number;
	column: number;
	 
	rows: number;
	columns: number;
}

 
export function parseAreas( rows: unknown ): AreaMatrix | null {
	if (
		! Array.isArray( rows ) ||
		! rows.length ||
		rows.length > MAX_AREA_CELLS
	) {
		return null;
	}
	const matrix: AreaMatrix = [];
	for ( const row of rows ) {
		if ( typeof row !== 'string' ) {
			return null;
		}
		const cells = row.trim().split( /\s+/ ).filter( Boolean );
		if (
			! cells.length ||
			cells.length > MAX_AREA_CELLS ||
			( matrix.length && cells.length !== matrix[ 0 ].length )
		) {
			return null;
		}
		const named = cells.map( ( cell ) =>
			/^\.+$/.test( cell ) ? '.' : cell
		);
		if (
			named.some( ( cell ) => cell !== '.' && ! AREA_NAME.test( cell ) )
		) {
			return null;
		}
		matrix.push( named );
	}
	return isRectangular( matrix ) ? matrix : null;
}

 
export const serializeAreas = ( matrix: AreaMatrix ): string[] =>
	matrix.map( ( row ) => row.join( ' ' ) );

 
export function areaBoxes( matrix: AreaMatrix ): AreaBox[] {
	const boxes = new Map<
		string,
		{ r1: number; c1: number; r2: number; c2: number; cells: number }
	>();
	matrix.forEach( ( row, r ) =>
		row.forEach( ( cell, c ) => {
			if ( cell === '.' ) {
				return;
			}
			const box = boxes.get( cell );
			boxes.set(
				cell,
				box
					? {
							r1: Math.min( box.r1, r ),
							c1: Math.min( box.c1, c ),
							r2: Math.max( box.r2, r ),
							c2: Math.max( box.c2, c ),
							cells: box.cells + 1,
						}
					: { r1: r, c1: c, r2: r, c2: c, cells: 1 }
			);
		} )
	);
	return Array.from( boxes.entries() ).map( ( [ name, box ] ) => ( {
		name,
		row: box.r1,
		column: box.c1,
		rows: box.r2 - box.r1 + 1,
		columns: box.c2 - box.c1 + 1,
	} ) );
}

 
export function isRectangular( matrix: AreaMatrix ): boolean {
	return areaBoxes( matrix ).every(
		( box ) =>
			box.rows * box.columns ===
			matrix.flat().filter( ( cell ) => cell === box.name ).length
	);
}

 
export const areaNames = ( matrix: AreaMatrix ): string[] =>
	areaBoxes( matrix ).map( ( box ) => box.name );

 
export function resizeAreas(
	matrix: AreaMatrix | null,
	rows: number,
	columns: number
): AreaMatrix {
	const out = Array.from( { length: rows }, ( _, r ) =>
		Array.from(
			{ length: columns },
			( __, c ) => matrix?.[ r ]?.[ c ] ?? '.'
		)
	);
	return clean( out );
}

 
function clean( matrix: AreaMatrix ): AreaMatrix {
	const broken = areaBoxes( matrix )
		.filter(
			( box ) =>
				box.rows * box.columns !==
				matrix.flat().filter( ( cell ) => cell === box.name ).length
		)
		.map( ( box ) => box.name );
	return broken.length
		? matrix.map( ( row ) =>
				row.map( ( cell ) => ( broken.includes( cell ) ? '.' : cell ) )
			)
		: matrix;
}















export function paintArea(
	matrix: AreaMatrix,
	from: { row: number; column: number },
	to: { row: number; column: number },
	name: string
): AreaMatrix {
	const r1 = Math.min( from.row, to.row );
	const r2 = Math.max( from.row, to.row );
	const c1 = Math.min( from.column, to.column );
	const c2 = Math.max( from.column, to.column );
	const painted = matrix.map( ( row, r ) =>
		row.map( ( cell, c ) => {
			if ( r >= r1 && r <= r2 && c >= c1 && c <= c2 ) {
				return name;
			}
			return cell === name ? '.' : cell;
		} )
	);
	return clean( painted );
}










export function fitAreas(
	matrix: AreaMatrix | null,
	rows: number,
	columns: number
): AreaMatrix {
	return resizeAreas(
		matrix,
		Math.max( 1, rows, matrix?.length ?? 0 ),
		Math.max( 1, columns, matrix?.[ 0 ]?.length ?? 0 )
	);
}

 
export function areaAt(
	matrix: AreaMatrix | null,
	row: number,
	column: number
): string | null {
	const cell = matrix?.[ row ]?.[ column ];
	return cell && cell !== '.' ? cell : null;
}

 
export type AreaProblem =
	| { code: 'name' }
	| { code: 'taken'; name: string }
	| { code: 'overlap'; name: string }
	| { code: 'outside' };
















export function areaProblem(
	matrix: AreaMatrix,
	from: { row: number; column: number },
	to: { row: number; column: number },
	name: string,
	keep = ''
): AreaProblem | null {
	if ( ! AREA_NAME.test( name ) ) {
		return { code: 'name' };
	}
	if ( name !== keep && areaNames( matrix ).includes( name ) ) {
		return { code: 'taken', name };
	}
	const r1 = Math.min( from.row, to.row );
	const r2 = Math.max( from.row, to.row );
	const c1 = Math.min( from.column, to.column );
	const c2 = Math.max( from.column, to.column );
	if ( r1 < 0 || c1 < 0 || r2 >= matrix.length || c2 >= matrix[ 0 ].length ) {
		return { code: 'outside' };
	}
	for ( let r = r1; r <= r2; r++ ) {
		for ( let c = c1; c <= c2; c++ ) {
			const cell = matrix[ r ][ c ];
			if ( cell !== '.' && cell !== keep ) {
				return { code: 'overlap', name: cell };
			}
		}
	}
	return null;
}

 
export const renameArea = (
	matrix: AreaMatrix,
	from: string,
	to: string
): AreaMatrix =>
	matrix.map( ( row ) =>
		row.map( ( cell ) => ( cell === from ? to : cell ) )
	);

 
export const removeArea = ( matrix: AreaMatrix, name: string ): AreaMatrix =>
	renameArea( matrix, name, '.' );

 
export const hasAreas = ( matrix: AreaMatrix ): boolean =>
	matrix.some( ( row ) => row.some( ( cell ) => cell !== '.' ) );

 
export function nextAreaName( matrix: AreaMatrix | null ): string {
	const taken = new Set( matrix ? areaNames( matrix ) : [] );
	for ( let i = 0; i < 26; i++ ) {
		const name = String.fromCharCode( 97 + i );
		if ( ! taken.has( name ) ) {
			return name;
		}
	}
	let n = 1;
	while ( taken.has( `area-${ n }` ) ) {
		n++;
	}
	return `area-${ n }`;
}

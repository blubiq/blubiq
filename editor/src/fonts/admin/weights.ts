




import { __, _x } from '../../i18n';

export type FontStyle = 'normal' | 'italic';

 
export const WEIGHTS = [ 100, 200, 300, 400, 500, 600, 700, 800, 900 ];

 
export const FORMATS = [ 'woff2', 'woff', 'ttf', 'otf', 'eot' ];






export function weightLabel( weight: number ): string {
	const names: Record< number, string > = {
		100: _x( 'Thin', 'font weight name', 'blubiq' ),
		200: __( 'ExtraLight', 'blubiq' ),
		300: _x( 'Light', 'font weight name', 'blubiq' ),
		400: __( 'Regular', 'blubiq' ),
		500: _x( 'Medium', 'font weight name', 'blubiq' ),
		600: __( 'SemiBold', 'blubiq' ),
		700: _x( 'Bold', 'font weight name', 'blubiq' ),
		800: __( 'ExtraBold', 'blubiq' ),
		900: __( 'Black', 'blubiq' ),
	};
	return names[ weight ] ?? '';
}






export const weightName = ( weight: number ): string =>
	`${ weight } ${ weightLabel( weight ) }`.trim();







export function normalizeWeight( weight: number ): number {
	const value = weight > 0 && weight < 10 ? weight * 100 : weight;
	return Math.min( 900, Math.max( 100, Math.round( value / 100 ) * 100 ) );
}

 
export interface Face {
	weight: number;
	weightMax?: number | null;
	style: FontStyle;
}








export function faceWeights( faces: Face[], style?: FontStyle ): number[] {
	const found = new Set< number >();
	for ( const face of faces ) {
		if ( style && face.style !== style ) {
			continue;
		}
		const from = normalizeWeight( face.weight );
		const to = face.weightMax
			? Math.max( from, Math.min( 900, face.weightMax ) )
			: from;
		for ( let weight = from; weight <= to; weight += 100 ) {
			found.add( weight );
		}
	}
	return [ ...found ].sort( ( a, b ) => a - b );
}







export const hasStyle = ( faces: Face[], style: FontStyle ): boolean =>
	faces.some( ( face ) => face.style === style );







export function nearestWeight( weights: number[], target: number ): number {
	let best = weights[ 0 ] ?? target;
	for ( const weight of weights ) {
		if ( Math.abs( weight - target ) < Math.abs( best - target ) ) {
			best = weight;
		}
	}
	return best;
}








export function kitFaces( weights: number[], italic: boolean ): Face[] {
	const list = weights.length ? weights : [ 400 ];
	const faces: Face[] = list.map( ( weight ) => ( {
		weight,
		style: 'normal',
	} ) );
	if ( italic ) {
		faces.push(
			...list.map( ( weight ): Face => ( { weight, style: 'italic' } ) )
		);
	}
	return faces;
}







export function weightsSummary( weights: number[] ): string {
	if (
		weights.length >= 3 &&
		weights.every(
			( weight, index ) =>
				index === 0 || weight - weights[ index - 1 ] === 100
		)
	) {
		return `${ weights[ 0 ] }–${ weights[ weights.length - 1 ] }`;
	}
	return weights.join( ', ' );
}






export function formatsOf( files: { format: string }[] ): string[] {
	const found = new Set( files.map( ( file ) => file.format ) );
	return [
		...FORMATS.filter( ( format ) => found.has( format ) ),
		...[ ...found ].filter( ( format ) => ! FORMATS.includes( format ) ),
	];
}

 
export interface FileWeight {
	id: number;
	weight: number;
	weightMax: number | null;
	style: FontStyle;
}







export const fileChanged = ( saved: FileWeight, draft: FileWeight ): boolean =>
	saved.weight !== draft.weight ||
	( saved.weightMax ?? null ) !== ( draft.weightMax ?? null ) ||
	saved.style !== draft.style;








export function fileChanges(
	saved: FileWeight[],
	draft: Record< number, FileWeight >
): FileWeight[] {
	const out: FileWeight[] = [];
	for ( const before of saved ) {
		const after = draft[ before.id ];
		if ( after && fileChanged( before, after ) ) {
			out.push( {
				id: before.id,
				weight: after.weight,
				weightMax: after.weightMax ?? null,
				style: after.style,
			} );
		}
	}
	return out;
}







export function sortFiles<
	T extends {
		weight: number;
		style: FontStyle;
		format: string;
		name: string;
	},
>( files: T[] ): T[] {
	const rank = ( format: string ) => {
		const index = FORMATS.indexOf( format );
		return index < 0 ? FORMATS.length : index;
	};
	return [ ...files ].sort(
		( a, b ) =>
			Number( a.style === 'italic' ) - Number( b.style === 'italic' ) ||
			a.weight - b.weight ||
			rank( a.format ) - rank( b.format ) ||
			a.name.localeCompare( b.name )
	);
}

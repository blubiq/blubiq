






import { useEffect, useState } from 'react';
import { canvasNode } from '../canvas/frame';

export const ALL_WEIGHTS = [ 100, 200, 300, 400, 500, 600, 700, 800, 900 ];

 
export function weightsOf( descriptor: string ): number[] {
	const words = descriptor
		.trim()
		.toLowerCase()
		.split( /\s+/ )
		.map( ( word ) => {
			if ( word === 'normal' ) {
				return 400;
			}
			return word === 'bold' ? 700 : Number( word );
		} )
		.filter( ( n ) => Number.isFinite( n ) );
	if ( ! words.length ) {
		return [];
	}
	const [ from, to = from ] = words;
	return ALL_WEIGHTS.filter( ( w ) => w >= from && w <= to );
}

 
export function firstFamily( fontFamily: string ): string {
	return ( fontFamily.split( ',' )[ 0 ] ?? '' )
		.trim()
		.replace( /^["']|["']$/g, '' );
}








export function availableWeights(
	faces: Iterable< { family: string; weight: string } >,
	family: string
): number[] | null {
	const name = family.toLowerCase();
	const found = new Set< number >();
	let any = false;
	for ( const face of faces ) {
		if ( firstFamily( face.family ).toLowerCase() !== name ) {
			continue;
		}
		any = true;
		weightsOf( face.weight ).forEach( ( w ) => found.add( w ) );
	}
	return any ? ALL_WEIGHTS.filter( ( w ) => found.has( w ) ) : null;
}








export function useFontWeights(
	id: string,
	refresh: unknown[]
): { family: string; weights: number[] | null } {
	const [ state, setState ] = useState< {
		family: string;
		weights: number[] | null;
	} >( { family: '', weights: null } );
	useEffect( () => {
		const read = () => {
			const el = canvasNode( id );
			const view = el?.ownerDocument.defaultView;
			if ( ! el || ! view ) {
				return;
			}
			const family = firstFamily(
				view.getComputedStyle( el ).fontFamily
			);
			const weights = availableWeights(
				el.ownerDocument.fonts as unknown as Iterable< {
					family: string;
					weight: string;
				} >,
				family
			);
			setState( ( prev ) =>
				prev.family === family &&
				JSON.stringify( prev.weights ) === JSON.stringify( weights )
					? prev
					: { family, weights }
			);
		};
		read();
		
		const timers = [ 400, 1200, 3000 ].map( ( ms ) =>
			window.setTimeout( read, ms )
		);
		return () => timers.forEach( ( t ) => window.clearTimeout( t ) );
		// eslint-disable-next-line react-hooks/exhaustive-deps -- refresh è l'elenco dei valori da seguire.
	}, [ id, ...refresh ] );
	return state;
}

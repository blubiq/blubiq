



import { type RefObject, useEffect, useLayoutEffect, useState } from 'react';
import { findNodeById, nodeInfo } from '../canvas/nodes';
import type { Rect } from '../canvas/useNodeRect';

export interface NodeBox extends Rect {
	 
	label: string;
}

const key = ( boxes: Record< string, NodeBox > ) =>
	Object.entries( boxes )
		.map(
			( [ id, b ] ) =>
				`${ id }:${ b.top },${ b.left },${ b.width },${ b.height },${ b.label }`
		)
		.join( '|' );

export function useNodeRects(
	doc: Document | null,
	ids: string[],
	



	inPage = false
): Record< string, NodeBox > {
	const [ boxes, setBoxes ] = useState< Record< string, NodeBox > >( {} );
	const list = ids.join( ',' );

	useEffect( () => {
		if ( ! doc || ! list ) {
			setBoxes( {} );
			return;
		}
		const wanted = list.split( ',' );
		let frame = 0;
		let last = '';
		const tick = () => {
			const next: Record< string, NodeBox > = {};
			wanted.forEach( ( id ) => {
				const el = findNodeById( doc, id );
				if ( ! el ) {
					return;
				}
				const r = el.getBoundingClientRect();
				
				if ( r.width === 0 && r.height === 0 ) {
					return;
				}
				const view = inPage ? doc.defaultView : null;
				next[ id ] = {
					top: r.top + ( view?.scrollY ?? 0 ),
					left: r.left + ( view?.scrollX ?? 0 ),
					width: r.width,
					height: r.height,
					label: nodeInfo( el ).label,
				};
			} );
			const current = key( next );
			if ( current !== last ) {
				last = current;
				setBoxes( next );
			}
			frame = requestAnimationFrame( tick );
		};
		tick();
		return () => cancelAnimationFrame( frame );
	}, [ doc, list, inPage ] );

	return boxes;
}







export function useScrollShift(
	doc: Document | null,
	ref: RefObject< HTMLElement | null >,
	active: boolean
): void {
	useLayoutEffect( () => {
		const view = doc?.defaultView;
		if ( ! view || ! active ) {
			return;
		}
		const shift = () => {
			if ( ref.current ) {
				ref.current.style.transform = `translate(${ -view.scrollX }px, ${ -view.scrollY }px)`;
			}
		};
		shift();
		view.addEventListener( 'scroll', shift, { passive: true } );
		return () => view.removeEventListener( 'scroll', shift );
	}, [ doc, ref, active ] );
}

import { useEffect, useState } from 'react';
import { findNodeById } from './nodes';
import { stillRect } from './stillRect';

export interface Rect {
	top: number;
	left: number;
	width: number;
	height: number;
}

const same = ( a: Rect | null, b: Rect | null ) =>
	a === b ||
	( !! a &&
		!! b &&
		a.top === b.top &&
		a.left === b.left &&
		a.width === b.width &&
		a.height === b.height );





export function useNodeRect(
	doc: Document | null,
	id: string | null
): Rect | null {
	return useElementRect( doc, id, nodeRect );
}


const nodeRect = ( doc: Document, id: string ) => {
	const el = findNodeById( doc, id );
	return el ? stillRect( el as HTMLElement ) : null;
};

 
export function useElementRect(
	doc: Document | null,
	id: string | null,
	measure: ( doc: Document, id: string ) => Rect | null
): Rect | null {
	const [ rect, setRect ] = useState< Rect | null >( null );

	useEffect( () => {
		if ( ! doc || ! id ) {
			setRect( null );
			return;
		}
		let frame = 0;
		let last: Rect | null = null;
		const tick = () => {
			const r = measure( doc, id );
			const next = r
				? { top: r.top, left: r.left, width: r.width, height: r.height }
				: null;
			if ( ! same( last, next ) ) {
				last = next;
				setRect( next );
			}
			frame = requestAnimationFrame( tick );
		};
		tick();
		return () => cancelAnimationFrame( frame );
	}, [ doc, id, measure ] );

	return rect;
}

const boundingRect = ( el: Element ): Rect => el.getBoundingClientRect();






export function useNodeRectOnChange(
	doc: Document | null,
	id: string | null,
	 
	version = 0,
	 
	measureRect: ( el: Element ) => Rect = boundingRect
): Rect | null {
	const [ rect, setRect ] = useState< Rect | null >( null );

	useEffect( () => {
		const view = doc?.defaultView;
		if ( ! doc || ! view || ! id ) {
			setRect( null );
			return;
		}
		let last: Rect | null = null;
		let observed: Element | null = null;
		const observer = new view.ResizeObserver( () => measure() );
		
		const find = (): Element | null => {
			const el = findNodeById( doc, id );
			return el?.isConnected ? el : null;
		};
		function measure() {
			const el = find();
			if ( el !== observed ) {
				if ( observed ) {
					observer.unobserve( observed );
				}
				observed = el;
				if ( el ) {
					observer.observe( el );
				}
			}
			
			if ( ! el ) {
				return;
			}
			const r = measureRect( el );
			const next = {
				top: r.top,
				left: r.left,
				width: r.width,
				height: r.height,
			};
			if ( ! same( last, next ) ) {
				last = next;
				setRect( next );
			}
		}
		measure();
		const mutations = new view.MutationObserver( () => measure() );
		mutations.observe( doc.body ?? doc.documentElement, {
			childList: true,
			subtree: true,
		} );
		view.addEventListener( 'scroll', measure, { passive: true } );
		view.addEventListener( 'resize', measure );
		return () => {
			observer.disconnect();
			mutations.disconnect();
			view.removeEventListener( 'scroll', measure );
			view.removeEventListener( 'resize', measure );
		};
	}, [ doc, id, version, measureRect ] );

	return rect;
}

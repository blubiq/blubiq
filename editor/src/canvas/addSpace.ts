




import { useEffect } from 'react';
import { pageEnd } from '../document/pageEnd';
import { getEditorStore } from '../store';
import { ADD_SECTION_SPACE } from './frame';
import { findNodeById } from './nodes';
import { type Rect, useNodeRectOnChange } from './useNodeRect';

export const SPACE_ATTR = 'data-zz-add-space';

 
export function placeAddSpace( doc: Document ): void {
	const document = getEditorStore().getState().document;
	const footer = document
		? document.root.children?.[ pageEnd( document ) ]
		: undefined;
	const anchor = footer ? findNodeById( doc, footer.id ) : null;
	const current = doc.querySelector( `[${ SPACE_ATTR }]` );
	if ( ! anchor?.parentElement ) {
		current?.remove();
		return;
	}
	
	if ( current && current.nextElementSibling === anchor ) {
		return;
	}
	const space = current ?? doc.createElement( 'div' );
	space.setAttribute( SPACE_ATTR, '' );
	space.setAttribute( 'aria-hidden', 'true' );
	anchor.parentElement.insertBefore( space, anchor );
}

 
export function addSpaceRect( page: Element ): Rect {
	const space = page.querySelector( `:scope > [${ SPACE_ATTR }]` );
	if ( space ) {
		return space.getBoundingClientRect();
	}
	const rect = page.getBoundingClientRect();
	return {
		top: rect.bottom - ADD_SECTION_SPACE,
		left: rect.left,
		width: rect.width,
		height: ADD_SECTION_SPACE,
	};
}





export function useAddSpace(
	doc: Document | null,
	pageId: string | null,
	 
	version: number
): Rect | null {
	useEffect( () => {
		const view = doc?.defaultView;
		if ( ! doc || ! view || ! pageId ) {
			return;
		}
		const place = () => placeAddSpace( doc );
		place();
		const observer = new view.MutationObserver( place );
		observer.observe( doc.body ?? doc.documentElement, {
			childList: true,
			subtree: true,
		} );
		return () => {
			observer.disconnect();
			doc.querySelector( `[${ SPACE_ATTR }]` )?.remove();
		};
	}, [ doc, pageId ] );

	return useNodeRectOnChange( doc, pageId, version, addSpaceRect );
}

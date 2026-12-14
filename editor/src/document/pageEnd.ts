



import type { DocNode, ZzDocument } from '../api/types';
import { canvasNode } from '../canvas/frame';
import { editorConfig } from '../config';






export function isFooter( node: DocNode ): boolean {
	if ( node.type === 'global' ) {
		return !! canvasNode( node.id )?.lastElementChild?.matches( 'footer' );
	}
	return node.type === 'section' && node.props?.tag === 'footer';
}





export function pageEnd( document: ZzDocument ): number {
	const sections = document.root.children ?? [];
	let index = sections.length;
	if ( editorConfig()?.template?.type === 'footer' ) {
		return index;
	}
	while ( index > 0 && isFooter( sections[ index - 1 ] ) ) {
		index--;
	}
	return index;
}

const contains = ( node: DocNode, id: string ): boolean =>
	node.id === id ||
	( node.children ?? [] ).some( ( child ) => contains( child, id ) );





export function sectionIndex(
	document: ZzDocument,
	selectedId: string | null
): number {
	const end = pageEnd( document );
	const index = selectedId
		? ( document.root.children ?? [] ).findIndex( ( section ) =>
				contains( section, selectedId )
			)
		: -1;
	return index >= 0 ? Math.min( index + 1, end ) : end;
}

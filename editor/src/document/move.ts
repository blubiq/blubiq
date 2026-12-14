


import type { DocNode, Operation, ZzDocument } from '../api/types';
import { locate } from './tree';

export type DropPosition = 'before' | 'after' | 'inside';

 
export function canContain( parentType: string, childType: string ): boolean {
	
	if ( parentType === 'page' ) {
		return childType === 'section' || childType === 'global';
	}
	if ( parentType === 'section' || parentType === 'container' ) {
		return ! [ 'page', 'section', 'global' ].includes( childType );
	}
	return false;
}

const contains = ( node: DocNode, id: string ): boolean =>
	node.id === id ||
	( node.children ?? [] ).some( ( child ) => contains( child, id ) );





export function moveOperation(
	document: ZzDocument,
	dragId: string,
	targetId: string,
	position: DropPosition
): Operation | null {
	const drag = locate( document, dragId );
	const target = locate( document, targetId );
	if ( ! drag?.parent || ! target || contains( drag.node, targetId ) ) {
		return null;
	}

	let parent: DocNode;
	let index: number;
	if ( position === 'inside' ) {
		parent = target.node;
		index = parent.children?.length ?? 0;
	} else {
		if ( ! target.parent ) {
			return null;
		}
		parent = target.parent;
		index = target.index + ( position === 'after' ? 1 : 0 );
	}
	if ( ! canContain( parent.type, drag.node.type ) ) {
		return null;
	}
	
	if ( parent.id === drag.parent.id && drag.index < index ) {
		index--;
	}
	if ( parent.id === drag.parent.id && index === drag.index ) {
		return null;
	}
	return { op: 'move', nodeId: dragId, parentId: parent.id, index };
}

 
export function ancestors(
	document: ZzDocument | null,
	id: string | null
): string[] {
	const path: string[] = [];
	const walk = ( node: DocNode ): boolean => {
		if ( node.id === id ) {
			return true;
		}
		for ( const child of node.children ?? [] ) {
			if ( walk( child ) ) {
				path.unshift( node.id );
				return true;
			}
		}
		return false;
	};
	if ( document && id ) {
		walk( document.root );
	}
	return path;
}

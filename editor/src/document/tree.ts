


import type { DocNode, ZzDocument } from '../api/types';
import { isPerDevice } from '../../../schema/breakpoints';

export interface Located {
	node: DocNode;
	parent: DocNode | null;
	index: number;
}

export function locate(
	document: ZzDocument | null,
	id: string | null
): Located | null {
	if ( ! document || ! id ) {
		return null;
	}
	const walk = (
		node: DocNode,
		parent: DocNode | null,
		index: number
	): Located | null => {
		if ( node.id === id ) {
			return { node, parent, index };
		}
		const children = node.children ?? [];
		for ( let i = 0; i < children.length; i++ ) {
			const found = walk( children[ i ], node, i );
			if ( found ) {
				return found;
			}
		}
		return null;
	};
	return walk( document.root, null, 0 );
}

 
export function isResponsive(
	value: unknown
): value is Record< string, unknown > {
	return isPerDevice( value );
}

 
export function describeNode(
	node: DocNode | undefined,
	typeName: ( type: string ) => string
): string {
	if ( ! node ) {
		return '';
	}
	return node.label
		? `${ typeName( node.type ) } «${ node.label }»`
		: typeName( node.type );
}

 
export function pathTo(
	root: DocNode | undefined,
	id: string | null
): DocNode[] {
	if ( ! root || ! id ) {
		return [];
	}
	if ( root.id === id ) {
		return [ root ];
	}
	for ( const child of root.children ?? [] ) {
		const path = pathTo( child, id );
		if ( path.length ) {
			return [ root, ...path ];
		}
	}
	return [];
}





import type { DocNode, Operation, ZzDocument } from '../api/types';
import { canContain } from './move';
import { announceClipboard } from './styleClipboard';
import { locate } from './tree';

const KEY = 'blubiq:clipboard';

export function copyNode( node: DocNode ): void {
	try {
		window.localStorage.setItem(
			KEY,
			JSON.stringify( { node, copiedAt: Date.now() } )
		);
	} catch {
		
	}
	
	announceClipboard();
}

export function readClipboard(): DocNode | null {
	try {
		const data = JSON.parse( window.localStorage.getItem( KEY ) ?? 'null' );
		return data?.node && typeof data.node.type === 'string'
			? data.node
			: null;
	} catch {
		return null;
	}
}






export function pasteOperation(
	document: ZzDocument,
	selectedId: string | null,
	node: DocNode
): Operation | null {
	const selected =
		locate( document, selectedId ) ?? locate( document, document.root.id );
	if ( ! selected ) {
		return null;
	}
	const insert = ( parentId: string, index?: number ): Operation => ( {
		op: 'insert',
		parentId,
		...( index === undefined ? {} : { index } ),
		node,
		regenerateIds: true,
	} );

	
	if ( canContain( selected.node.type, node.type ) ) {
		return insert( selected.node.id );
	}
	
	let current = selected;
	while ( current.parent ) {
		if ( canContain( current.parent.type, node.type ) ) {
			return insert( current.parent.id, current.index + 1 );
		}
		current = locate( document, current.parent.id )!;
	}
	return null;
}

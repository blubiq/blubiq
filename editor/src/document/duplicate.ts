




import type { DocNode, ZzDocument } from '../api/types';
import { remapInteractions } from '../interactions/remap';

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

 
function collect( node: DocNode, into: Set< string > ): Set< string > {
	into.add( node.id );
	for ( const child of node.children ?? [] ) {
		collect( child, into );
	}
	return into;
}

 
export function newId(
	used: Set< string >,
	random: () => number = Math.random
): string {
	let id = '';
	do {
		id = 'n_';
		for ( let i = 0; i < 8; i++ ) {
			id += ALPHABET[ Math.floor( random() * ALPHABET.length ) ];
		}
	} while ( used.has( id ) );
	used.add( id );
	return id;
}

 
export function duplicateIds(
	node: DocNode,
	document: ZzDocument,
	random?: () => number
): Record< string, string > {
	const used = collect( document.root, new Set() );
	const ids: Record< string, string > = {};
	for ( const id of collect( node, new Set() ) ) {
		ids[ id ] = newId( used, random );
	}
	return ids;
}

 
export function withIds(
	node: DocNode,
	ids: Record< string, string >
): DocNode {
	return {
		...node,
		id: ids[ node.id ] ?? node.id,
		
		...( node.style?.interactions
			? { style: remapInteractions( node.style, ids ) }
			: {} ),
		...( node.children
			? {
					children: node.children.map( ( child ) =>
						withIds( child, ids )
					),
				}
			: {} ),
	};
}

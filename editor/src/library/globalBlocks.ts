




import { __, sprintf } from '../i18n';
import type { DocNode, Operation, ZzDocument } from '../api/types';
import { locate } from '../document/tree';
import { getEditorStore } from '../store';
import { method } from '../api/current';

 
export const GLOBAL_PREFIX = 'global:';

export const globalNode = ( id: string, ref: number ): DocNode => ( {
	id,
	type: 'global',
	props: { ref },
} );

 
export function unlinkOperations(
	document: ZzDocument,
	nodeId: string,
	sections: DocNode[]
): Operation[] {
	const index = ( document.root.children ?? [] ).findIndex(
		( child ) => child.id === nodeId
	);
	if ( index < 0 ) {
		return [];
	}
	return [
		{ op: 'delete', nodeId },
		...sections.map( ( node, i ): Operation => ( {
			op: 'insert',
			parentId: document.root.id,
			index: index + i,
			node,
			regenerateIds: true,
		} ) ),
	];
}





export async function saveAsGlobalBlock(
	sectionId: string,
	title: string
): Promise< void > {
	const { api, apply, document } = getEditorStore().getState();
	const located = locate( document, sectionId );
	if ( ! document || ! located || located.parent?.id !== document.root.id ) {
		return;
	}
	const block = await method( api, 'createGlobalBlock' )( title );
	try {
		const state = await api.getDocument( block.id );
		await api.applyOperations(
			block.id,
			state.documentVersion,
			[
				{
					op: 'insert',
					parentId: state.document.root.id,
					node: located.node,
					regenerateIds: true,
				},
			],
			title
		);
		await api.publish( block.id );
		await apply(
			[
				{
					op: 'replace',
					nodeId: sectionId,
					node: globalNode( sectionId, block.id ),
				},
			],
			sprintf(
				/* translators: %s: Global block name. */
				__( 'Global block "%s" created', 'blubiq' ),
				title
			)
		);
	} catch ( error ) {
		
		await method( api, 'deleteGlobalBlock' )( block.id ).catch( () => {} );
		throw error;
	}
}

 
export async function unlinkGlobalBlock( nodeId: string ): Promise< void > {
	const { api, apply, document } = getEditorStore().getState();
	const node = locate( document, nodeId )?.node;
	const ref = Number( node?.props?.ref );
	if ( ! document || ! ref ) {
		return;
	}
	const state = await api.getDocument( ref );
	if ( state.hasUnpublishedChanges ) {
		throw new Error(
			__(
				'The block has unpublished changes: publish or discard them before disconnecting it.',
				'blubiq'
			)
		);
	}
	await apply(
		unlinkOperations(
			document,
			nodeId,
			state.document.root.children ?? []
		),
		__( 'Global block disconnected', 'blubiq' )
	);
}





export function editorUrl( ref: number, current: string ): string {
	const url = new URL( current );
	const back = url.toString();
	url.search = '';
	url.searchParams.set( 'page', 'blubiq-editor' );
	url.searchParams.set( 'post', String( ref ) );
	url.searchParams.set( 'blubiq-return', back );
	return url.toString();
}

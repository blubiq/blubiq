



import { __, sprintf } from '../i18n';
import { findNodeById, typeLabel } from '../canvas/nodes';
import { COPY_OF, showCopy, showDuplicate } from '../canvas/patch';
import { duplicateIds, withIds } from './duplicate';
import { canvasDocument } from '../components/canvasLive';
import { getEditorStore } from '../store';
import { leaveEditorTo } from '../components/leaveEditor';
import { copyNode, pasteOperation, readClipboard } from './clipboard';
import type { Level } from './levels';
import {
	canChangeStructure,
	insertLevel,
	structureAbility,
	structureLevel,
} from './permissions';
import { can } from '../permissions';
import { describeNode, locate } from './tree';
import {
	copyStyle,
	pasteStyleOperation,
	readStyle,
	resetStyleOperation,
} from './styleClipboard';
import { editorConfig } from '../config';
import { method } from '../api/current';





export function allowed( required: Level | null ): boolean {
	const { level, showNotice } = getEditorStore().getState();
	if ( ! required ) {
		return false;
	}
	if ( can( structureAbility( required ), level ) ) {
		return true;
	}
	showNotice(
		required === 'layout'
			? __(
					'Your editing level doesn’t allow adding, moving or deleting sections.',
					'blubiq'
				)
			: __(
					'Your editing level doesn’t allow adding, moving or deleting elements inside sections.',
					'blubiq'
				)
	);
	return false;
}

 
export function canEditStructure( id: string | null ): boolean {
	const { level, document } = getEditorStore().getState();
	return canChangeStructure( level, document, id );
}

export function copySelected( cut = false ): void {
	const { document, selectedId, apply, showNotice } =
		getEditorStore().getState();
	const found = locate( document, selectedId );
	if ( ! found || ! found.parent ) {
		return;
	}
	if ( cut && ! allowed( structureLevel( document, selectedId ) ) ) {
		return;
	}
	copyNode( found.node );
	const name = describeNode( found.node, typeLabel );
	if ( cut ) {
		void apply(
			[ { op: 'delete', nodeId: found.node.id } ],
			sprintf(
				/* translators: %s: Element name. */
				__( 'Cut: %s', 'blubiq' ),
				name
			)
		).catch( () => {} );
	}
	showNotice(
		sprintf(
			/* translators: %s: Element name. */
			__( 'Copied: %s', 'blubiq' ),
			name
		)
	);
}

export async function pasteClipboard(): Promise< void > {
	const { document, selectedId, apply, select, showNotice } =
		getEditorStore().getState();
	const node = readClipboard();
	if ( ! document || ! node ) {
		return;
	}
	const operation = pasteOperation( document, selectedId, node );
	if ( ! operation ) {
		showNotice(
			__( 'Select a section or container to paste into.', 'blubiq' )
		);
		return;
	}
	const parent =
		'parentId' in operation ? locate( document, operation.parentId ) : null;
	if ( ! parent || ! allowed( insertLevel( parent.node.type ) ) ) {
		return;
	}
	try {
		const outcome = await apply(
			[ operation ],
			sprintf(
				/* translators: %s: Element name. */
				__( 'Pasted: %s', 'blubiq' ),
				describeNode( node, typeLabel )
			)
		);
		const id = outcome.created[ 0 ]?.[ 0 ];
		if ( id ) {
			select( id );
		}
	} catch {}
}

 
const nameOf = ( id: string ): string => {
	const { document } = getEditorStore().getState();
	return describeNode( locate( document, id )?.node, typeLabel );
};

 
export function deleteNode( id: string ): void {
	const { document, apply, select, selectedId } = getEditorStore().getState();
	const found = locate( document, id );
	if ( ! found?.parent || ! allowed( structureLevel( document, id ) ) ) {
		return;
	}
	const name = nameOf( id );
	if ( selectedId === id ) {
		select( null );
	}
	
	
	const doc = canvasDocument();
	const el = doc ? findNodeById( doc, id ) : null;
	el?.setAttribute( 'data-zz-removing', '' );
	void apply(
		[ { op: 'delete', nodeId: id } ],
		sprintf(
			/* translators: %s: Element name. */
			__( 'Deleted: %s', 'blubiq' ),
			name
		)
	).catch( () => el?.removeAttribute( 'data-zz-removing' ) );
}

 
export async function duplicateNode( id: string ): Promise< void > {
	const { document, apply, select } = getEditorStore().getState();
	const located = locate( document, id );
	if (
		! document ||
		! located?.parent ||
		! allowed( structureLevel( document, id ) )
	) {
		return;
	}
	const label = sprintf(
		/* translators: %s: Element name. */
		__( 'Duplicated: %s', 'blubiq' ),
		nameOf( id )
	);
	
	
	
	const ids = duplicateIds( located.node, document );
	const copyId = ids[ id ];
	const parentId = located.parent.id;
	const index =
		( located.parent.children ?? [] ).findIndex( ( c ) => c.id === id ) + 1;
	const doc = canvasDocument();
	const drawn = doc ? showDuplicate( doc, id, ids ) : false;
	if ( drawn ) {
		select( copyId );
	}
	try {
		await apply(
			[
				{
					op: 'insert',
					parentId,
					index,
					node: withIds( located.node, ids ),
				},
			],
			label
		);
		if ( ! drawn ) {
			select( copyId );
		}
	} catch ( error ) {
		
		
		
		
		if ( drawn && doc ) {
			for ( const made of Object.values( ids ) ) {
				doc.querySelector( `[data-zz-id="${ made }"]` )?.remove();
				doc.head
					.querySelector( `style[data-zz-css="${ made }"]` )
					?.remove();
			}
		}
		const status = ( error as { status?: number } ).status ?? 0;
		if ( status >= 400 && status < 500 ) {
			await duplicateOnServer( id, label );
		}
	}
}

 
async function duplicateOnServer( id: string, label: string ): Promise< void > {
	const { apply, select } = getEditorStore().getState();
	const doc = canvasDocument();
	const shown = doc ? showCopy( doc, id ) : false;
	try {
		const outcome = await apply(
			[ { op: 'duplicate', nodeId: id } ],
			label
		);
		const copy = outcome.created[ 0 ]?.[ 0 ];
		if ( copy ) {
			select( copy );
		}
	} catch {
		if ( shown ) {
			doc?.querySelector( `[${ COPY_OF }="${ id }"]` )?.remove();
		}
	}
}

 
export const browser = {
	
	open: ( url: string ): void => void leaveEditorTo( url, false ),
};






export async function duplicatePage(): Promise< void > {
	const { api, postId, saveNow, showNotice } = getEditorStore().getState();
	if ( ! ( await saveNow() ) ) {
		showNotice(
			__( 'Unsaved changes: the copy wasn’t created.', 'blubiq' )
		);
		return;
	}
	try {
		const copy = await method( api, 'duplicate' )( postId );
		showNotice(
			sprintf(
				/* translators: %s: Copy title. */
				__( 'Draft copy created: %s', 'blubiq' ),
				copy.title
			)
		);
		browser.open( copy.editUrl );
	} catch ( error ) {
		showNotice(
			( error as { message?: string } )?.message ||
				__( 'The copy wasn’t created: try again.', 'blubiq' )
		);
	}
}

 
export function selectParent( id: string ): void {
	const { document, select } = getEditorStore().getState();
	const parent = locate( document, id )?.parent;
	if ( parent ) {
		select( parent.id );
	}
}

 




export function canUseAsSitePart( id: string ): boolean {
	const { document } = getEditorStore().getState();
	const found = locate( document, id );
	return (
		!! editorConfig()?.siteParts &&
		found?.node.type === 'section' &&
		found.parent?.type === 'page'
	);
}

export function canSaveAsBlock( id: string ): boolean {
	const { document, level } = getEditorStore().getState();
	const found = locate( document, id );
	return (
		can( 'sections', level ) &&
		found?.node.type === 'section' &&
		found.parent?.type === 'page' &&
		! editorConfig()?.block
	);
}







export function saveBlockReason( id: string ): string {
	const { document, level } = getEditorStore().getState();
	if ( editorConfig()?.block ) {
		return __(
			'This is already a global block: you can’t create another inside a block.',
			'blubiq'
		);
	}
	if ( ! can( 'sections', level ) ) {
		return __(
			'Your level doesn’t allow creating global blocks: you need the Layout level or higher.',
			'blubiq'
		);
	}
	const found = locate( document, id );
	if ( found?.node.type !== 'section' || found.parent?.type !== 'page' ) {
		return editorConfig()?.email
			? __(
					'Only a whole section becomes a global block, one that sits directly in the email body: select the section that contains this element (also from Structure) and save that one.',
					'blubiq'
				)
			: __(
					'Only a whole section becomes a global block, one that sits directly on the page: select the section that contains this element (also from Structure) and save that one.',
					'blubiq'
				);
	}
	return '';
}

 
export function canStyle(): boolean {
	return can( 'tokens', getEditorStore().getState().level );
}

 
export function copyNodeStyle( id: string ): void {
	const { document, showNotice } = getEditorStore().getState();
	const found = locate( document, id );
	if ( ! found ) {
		return;
	}
	copyStyle( found.node );
	showNotice(
		sprintf(
			/* translators: %s: Element name. */
			__( 'Style copied: %s', 'blubiq' ),
			describeNode( found.node, typeLabel )
		)
	);
}

 
export function pasteNodeStyle( id: string ): void {
	const { document, apply, showNotice } = getEditorStore().getState();
	const found = locate( document, id );
	if ( ! found || ! canStyle() ) {
		return;
	}
	const copied = readStyle();
	if ( ! copied ) {
		showNotice(
			__(
				'Copy an element’s style first (Shift+Alt/Option+C).',
				'blubiq'
			)
		);
		return;
	}
	const operation = pasteStyleOperation( found.node, copied );
	if ( operation ) {
		void apply(
			[ operation ],
			sprintf(
				/* translators: %s: Element name. */
				__( 'Style pasted: %s', 'blubiq' ),
				describeNode( found.node, typeLabel )
			)
		).catch( () => {} );
	}
}

 
export function resetNodeStyle( id: string ): void {
	const { document, apply } = getEditorStore().getState();
	const found = locate( document, id );
	const operation = found ? resetStyleOperation( found.node ) : null;
	if ( ! found || ! operation || ! canStyle() ) {
		return;
	}
	void apply(
		[ operation ],
		sprintf(
			/* translators: %s: Element name. */
			__( 'Style reset: %s', 'blubiq' ),
			describeNode( found.node, typeLabel )
		)
	).catch( () => {} );
}

 
export function showInStructure( id: string ): void {
	const { select, structureOpen, toggleStructure } =
		getEditorStore().getState();
	select( id );
	if ( ! structureOpen ) {
		toggleStructure();
	}
	
	window.setTimeout( () => {
		const row = window.document.querySelector< HTMLElement >(
			'.zz-structure .zz-nav__row.is-selected'
		);
		row?.scrollIntoView( { block: 'center', behavior: 'smooth' } );
		row?.classList.add( 'is-spotlight' );
		window.setTimeout(
			() => row?.classList.remove( 'is-spotlight' ),
			1600
		);
	}, 120 );
}

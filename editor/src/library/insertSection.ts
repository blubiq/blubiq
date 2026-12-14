


import { __, sprintf } from '../i18n';
import { sectionIndex } from '../document/pageEnd';
import { getEditorStore } from '../store';
import { fillMenus } from './fillMenus';
import { GLOBAL_PREFIX, globalNode } from './globalBlocks';
import { adoptImported, readySections } from './importSections';
import { ApiError } from '../api/types';
import { offerFromError } from './cloudLibrary';
export async function insertSection(
	name: string,
	index?: number
): Promise< void > {
	const { api, apply, select, document, selectedId, library, addSlot } =
		getEditorStore().getState();
	if ( ! document ) {
		return;
	}
	
	const at = index ?? addSlot ?? sectionIndex( document, selectedId );
	if ( index === undefined && addSlot !== null ) {
		getEditorStore().getState().setAddSlot( null );
	}
	if ( name.startsWith( GLOBAL_PREFIX ) ) {
		
		const outcome = await apply(
			[
				{
					op: 'insert',
					parentId: document.root.id,
					index: at,
					node: globalNode(
						'n_global',
						Number( name.slice( GLOBAL_PREFIX.length ) )
					),
					regenerateIds: true,
				},
			],
			__( 'Added a global block', 'blubiq' )
		);
		const id = outcome.created[ 0 ]?.[ 0 ];
		if ( id ) {
			select( id );
		}
		return;
	}
	
	let ready: Awaited< ReturnType< typeof readySections > >;
	try {
		ready = await readySections( api, [ name ] );
	} catch ( error ) {
		
		const state = getEditorStore().getState();
		const offer = offerFromError(
			error,
			name,
			library.sections.find( ( section ) => section.name === name ),
			state.libraryStatus?.buyUrl ?? ''
		);
		if ( offer ) {
			state.setLibraryOffer( offer );
			return;
		}
		
		if ( error instanceof ApiError ) {
			state.showNotice( error.message, 6000 );
		}
		throw error;
	}
	const { sections, result } = ready;
	const section = sections[ 0 ];
	adoptImported( result );
	const outcome = await apply(
		[
			{
				op: 'insert',
				parentId: document.root.id,
				index: at,
				node: fillMenus(
					section.node,
					library.components,
					library.menus[ 0 ]?.id
				),
				regenerateIds: true,
			},
		],
		sprintf(
			/* translators: %s: Section name. */
			__( 'Added the section "%s"', 'blubiq' ),
			section.title
		)
	);
	const id = outcome.created[ 0 ]?.[ 0 ];
	if ( id ) {
		select( id );
	}
}

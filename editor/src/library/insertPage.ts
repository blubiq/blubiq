



import { __, sprintf } from '../i18n';
import type { DocNode, Operation, ZzDocument } from '../api/types';
import type { PageTemplate } from '../config';
import { pageEnd } from '../document/pageEnd';
import { getEditorStore } from '../store';
import { fillMenus } from './fillMenus';
import { adoptImported, readySections } from './importSections';

export type PageMode = 'append' | 'replace';

 
export function pageOperations(
	document: ZzDocument,
	sections: DocNode[],
	mode: PageMode
): Operation[] {
	const current = document.root.children ?? [];
	const start = mode === 'replace' ? 0 : pageEnd( document );
	return [
		...( mode === 'replace'
			? current.map( ( section ): Operation => ( {
					op: 'delete',
					nodeId: section.id,
				} ) )
			: [] ),
		...sections.map( ( node, i ): Operation => ( {
			op: 'insert',
			parentId: document.root.id,
			index: start + i,
			node,
			regenerateIds: true,
		} ) ),
	];
}

export async function insertPage(
	template: PageTemplate,
	mode: PageMode
): Promise< void > {
	const { api, apply, select, document, library } =
		getEditorStore().getState();
	if ( ! document ) {
		return;
	}
	
	const { sections, result } = await readySections(
		api,
		template.sections,
		template.name
	);
	adoptImported( result );
	const nodes = sections.map( ( section ) =>
		fillMenus( section.node, library.components, library.menus[ 0 ]?.id )
	);
	const outcome = await apply(
		pageOperations( document, nodes, mode ),
		sprintf(
			/* translators: %s: Page template name, e.g. About us. */
			__( 'Page template: %s', 'blubiq' ),
			template.title
		)
	);
	
	const first = outcome.created.find( ( ids ) => ids.length )?.[ 0 ];
	if ( first ) {
		select( first );
	}
}

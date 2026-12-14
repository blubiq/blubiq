



import { __, sprintf } from '../i18n';
import { allowed } from '../document/actions';
import { pageEnd } from '../document/pageEnd';
import { insertLevel } from '../document/permissions';
import { locate } from '../document/tree';
import { getEditorStore } from '../store';
import { fillMenus } from './fillMenus';
import {
	type InsertPlace,
	inSection,
	insertPlace,
	type Widget,
} from './widgets';






export async function insertWidget(
	widget: Widget,
	place?: InsertPlace | null,
	wrap = false
): Promise< void > {
	const { document, selectedId, apply, select, library } =
		getEditorStore().getState();
	if ( ! document ) {
		return;
	}
	let node = fillMenus(
		widget.node,
		library.components,
		library.menus[ 0 ]?.id
	);
	let target = place ?? insertPlace( document, selectedId, node.type );
	if ( wrap || ! target ) {
		node = inSection( node );
		target =
			wrap && place
				? place
				: {
						parentId: document.root.id,
						index: pageEnd( document ),
					};
		wrap = true;
	}
	const parent = locate( document, target.parentId )?.node;
	if ( ! parent || ! allowed( insertLevel( parent.type ) ) ) {
		return;
	}
	try {
		const outcome = await apply(
			[
				{
					op: 'insert',
					parentId: target.parentId,
					index: target.index,
					node,
					regenerateIds: true,
				},
			],
			sprintf(
				/* translators: %s: Widget name, e.g. Heading. */
				__( 'Added: %s', 'blubiq' ),
				widget.label
			)
		);
		
		
		const ids = outcome.created[ 0 ] ?? [];
		const id = ids[ ( wrap ? 1 : 0 ) + ( widget.focus ?? 0 ) ] ?? ids[ 0 ];
		if ( id ) {
			select( id );
		}
	} catch {}
}

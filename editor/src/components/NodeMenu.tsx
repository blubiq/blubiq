import { useMemo } from 'react';
import { Popover } from '../ui/Popover';
import { __ } from '../i18n';
import { typeLabel } from '../canvas/nodes';
import { describeNode, locate } from '../document/tree';
import { useEditorStore } from '../store';
import { NodeActionsList, useNodeActions } from './NodeActions';







export function NodeMenu() {
	const menu = useEditorStore( ( s ) => s.nodeMenu );
	const close = useEditorStore( ( s ) => s.closeNodeMenu );
	const document = useEditorStore( ( s ) => s.document );
	const groups = useNodeActions(
		menu?.id ?? '',
		menu?.place === 'toolbar' ? 'toolbar' : 'context'
	);

	
	const anchor = useMemo(
		() =>
			menu
				? {
						getBoundingClientRect: () =>
							new DOMRect( menu.x, menu.y, 0, 0 ),
					}
				: null,
		[ menu ]
	);
	const found = menu ? locate( document, menu.id ) : null;
	if ( ! menu || ! found || ! anchor ) {
		return null;
	}
	return (
		<Popover
			anchor={ anchor }
			placement="bottom-start"
			onClose={ close }
			onFocusOutside={ close }
			className="zz-node-menu"
		>
			<p className="zz-node-menu__title">
				{ found.parent
					? describeNode( found.node, typeLabel )
					: __( 'Page', 'blubiq' ) }
			</p>
			<NodeActionsList
				groups={ groups }
				label={ __( 'Element actions', 'blubiq' ) }
				onDone={ close }
			/>
		</Popover>
	);
}

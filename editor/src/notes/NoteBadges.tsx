






import { useEffect, useRef } from 'react';
import { __, _n, sprintf } from '../i18n';
import { useEditorStore } from '../store';
import { Icon } from '../ui/Icon';
import { Tooltip } from '../ui/Tooltip';
import { useNodeRects, useScrollShift } from '../seo/useNodeRects';
import { openByNode, useNotesStore } from './store';
import { editorConfig } from '../config';
import './notes.css';

export function NoteBadges( {
	doc,
	scale,
}: {
	doc: Document | null;
	scale: number;
} ) {
	const notes = useNotesStore( ( s ) => s.notes );
	const shown = useNotesStore( ( s ) => s.shown );
	const open = useNotesStore( ( s ) => s.open );
	const rootId = useEditorStore( ( s ) => s.document?.root.id ) ?? '';
	
	const editing = useEditorStore( ( s ) => !! s.editingId );
	const byNode = new Map< string, number >();
	for ( const [ node, count ] of openByNode( notes ) ) {
		const id = node || rootId;
		byNode.set( id, ( byNode.get( id ) ?? 0 ) + count );
	}
	const visible = shown && ! editing && byNode.size > 0;
	const boxes = useNodeRects(
		doc,
		visible ? [ ...byNode.keys() ] : [],
		true
	);
	
	const layer = useRef< HTMLDivElement >( null );
	useScrollShift( doc, layer, visible && !! doc );

	
	useEffect( () => {
		const wanted = editorConfig()?.notes?.open;
		const note = wanted
			? notes.find( ( item ) => item.id === wanted )
			: null;
		if ( ! note ) {
			return;
		}
		const timer = window.setTimeout( () => {
			window.document
				.querySelector(
					`[data-zz-note-node="${ note.node || rootId }"]`
				)
				?.classList.add( 'is-calling' );
		}, 600 );
		return () => window.clearTimeout( timer );
	}, [ notes, rootId ] );

	if ( ! visible || ! doc ) {
		return null;
	}
	return (
		<div
			ref={ layer }
			className="zz-note-badges"
			role="group"
			aria-label={ __( 'Notes on the page', 'blubiq' ) }
		>
			{ [ ...byNode.entries() ].map( ( [ id, count ] ) => {
				const box = boxes[ id ];
				if ( ! box ) {
					return null;
				}
				const label = sprintf(
					/* translators: 1: Page element, 2: Number of notes. */
					_n(
						'%1$s: %2$d note to read',
						'%1$s: %2$d notes to read',
						count,
						'blubiq'
					),
					box.label,
					count
				);
				return (
					<div
						key={ id }
						className="zz-note-badge-anchor"
						style={ { top: box.top, left: box.left } }
					>
						<Tooltip text={ label } side="top" contents>
							<button
								type="button"
								className="zz-note-badge"
								style={
									scale !== 1
										? { scale: String( 1 / scale ) }
										: undefined
								}
								aria-label={ label }
								aria-haspopup="dialog"
								data-zz-note-node={ id }
								onClick={ () => open( id ) }
							>
								<Icon name="note" size={ 13 } />
								<span aria-hidden="true">{ count }</span>
							</button>
						</Tooltip>
					</div>
				);
			} ) }
		</div>
	);
}

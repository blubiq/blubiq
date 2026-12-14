








import { useEffect, useRef } from 'react';
import { __ } from '../i18n';
import { findNodeById } from '../canvas/nodes';
import { useElementRect } from '../canvas/useNodeRect';
import { getEditorStore, useEditorStore } from '../store';
import { reducedMotion } from '../ui/easing';
import { Icon } from '../ui/Icon';
import { Tooltip } from '../ui/Tooltip';
import { editorConfig } from '../config';

export const SLOT_ATTR = 'data-zz-add-slot';
 
const CLOSING = 'data-zz-add-slot-closing';
const SLOT_HEIGHT = '150px';
const SLOT_MARGIN = '16px';
 
const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';
const DURATION = 260;

 
export const openSlot = ( doc: Document ): HTMLElement | null =>
	doc.querySelector< HTMLElement >( `[${ SLOT_ATTR }]:not([${ CLOSING }])` );

 
const frames = ( open: boolean ): Keyframe =>
	open
		? {
				height: SLOT_HEIGHT,
				marginTop: SLOT_MARGIN,
				marginBottom: SLOT_MARGIN,
				opacity: 1,
			}
		: { height: '0px', marginTop: '0px', marginBottom: '0px', opacity: 0 };








function placeSlot( doc: Document, index: number, animate: boolean ): void {
	doc.querySelectorAll( `[${ SLOT_ATTR }]` ).forEach( ( el ) => el.remove() );
	const root = getEditorStore().getState().document?.root;
	if ( ! root ) {
		return;
	}
	const page = findNodeById( doc, root.id );
	const before = root.children?.[ index ];
	const anchor = before ? findNodeById( doc, before.id ) : null;
	const parent = anchor?.parentElement ?? page;
	if ( ! parent ) {
		return;
	}
	const slot = doc.createElement( 'div' );
	slot.setAttribute( SLOT_ATTR, '' );
	slot.setAttribute( 'aria-hidden', 'true' );
	
	
	Object.assign( slot.style, {
		boxSizing: 'border-box',
		height: SLOT_HEIGHT,
		margin: SLOT_MARGIN,
		overflow: 'hidden',
		border: '2px dashed #d3beeb',
		borderRadius: '12px',
		background: 'rgb(238 241 236 / 70%)',
	} );
	parent.insertBefore( slot, anchor );
	if ( animate && ! reducedMotion() ) {
		slot.animate( [ frames( false ), frames( true ) ], {
			duration: DURATION,
			easing: EASE,
		} );
	}
}

 
function closeSlot( doc: Document ): void {
	const slot = openSlot( doc );
	if ( ! slot ) {
		return;
	}
	if ( reducedMotion() || ! slot.animate ) {
		slot.remove();
		return;
	}
	slot.setAttribute( CLOSING, '' );
	slot.animate( [ frames( true ), frames( false ) ], {
		duration: DURATION,
		easing: EASE,
		fill: 'forwards',
	} ).onfinish = () => slot.remove();
}


const measureSlot = ( doc: Document ) => {
	const rect = openSlot( doc )?.getBoundingClientRect();
	return rect && rect.height > 0 ? rect : null;
};

export function AddSlot( {
	doc,
	version,
	scale,
}: {
	doc: Document | null;
	 
	version: number;
	scale: number;
} ) {
	const slot = useEditorStore( ( s ) => s.addSlot );
	const setAddSlot = useEditorStore( ( s ) => s.setAddSlot );
	const setAddOpen = useEditorStore( ( s ) => s.setAddOpen );

	
	const placed = useRef< number | null >( null );
	useEffect( () => {
		if ( ! doc ) {
			return;
		}
		if ( slot === null ) {
			if ( placed.current !== null ) {
				closeSlot( doc );
			}
			placed.current = null;
			return;
		}
		placeSlot( doc, slot, placed.current !== slot );
		placed.current = slot;
	}, [ doc, slot, version ] );
	
	useEffect(
		() => () =>
			doc
				?.querySelectorAll( `[${ SLOT_ATTR }]` )
				.forEach( ( el ) => el.remove() ),
		[ doc ]
	);

	useEffect( () => {
		if ( slot === null ) {
			return;
		}
		const onKey = ( event: KeyboardEvent ) => {
			
			if (
				event.key === 'Escape' &&
				! event.defaultPrevented &&
				! getEditorStore().getState().addOpen
			) {
				setAddSlot( null );
			}
		};
		window.addEventListener( 'keydown', onKey );
		doc?.addEventListener( 'keydown', onKey );
		return () => {
			window.removeEventListener( 'keydown', onKey );
			doc?.removeEventListener( 'keydown', onKey );
		};
	}, [ doc, slot, setAddSlot ] );

	const rect = useElementRect(
		doc,
		slot === null ? null : String( slot ),
		measureSlot
	);
	if ( slot === null || ! rect ) {
		return null;
	}
	const choices = [
		{
			choice: 'structure' as const,
			icon: 'plus',
			label: __( 'Add a structure', 'blubiq' ),
		},
		{
			choice: 'template' as const,
			icon: 'layout-template',
			label: __( 'Import a template', 'blubiq' ),
		},
		...( editorConfig()?.mcp
			? [
					{
						choice: 'ai' as const,
						icon: 'sparkles',
						label: __( 'Build with AI', 'blubiq' ),
					},
				]
			: [] ),
	];
	return (
		<div
			className="zz-add-slot"
			style={ {
				top: rect.top,
				left: rect.left,
				width: rect.width,
				height: rect.height,
			} }
		>
			<div
				className="zz-add-slot__tools"
				style={
					scale !== 1 ? { scale: String( 1 / scale ) } : undefined
				}
			>
				{ choices.map( ( item ) => (
					<Tooltip key={ item.choice } text={ item.label } side="top">
						<button
							type="button"
							className={ `zz-add-slot__button is-${ item.choice }` }
							aria-label={ item.label }
							
							tabIndex={ -1 }
							
							
							onClick={ () =>
								setAddOpen( true, slot, item.choice )
							}
						>
							<Icon name={ item.icon } size={ 20 } />
						</button>
					</Tooltip>
				) ) }
				<Tooltip text={ __( 'Close', 'blubiq' ) } side="top">
					<button
						type="button"
						className="zz-add-slot__close"
						aria-label={ __( 'Close', 'blubiq' ) }
						tabIndex={ -1 }
						onClick={ () => setAddSlot( null ) }
					>
						<Icon name="x" size={ 14 } />
					</button>
				</Tooltip>
			</div>
		</div>
	);
}

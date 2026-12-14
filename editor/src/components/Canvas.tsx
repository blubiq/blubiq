import { useCallback, useEffect, useRef, useState } from 'react';
import { __, sprintf } from '../i18n';
import { prepareFrame, PREVIEW_CLASS } from '../canvas/frame';
import { useAddSpace } from '../canvas/addSpace';
import {
	findNodeById,
	findNodeElement,
	keepsNativeClick,
	nodeInfo,
} from '../canvas/nodes';
import {
	canEditStructure,
	canSaveAsBlock,
	copyNodeStyle,
	copySelected,
	deleteNode,
	duplicateNode,
	pasteClipboard,
	pasteNodeStyle,
	resetNodeStyle,
	selectParent,
	showInStructure,
} from '../document/actions';
import { isEmailMode } from '../email/mode';
import { hasPlaceholders } from '../email/PlaceholderMenu';
import { watchPlaceholders } from '../canvas/placeholders';
import { applyRender } from '../canvas/sync';
import {
	applyPatch,
	dropPreviews,
	placeNode,
	planChange,
} from '../canvas/patch';
import { useElementRect, useNodeRect } from '../canvas/useNodeRect';
import {
	areaLabel,
	type SitePart,
	sitePartAt,
	sitePartRectById,
} from '../templates/siteParts';
import { getEditorStore, useEditorStore } from '../store';
import type { DocNode } from '../api/types';
import { Overlay } from './Overlay';
import { pageContextAt, pageContextRect, partInPage } from './PartJump';
import { exitEditor } from './leaveEditor';
import { startItemsLightbox, startPreviewEffects } from './canvasEffects';
import { startCanvasToc } from './canvasToc';
import {
	insidePopup,
	openCanvasPopup,
	popupOfTarget,
} from '../canvas/canvasPopups';
import { AddSlot } from './AddSlot';
import { TextToolbar } from './TextToolbar';
import { TextImageTools } from '../ui/TextImageTools';
import { tokenTextColors } from '../ui/TextColorMenu';
import { useInlineEditing } from '../canvas/useInlineEditing';
import { editableTarget } from '../canvas/inline';
import { useNodeDrag } from '../canvas/useNodeDrag';
import { setPanelDropFrame } from '../canvas/panelDrag';
import { frameLayout, shownHeight } from '../canvas/layout';
import { useContentHeight } from '../canvas/useContentHeight';
import { can } from '../permissions';
import { locate } from '../document/tree';
import { popupOfLink } from '../document/popup';
import { styleAccess } from '../document/permissions';
import { valueFor } from '../document/responsive';
import { useBreakpoints } from '../document/useBreakpoints';
import { getPath, styleUpdate } from '../inspector/styleFields';
import { inRow, rowOf } from '../inspector/rowWidths';
import {
	canResizeWidth,
	dragResize,
	heightKey,
	measure,
	widthKey,
	type ResizeEdge,
	type ResizeSession,
} from '../canvas/resize';
import { FrameHandles } from '../canvas/FrameHandles';
import { GridOverlay } from '../grid/GridOverlay';
import { Icon } from '../ui/Icon';
import { SectionStatsPanel, useSectionStats } from '../stats/SectionStats';
import { NoteBadges } from '../notes/NoteBadges';
import { ProSlot } from '../proSlots';
import { getNotesStore } from '../notes/store';
import { matches, NODE_KEYS } from '../ui/shortcuts';
import { endProgress } from '../ui/progress';
import { editorConfig } from '../config';

 
const inControls = ( target: EventTarget | null ) =>
	!! ( target as HTMLElement | null )?.closest?.(
		'.zz-panel--left, .zz-topbar, .components-modal__frame, .components-popover'
	);

 
const isTyping = ( target: EventTarget | null ) => {
	const el = target as HTMLElement | null;
	return (
		!! el &&
		( el.isContentEditable ||
			[ 'INPUT', 'TEXTAREA', 'SELECT' ].includes( el.tagName ) )
	);
};







export function Canvas( { src }: { src: string } ) {
	const frameRef = useRef< HTMLIFrameElement >( null );
	const [ doc, setDoc ] = useState< Document | null >( null );
	
	const [ sitePart, setSitePart ] = useState< SitePart | null >( null );
	
	const [ overPage, setOverPage ] = useState( false );
	const inline = useInlineEditing( doc );
	
	useEffect( () => {
		setPanelDropFrame( doc ? frameRef.current : null );
		return () => {
			setPanelDropFrame( null );
		};
	}, [ doc ] );
	const inlineRef = useRef( inline );
	
	const clickedRef = useRef< string | null >( null );
	inlineRef.current = inline;
	
	const [ pendingImage, setPendingImage ] = useState< {
		img: HTMLImageElement;
		menu?: { x: number; y: number };
	} | null >( null );
	const tokensForImages = useEditorStore(
		( st ) => st.library.tokens?.tokens
	);
	const hoveredId = useEditorStore( ( s ) => s.hoveredId );
	const selectedId = useEditorStore( ( s ) => s.selectedId );
	const change = useEditorStore( ( s ) => s.change );
	const setHovered = useEditorStore( ( s ) => s.setHovered );
	const select = useEditorStore( ( s ) => s.select );
	const device = useEditorStore( ( s ) => s.device );
	const viewport = useEditorStore( ( s ) => s.viewport );
	const customBreakpoints = useBreakpoints().custom;
	
	const [ frameResizing, setFrameResizing ] = useState( false );

	
	const viewportRef = useRef< HTMLDivElement >( null );
	const [ available, setAvailable ] = useState( { width: 0, height: 0 } );
	useEffect( () => {
		const el = viewportRef.current;
		if ( ! el ) {
			return;
		}
		const observer = new ResizeObserver( ( [ entry ] ) =>
			setAvailable( {
				width: entry.contentRect.width,
				height: entry.contentRect.height,
			} )
		);
		observer.observe( el );
		return () => observer.disconnect();
	}, [] );
	const layout = frameLayout(
		device,
		available,
		viewport,
		customBreakpoints
	);
	
	const contentHeight = useContentHeight( doc );
	
	const wholeView = !! editorConfig()?.template || !! editorConfig()?.block;
	const pageHeight = shownHeight(
		layout,
		viewport,
		wholeView ? null : contentHeight
	);
	const rootId = useEditorStore( ( s ) => s.document?.root.id );
	const nodeDrag = useNodeDrag(
		doc,
		frameRef.current,
		layout.scale,
		inline.isEditing
	);

	const onLoad = useCallback(
		( event: React.SyntheticEvent< HTMLIFrameElement > ) => {
			setDoc( event.currentTarget.contentDocument );
			
			endProgress( 'canvas' );
		},
		[]
	);

	
	const onKey = useCallback(
		( event: KeyboardEvent ) => {
			
			if (
				( event.metaKey || event.ctrlKey ) &&
				! event.altKey &&
				event.key.toLowerCase() === 's'
			) {
				event.preventDefault();
				const { saveDraft, showNotice } = getEditorStore().getState();
				void saveDraft( true ).then(
					( ok ) => ok && showNotice( __( 'Draft saved', 'blubiq' ) )
				);
				return;
			}
			if ( isTyping( event.target ) ) {
				return;
			}
			const state = getEditorStore().getState();
			
			if ( state.previewMode ) {
				return;
			}
			const mod = event.metaKey || event.ctrlKey;
			const key = event.key.toLowerCase();
			if ( mod && ( key === 'z' || key === 'y' ) ) {
				event.preventDefault();
				if ( key === 'y' || event.shiftKey ) {
					void state.redo();
				} else {
					void state.undo();
				}
				return;
			}
			
			
			
			if ( inControls( event.target ) ) {
				return;
			}
			if ( event.key === 'Escape' ) {
				
				if ( ! event.defaultPrevented ) {
					select( null );
				}
				return;
			}
			
			if (
				! event.defaultPrevented &&
				( event.key === 'ContextMenu' ||
					( event.shiftKey && event.key === 'F10' ) )
			) {
				const id = state.selectedId;
				const el = id && doc ? findNodeById( doc, id ) : null;
				const frame = frameRef.current;
				if ( id && el && frame ) {
					event.preventDefault();
					const box = frame.getBoundingClientRect();
					const rect = el.getBoundingClientRect();
					const scale =
						box.width / ( frame.offsetWidth || box.width );
					state.openNodeMenu(
						id,
						box.left + rect.left * scale,
						box.top + rect.top * scale
					);
				}
				return;
			}
			if ( mod && key === 'v' ) {
				event.preventDefault();
				void pasteClipboard();
				return;
			}
			if ( mod && ( key === 'c' || key === 'x' ) ) {
				
				const selection =
					( doc?.getSelection()?.toString() ?? '' ) +
					( frameRef.current?.ownerDocument.defaultView
						?.getSelection()
						?.toString() ?? '' );
				if ( ! selection ) {
					event.preventDefault();
					copySelected( key === 'x' );
				}
				return;
			}
			const { selectedId: id } = state;
			if ( ! id ) {
				return;
			}
			if ( event.key === 'Delete' || event.key === 'Backspace' ) {
				event.preventDefault();
				deleteNode( id );
			} else if ( mod && key === 'd' ) {
				event.preventDefault();
				void duplicateNode( id );
			} else {
				
				const action = (
					[
						[ NODE_KEYS.copyStyle, () => copyNodeStyle( id ) ],
						[ NODE_KEYS.pasteStyle, () => pasteNodeStyle( id ) ],
						[ NODE_KEYS.resetStyle, () => resetNodeStyle( id ) ],
						[ NODE_KEYS.structure, () => showInStructure( id ) ],
						[
							NODE_KEYS.notes,
							() => getNotesStore().getState().open( id ),
						],
						[ NODE_KEYS.parent, () => selectParent( id ) ],
						[
							NODE_KEYS.saveBlock,
							() =>
								canSaveAsBlock( id ) &&
								state.setSaveBlockFor( id ),
						],
					] as const
				 ).find( ( [ combo ] ) => matches( event, combo ) );
				if ( action ) {
					event.preventDefault();
					action[ 1 ]();
				}
			}
		},
		[ select, doc ]
	);

	useEffect( () => {
		if ( ! doc ) {
			return;
		}
		const cleanupFrame = prepareFrame( doc );
		
		const previewing = () => getEditorStore().getState().previewMode;
		const onOver = ( event: Event ) =>
			setHovered(
				previewing()
					? null
					: ( findNodeElement( event.target )?.dataset.zzId ?? null )
			);
		
		
		const pageAt = ( event: MouseEvent ) => {
			const config = editorConfig();
			return (
				!! config &&
				!! partInPage( config ) &&
				! insidePopup( event.target ) &&
				pageContextAt( doc, event.clientX, event.clientY )
			);
		};
		const showPage = ( on: boolean ) => {
			setOverPage( on );
			
			for ( const el of [
				doc.body,
				doc.querySelector< HTMLElement >( '[data-zz-context]' ),
			] ) {
				if ( el ) {
					el.style.cursor = on ? 'pointer' : '';
				}
			}
		};
		const onLeave = () => {
			setHovered( null );
			setSitePart( null );
			showPage( false );
		};
		
		
		
		const partAt = ( event: MouseEvent ) =>
			editorConfig()?.siteParts && ! insidePopup( event.target )
				? sitePartAt( doc, event.clientX, event.clientY )
				: null;
		const onMove = ( event: MouseEvent ) => {
			const part = previewing() ? null : partAt( event );
			
			const page = ! previewing() && ! part && pageAt( event );
			if ( part || page ) {
				setHovered( null );
			}
			showPage( page );
			setSitePart( ( current ) =>
				current?.id === part?.id
					? current
					: part && {
							id: part.id,
							area: part.area,
							title: part.title,
						}
			);
		};
		const openPartMenu = ( event: MouseEvent ) => {
			const part = partAt( event );
			const frame = frameRef.current;
			if ( ! part || ! frame ) {
				return false;
			}
			event.preventDefault();
			const rect = frame.getBoundingClientRect();
			const scale = rect.width / ( frame.offsetWidth || rect.width );
			getEditorStore()
				.getState()
				.openSitePartMenu( {
					id: part.id,
					area: part.area,
					title: part.title,
					x: rect.left + event.clientX * scale,
					y: rect.top + event.clientY * scale,
				} );
			return true;
		};
		const onClick = ( event: Event ) => {
			const target = event.target as Element | null;
			
			if ( insidePopup( target ) ) {
				return;
			}
			
			
			const popup = popupOfTarget( target );
			const mouse = event as MouseEvent;
			if (
				popup &&
				( previewing() || mouse.ctrlKey || mouse.metaKey ) &&
				openCanvasPopup( doc, popup )
			) {
				event.preventDefault();
				return;
			}
			
			if ( previewing() ) {
				return;
			}
			
			if ( inlineRef.current.isEditing( target ) ) {
				return;
			}
			if ( openPartMenu( event as MouseEvent ) ) {
				return;
			}
			
			
			if ( pageAt( mouse ) ) {
				event.preventDefault();
				void exitEditor();
				return;
			}
			const el = findNodeElement( target );
			
			
			
			if ( el && ! keepsNativeClick( target ) ) {
				event.preventDefault();
			}
			const id = el?.dataset.zzId ?? null;
			const { selectedId: current, inspecting } =
				getEditorStore().getState();
			
			if (
				el &&
				target?.tagName === 'IMG' &&
				editableTarget( el )?.kind === 'block'
			) {
				if ( id !== current ) {
					select( id );
				}
				if ( inlineRef.current.start( el ) ) {
					setPendingImage( { img: target as HTMLImageElement } );
				}
				return;
			}
			
			
			
			if ( el && id === current && editableTarget( el ) && inspecting ) {
				const { clientX: x, clientY: y, detail } = event as MouseEvent;
				inlineRef.current.start( el, { x, y, word: detail >= 2 } );
				return;
			}
			clickedRef.current = id;
			select( id );
		};
		const onDoubleClick = ( event: MouseEvent ) => {
			const el =
				previewing() || insidePopup( event.target )
					? null
					: findNodeElement( event.target );
			if (
				el &&
				editableTarget( el ) &&
				! inlineRef.current.isEditing( el )
			) {
				select( el.dataset.zzId ?? null );
				inlineRef.current.start( el, {
					x: event.clientX,
					y: event.clientY,
					word: true,
				} );
			}
		};

		
		const onContextMenu = ( event: MouseEvent ) => {
			const target = event.target as Element | null;
			if (
				previewing() ||
				insidePopup( target ) ||
				inlineRef.current.isEditing( target )
			) {
				return;
			}
			if ( openPartMenu( event ) ) {
				return;
			}
			const el = findNodeElement( target );
			const frame = frameRef.current;
			if ( ! el?.dataset.zzId || ! frame ) {
				return;
			}
			event.preventDefault();
			
			if (
				target?.tagName === 'IMG' &&
				editableTarget( el )?.kind === 'block' &&
				inlineRef.current.start( el )
			) {
				const box = frame.getBoundingClientRect();
				const ratio = box.width / ( frame.offsetWidth || box.width );
				select( el.dataset.zzId );
				setPendingImage( {
					img: target as HTMLImageElement,
					menu: {
						x: box.left + event.clientX * ratio,
						y: box.top + event.clientY * ratio,
					},
				} );
				return;
			}
			const rect = frame.getBoundingClientRect();
			const scale = rect.width / ( frame.offsetWidth || rect.width );
			getEditorStore()
				.getState()
				.openNodeMenu(
					el.dataset.zzId,
					rect.left + event.clientX * scale,
					rect.top + event.clientY * scale
				);
		};
		doc.addEventListener( 'contextmenu', onContextMenu );
		doc.addEventListener( 'mouseover', onOver );
		doc.addEventListener( 'mousemove', onMove );
		doc.documentElement.addEventListener( 'mouseleave', onLeave );
		doc.addEventListener( 'click', onClick );
		doc.addEventListener( 'dblclick', onDoubleClick );
		doc.addEventListener( 'keydown', onKey );
		window.addEventListener( 'keydown', onKey );

		
		const current = getEditorStore().getState().selectedId;
		if ( current && ! findNodeById( doc, current ) ) {
			select( null );
		}

		return () => {
			cleanupFrame();
			showPage( false );
			doc.removeEventListener( 'contextmenu', onContextMenu );
			doc.removeEventListener( 'mouseover', onOver );
			doc.removeEventListener( 'mousemove', onMove );
			doc.documentElement.removeEventListener( 'mouseleave', onLeave );
			doc.removeEventListener( 'click', onClick );
			doc.removeEventListener( 'dblclick', onDoubleClick );
			doc.removeEventListener( 'keydown', onKey );
			window.removeEventListener( 'keydown', onKey );
		};
	}, [ doc, setHovered, select, onKey ] );

	
	const liveTokensCss = useEditorStore( ( s ) => s.liveTokensCss );
	useEffect( () => {
		if ( ! doc ) {
			return;
		}
		let style = doc.getElementById( 'zz-editor-live-tokens' );
		if ( ! liveTokensCss ) {
			style?.remove();
			return;
		}
		if ( ! style ) {
			style = doc.createElement( 'style' );
			style.id = 'zz-editor-live-tokens';
		}
		style.textContent = liveTokensCss;
		
		
		doc.head.insertBefore(
			style,
			doc.head.querySelector( 'style[data-zz-css]' )
		);
	}, [ doc, liveTokensCss ] );

	
	const savedTokensCss = useEditorStore( ( s ) => s.savedTokensCss );
	useEffect( () => {
		if ( ! doc ) {
			return;
		}
		let style = doc.getElementById( 'zz-editor-saved-tokens' );
		if ( ! savedTokensCss ) {
			style?.remove();
			return;
		}
		if ( ! style ) {
			style = doc.createElement( 'style' );
			style.id = 'zz-editor-saved-tokens';
		}
		style.textContent = savedTokensCss;
		const live = doc.getElementById( 'zz-editor-live-tokens' );
		doc.head.insertBefore(
			style,
			live ?? doc.head.querySelector( 'style[data-zz-css]' )
		);
	}, [ doc, savedTokensCss ] );

	
	
	const waitingRef = useRef( new Set< string >() );

	
	
	useEffect( () => {
		const frame = frameRef.current;
		if ( ! change.seq || ! frame ) {
			return;
		}
		const waiting = waitingRef.current;
		if ( change.reload || ! doc ) {
			waiting.clear();
			frame.contentWindow?.location.reload();
			return;
		}
		const after = getEditorStore().getState().document;
		let ids = change.ids;
		
		
		const patched =
			!! ( change.before && after && ids.length ) && ! isEmailMode();
		if ( patched && change.before && after ) {
			ids = applyPatch(
				doc,
				planChange( change.before, after, ids ),
				change.before,
				after
			);
		}
		ids.forEach( ( id ) => waiting.add( id ) );
		
		waiting.forEach( ( id ) => {
			if ( ! locate( after, id ) ) {
				waiting.delete( id );
			}
		} );
		if ( ! waiting.size ) {
			if ( patched ) {
				dropPreviews( doc );
			}
			return;
		}
		const batch = [ ...waiting ];
		let cancelled = false;
		getEditorStore()
			.getState()
			.render( batch )
			.then( ( result ) => {
				if ( cancelled ) {
					return;
				}
				batch.forEach( ( id ) => waiting.delete( id ) );
				const current = getEditorStore().getState().document;
				const missing = applyRender(
					doc,
					result,
					current
						? ( id, el ) => placeNode( doc, current, id, el )
						: undefined
				);
				dropPreviews( doc );
				if ( missing.length ) {
					frame.contentWindow?.location.reload();
				}
			} )
			.catch( () => {
				waiting.clear();
				frame.contentWindow?.location.reload();
			} );
		return () => {
			cancelled = true;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps -- Solo al cambio di seq.
	}, [ change.seq ] );

	
	
	
	useEffect( () => {
		const el = doc && selectedId ? findNodeById( doc, selectedId ) : null;
		const view = doc?.defaultView;
		
		
		
		const clicked = clickedRef.current === selectedId;
		clickedRef.current = null;
		if ( ! el || ! view || clicked ) {
			return;
		}
		const rect = el.getBoundingClientRect();
		if ( rect.bottom < 40 || rect.top > view.innerHeight - 40 ) {
			el.scrollIntoView( { behavior: 'smooth', block: 'start' } );
		}
		
		
		
	}, [ doc, selectedId ] );

	const hoverRect = useNodeRect(
		doc,
		hoveredId !== selectedId && ! nodeDrag.draggingId ? hoveredId : null
	);
	const selectedRect = useNodeRect( doc, selectedId );
	
	
	const outerSectionId = useEditorStore( ( s ) => {
		const sections = s.document?.root.children ?? [];
		if (
			! s.selectedId ||
			sections.some( ( n ) => n.id === s.selectedId )
		) {
			return null;
		}
		const id = s.selectedId;
		const contains = ( node: DocNode ): boolean =>
			node.id === id || ( node.children ?? [] ).some( contains );
		return sections.find( contains )?.id ?? null;
	} );
	const outerSectionRect = useNodeRect(
		doc,
		nodeDrag.draggingId ? null : outerSectionId
	);
	const sitePartRect = useElementRect(
		doc,
		sitePart ? String( sitePart.id ) : null,
		sitePartRectById
	);
	const pageRect = useElementRect(
		doc,
		overPage ? 'page' : null,
		pageContextRect
	);
	
	const canAddSections = useEditorStore( ( s ) =>
		can( 'sections', s.level )
	);
	const setAddOpen = useEditorStore( ( s ) => s.setAddOpen );
	
	
	
	const sectionIndex = ( id: string ) =>
		getEditorStore()
			.getState()
			.document?.root.children?.findIndex( ( n ) => n.id === id ) ?? -1;
	const isSection = ( id: string ) =>
		canAddSections && sectionIndex( id ) >= 0;
	const openAddFor = ( id: string ) => {
		if ( isSection( id ) ) {
			getEditorStore().getState().setAddSlot( sectionIndex( id ) );
			return;
		}
		getEditorStore().getState().openLeftTab( 'widgets' );
	};
	
	const addSpace = useAddSpace(
		doc,
		canAddSections ? ( rootId ?? null ) : null,
		change.seq
	);
	const addButtonHeight = 40 / layout.scale;
	
	const sectionStats = useSectionStats();

	
	const [ resizing, setResizing ] = useState< ResizeSession | null >( null );
	const breakpoints = useBreakpoints();
	const level = useEditorStore( ( s ) => s.level );
	const selectedNode = useEditorStore( ( s ) =>
		s.selectedId ? locate( s.document, s.selectedId )?.node : undefined
	);
	
	const selectedPopup =
		selectedNode?.props?.link && typeof selectedNode.props.link === 'object'
			? popupOfLink( selectedNode.props.link as { anchor?: string } )
			: null;
	const resizeEdges = ( (): ResizeEdge[] => {
		if (
			! doc ||
			! selectedNode ||
			selectedNode.id === rootId ||
			nodeDrag.draggingId ||
			! can( 'elements', level )
		) {
			return [];
		}
		
		const el = findNodeById( doc, selectedNode.id );
		const edges: ResizeEdge[] = [];
		if (
			el &&
			canResizeWidth( el ) &&
			styleAccess(
				level,
				selectedNode,
				widthKey( selectedNode.type ),
				'design'
			) === 'edit'
		) {
			edges.push( 'left', 'right' );
		}
		if (
			styleAccess(
				level,
				selectedNode,
				heightKey( selectedNode.type ),
				'design'
			) === 'edit'
		) {
			edges.push( 'bottom' );
		}
		return edges;
	} )();
	const startResize = (
		edge: ResizeEdge,
		event: React.PointerEvent< HTMLElement >
	) => {
		const node = selectedNode;
		const el = doc && node ? findNodeById( doc, node.id ) : null;
		if ( ! node || ! el ) {
			return;
		}
		const type = node.type;
		const key = edge === 'bottom' ? heightKey( type ) : widthKey( type );
		const { device: current, document: tree } = getEditorStore().getState();
		if ( ! tree ) {
			return;
		}
		
		const located = locate( tree, node.id );
		
		const emailRoot =
			isEmailMode() &&
			type === 'section' &&
			key === 'maxWidth' &&
			located?.parent?.id === tree.root.id;
		const paper = emailRoot
			? Math.max(
					600,
					...( located?.parent?.children ?? [] )
						.filter(
							( child ) =>
								child.id !== node.id && child.type === 'section'
						)
						.map(
							( child ) =>
								parseFloat(
									String(
										valueFor(
											getPath( child.style, 'maxWidth' ),
											'desktop',
											breakpoints
										).value ?? ''
									)
								) || 0
						)
				)
			: undefined;
		const row =
			key === 'width' &&
			type === 'container' &&
			located?.parent &&
			inRow( el as HTMLElement )
				? rowOf( located.parent, located.index, current, breakpoints )
				: undefined;
		dragResize(
			event.nativeEvent,
			el as HTMLElement,
			{
				...measure( el as HTMLElement, type, edge ),
				current: valueFor(
					getPath( node.style, key ),
					current,
					breakpoints
				).value,
				row,
				paper,
			},
			layout.scale,
			setResizing,
			( result ) => {
				const update = styleUpdate(
					node.style,
					result.key,
					true,
					current,
					result.value
				);
				const siblings = ( result.siblings ?? [] ).flatMap(
					( sibling ) => {
						const child = located?.parent?.children?.find(
							( each ) => each.id === sibling.id
						);
						return child
							? [
									{
										op: 'update' as const,
										nodeId: child.id,
										...styleUpdate(
											child.style,
											'width',
											true,
											current,
											sibling.value
										),
									},
								]
							: [];
					}
				);
				return getEditorStore()
					.getState()
					.apply(
						[
							{ op: 'update', nodeId: node.id, ...update },
							...siblings,
							
							...( emailRoot &&
							( tree.root.style?.maxWidth ||
								tree.root.style?.width )
								? [
										{
											op: 'update' as const,
											nodeId: tree.root.id,
											unset: [
												'style.maxWidth',
												'style.width',
											],
										},
									]
								: [] ),
						],
						__( 'Size changed on the page', 'blubiq' )
					)
					.catch( () => {} );
			}
		);
	};
	
	
	const resetResize = ( edge: ResizeEdge ) => {
		const node = selectedNode;
		if ( ! node || edge !== 'bottom' ) {
			return;
		}
		const { device: current } = getEditorStore().getState();
		const update = styleUpdate(
			node.style,
			heightKey( node.type ),
			true,
			current,
			undefined
		);
		if ( ! update.set && ! update.unset ) {
			return;
		}
		void getEditorStore()
			.getState()
			.apply(
				[ { op: 'update', nodeId: node.id, ...update } ],
				__( 'Height removed on the page', 'blubiq' )
			)
			.catch( () => {} );
	};
	const labelOf = ( id: string | null ) => {
		const el = doc && id ? findNodeById( doc, id ) : null;
		return el ? nodeInfo( el ).label : '';
	};
	
	
	const outsideOf = ( id: string | null ) => {
		const type = doc && id ? findNodeById( doc, id )?.dataset.zzType : '';
		return !! type && type !== 'section' && type !== 'page';
	};
	
	
	const zzDocument = useEditorStore( ( s ) => s.document );
	const animatedBehind = useEditorStore( ( s ) => {
		const effectOf = ( style: unknown ) =>
			!! (
				(
					( style as Record< string, unknown > | undefined )
						?.background as Record< string, unknown > | undefined
				 )?.effect as Record< string, unknown > | undefined
			 )?.type;
		const theme = s.library.tokens?.tokens as
			{ theme?: { background?: { style?: unknown } } } | undefined;
		return (
			effectOf( s.document?.root.style ) ||
			effectOf( theme?.theme?.background?.style )
		);
	} );
	const warningOf = ( id: string | null ) => {
		const node = animatedBehind ? locate( zzDocument, id )?.node : null;
		return node?.type === 'section' && node.props?.scheme
			? __( 'Color scheme different from Base', 'blubiq' )
			: undefined;
	};
	
	const preview = useEditorStore( ( s ) => s.previewMode );
	
	const popupToTry = useEditorStore( ( s ) => s.popupPreview );
	useEffect( () => {
		if ( ! popupToTry ) {
			return;
		}
		if ( doc ) {
			openCanvasPopup( doc, popupToTry );
		}
		getEditorStore().getState().previewPopup( null );
	}, [ doc, popupToTry ] );
	
	useEffect( () => {
		doc?.documentElement.classList.toggle( PREVIEW_CLASS, preview );
	}, [ doc, preview ] );
	
	useEffect(
		() => ( doc && preview ? startPreviewEffects( doc ) : undefined ),
		[ doc, preview ]
	);
	
	useEffect(
		() =>
			doc
				? watchPlaceholders( doc, preview, hasPlaceholders() )
				: undefined,
		[ doc, preview ]
	);
	
	useEffect(
		() => ( doc && ! preview ? startItemsLightbox( doc ) : undefined ),
		[ doc, preview ]
	);
	
	const [ lightboxOpen, setLightboxOpen ] = useState( false );
	useEffect( () => {
		const html = doc?.documentElement;
		if ( ! html || typeof MutationObserver === 'undefined' ) {
			return undefined;
		}
		const update = () =>
			setLightboxOpen( html.classList.contains( 'zz-lb-open' ) );
		update();
		const observer = new MutationObserver( update );
		observer.observe( html, {
			attributes: true,
			attributeFilter: [ 'class' ],
		} );
		return () => observer.disconnect();
	}, [ doc ] );
	
	useEffect( () => ( doc ? startCanvasToc( doc ) : undefined ), [ doc ] );

	return (
		<main
			className={ `zz-canvas zz-canvas--${ device }${
				frameResizing ? ' is-frame-resizing' : ''
			}${ nodeDrag.draggingId ? ' is-dragging' : '' }${
				preview ? ' is-preview' : ''
			}${ lightboxOpen ? ' is-lightbox' : '' }` }
		>
			<div className="zz-canvas__viewport" ref={ viewportRef }>
				<div className="zz-canvas__sizer">
					<div
						className="zz-canvas__frame-box"
						style={ {
							width: layout.width * layout.scale,
							height: pageHeight * layout.scale,
						} }
					>
						<div
							className="zz-canvas__stage"
							style={ {
								width: layout.width,
								height: layout.height,
								transform: `scale(${ layout.scale })`,
							} }
						>
							<iframe
								ref={ frameRef }
								className="zz-canvas__frame"
								src={ src }
								title={ __( 'Page preview', 'blubiq' ) }
								onLoad={ onLoad }
							/>
							{   }
							<div
								className="zz-canvas__overlays"
								aria-hidden="true"
							>
								{   }
								<ProSlot
									name="stats.heatmap"
									state={ sectionStats }
									doc={ doc }
									version={ change.seq }
									scale={ layout.scale }
									fallback={ null }
								/>
							</div>
							<div
								className="zz-canvas__overlays"
								aria-hidden="true"
								hidden={ preview }
							>
								{ outerSectionRect && (
									<div
										className="zz-overlay zz-overlay--parent"
										style={ {
											top: outerSectionRect.top,
											left: outerSectionRect.left,
											width: outerSectionRect.width,
											height: outerSectionRect.height,
										} }
									/>
								) }
								<Overlay
									rect={ hoverRect }
									label={ labelOf( hoveredId ) }
									warning={ warningOf( hoveredId ) }
									outside={ outsideOf( hoveredId ) }
									variant="hover"
									scale={ layout.scale }
								/>
								{ overPage && (
									<Overlay
										rect={ pageRect }
										label={
											editorConfig()?.returnTo
												? sprintf(
														/* translators: %s: Page title. */
														__(
															'Page “%s” · click to go back and edit it',
															'blubiq'
														),
														editorConfig()
															?.returnTo ?? ''
													)
												: __(
														'Page · click to go back and edit it',
														'blubiq'
													)
										}
										variant="page"
										scale={ layout.scale }
									/>
								) }
								{ sitePart && (
									<Overlay
										rect={ sitePartRect }
										label={ sprintf(
											/* translators: 1: Site header or Site footer, 2: Template name. */
											__(
												'%1$s: %2$s · click to edit',
												'blubiq'
											),
											areaLabel( sitePart.area ),
											sitePart.title
										) }
										variant="site"
										scale={ layout.scale }
									/>
								) }
								{ inline.editing && (
									<TextToolbar
										rect={ selectedRect }
										kind={ inline.editing.kind }
										apply={ inline.apply }
										format={ inline.format }
										onLink={ () => void inline.link() }
										onColor={ inline.color }
										onHighlight={ inline.highlight }
										onBlock={ inline.block }
										onImage={ () => void inline.image() }
										onHold={ inline.hold }
										onInsert={
											hasPlaceholders()
												? inline.insert
												: undefined
										}
										doc={ doc }
										root={ inline.editing.element }
										scale={ layout.scale }
									/>
								) }
								{   }
								{ inline.editing?.kind === 'block' && (
									<TextImageTools
										root={ inline.editing.element }
										frame={ frameRef.current }
										onChange={ inline.changed }
										colors={ tokenTextColors(
											tokensForImages
										) }
										email={ isEmailMode() }
										initial={ pendingImage }
										onPicked={ ( img ) => {
											inline.hold( !! img );
											if ( ! img ) {
												setPendingImage( null );
											}
										} }
									/>
								) }
								<Overlay
									rect={ selectedRect }
									label={ labelOf( selectedId ) }
									warning={ warningOf( selectedId ) }
									outside={ outsideOf( selectedId ) }
									variant="selected"
									scale={ layout.scale }
									glideKey={ selectedId }
									actions={
										selectedId &&
										selectedId !== rootId &&
										! inline.editing &&
										! nodeDrag.draggingId
											? {
													...( selectedPopup
														? {
																onTryPopup:
																	() =>
																		getEditorStore()
																			.getState()
																			.previewPopup(
																				selectedPopup
																			),
															}
														: {} ),
													...( canEditStructure(
														selectedId
													)
														? {
																onDuplicate:
																	() =>
																		void duplicateNode(
																			selectedId
																		),
																onAdd: () =>
																	openAddFor(
																		selectedId
																	),
																addLabel:
																	isSection(
																		selectedId
																	)
																		? __(
																				'Add above: structure, template or AI',
																				'blubiq'
																			)
																		: undefined,
																onDelete: () =>
																	deleteNode(
																		selectedId
																	),
															}
														: {} ),
													onMenu: ( x, y ) =>
														getEditorStore()
															.getState()
															.openNodeMenu(
																selectedId,
																x,
																y,
																'toolbar'
															),
												}
											: undefined
									}
									resize={
										resizeEdges.length && ! inline.editing
											? {
													edges: resizeEdges,
													height: selectedNode
														? heightKey(
																selectedNode.type
															)
														: 'minHeight',
													session: resizing,
													onStart: startResize,
													onReset: resetResize,
												}
											: undefined
									}
									onHandlePointerDown={
										selectedId &&
										selectedId !== rootId &&
										! inline.editing &&
										canEditStructure( selectedId )
											? ( event ) =>
													nodeDrag.startFromHandle(
														event,
														selectedId
													)
											: undefined
									}
								/>
								{   }
								{ ! inline.editing && ! nodeDrag.draggingId && (
									<GridOverlay
										doc={ doc }
										scale={ layout.scale }
									/>
								) }
								{ canAddSections && (
									<AddSlot
										doc={ doc }
										version={ change.seq }
										scale={ layout.scale }
									/>
								) }
								{ addSpace && ! nodeDrag.draggingId && (
									<button
										type="button"
										className="zz-add-section"
										
										tabIndex={ -1 }
										style={ {
											top:
												addSpace.top +
												Math.max(
													4,
													( addSpace.height -
														addButtonHeight ) /
														2
												),
											left:
												addSpace.left +
												addSpace.width / 2,
											scale: String( 1 / layout.scale ),
										} }
										
										onClick={ () => setAddOpen( true ) }
									>
										<Icon name="plus" size={ 16 } />
										{ __( 'Add', 'blubiq' ) }
									</button>
								) }
							</div>
							{   }
							<ProSlot< { doc: Document | null; scale: number } >
								name="seo.badges"
								doc={ doc }
								scale={ layout.scale }
								fallback={ null }
							/>
							{   }
							<NoteBadges doc={ doc } scale={ layout.scale } />
						</div>
					</div>
					<FrameHandles
						width={ layout.width }
						height={ pageHeight }
						scale={ layout.scale }
						onDragging={ setFrameResizing }
					/>
				</div>
			</div>
			<SectionStatsPanel state={ sectionStats } doc={ doc } />
			<ProSlot
				name="stats.sectionBadges"
				state={ sectionStats }
				doc={ doc }
				fallback={ null }
			/>
		</main>
	);
}

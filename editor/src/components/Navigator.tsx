import { useEffect, useMemo, useRef, useState } from 'react';
import { __, sprintf } from '../i18n';
import type { DocNode, Operation } from '../api/types';
import { typeLabel } from '../canvas/nodes';
import { type DropPosition, ancestors, moveOperation } from '../document/move';
import { deviceName, valueFor } from '../document/responsive';
import { useBreakpoints } from '../document/useBreakpoints';
import { Collapse } from '../ui/Collapse';
import { can } from '../permissions';
import { canChangeStructure, styleAccess } from '../document/permissions';
import { useEditorStore } from '../store';
import { Icon } from '../ui/Icon';
import { Tooltip } from '../ui/Tooltip';
import { nodeKind } from '../library/nodeKinds';
import {
	conditionChoices,
	conditionNames as namesOf,
	conditionsSummary,
	nodeHasConditions,
} from '../document/elementConditions';
import './element-conditions.css';
import { hostTitle } from '../host/hostWidgets';

const NODE_MIME = 'application/x-zz-node';

 
function NodeIcon( { node, isRoot }: { node: DocNode; isRoot: boolean } ) {
	const components = useEditorStore( ( s ) => s.library.components );
	const { tint, icon } = nodeKind( node, components, isRoot );
	return (
		<span
			className="zz-nav__icon"
			style={ { '--zz-tint': tint } as React.CSSProperties }
			aria-hidden="true"
		>
			<Icon name={ icon } size={ 14 } />
		</span>
	);
}

interface Drop {
	id: string;
	position: DropPosition;
}





export function Navigator() {
	const document = useEditorStore( ( s ) => s.document );
	const selectedId = useEditorStore( ( s ) => s.selectedId );
	const hoveredId = useEditorStore( ( s ) => s.hoveredId );
	const device = useEditorStore( ( s ) => s.device );
	const bp = useBreakpoints();
	const components = useEditorStore( ( s ) => s.library.components );
	const select = useEditorStore( ( s ) => s.select );
	const openNodeMenu = useEditorStore( ( s ) => s.openNodeMenu );
	const setHovered = useEditorStore( ( s ) => s.setHovered );
	const apply = useEditorStore( ( s ) => s.apply );
	const level = useEditorStore( ( s ) => s.level );
	
	const conditionNames = useMemo( () => namesOf( conditionChoices() ), [] );

	const [ collapsed, setCollapsed ] = useState< Set< string > >( new Set() );
	const [ renaming, setRenaming ] = useState< string | null >( null );
	const [ drop, setDrop ] = useState< Drop | null >( null );
	const dragId = useRef< string | null >( null );
	const listRef = useRef< HTMLUListElement >( null );
	
	const [ intro, setIntro ] = useState( true );
	useEffect( () => {
		const timer = setTimeout( () => setIntro( false ), 900 );
		return () => clearTimeout( timer );
	}, [] );

	
	const path = useMemo(
		() => ancestors( document, selectedId ),
		[ document, selectedId ]
	);
	useEffect( () => {
		if ( path.some( ( id ) => collapsed.has( id ) ) ) {
			setCollapsed(
				( prev ) =>
					new Set(
						[ ...prev ].filter( ( id ) => ! path.includes( id ) )
					)
			);
		}
		listRef.current
			?.querySelector( '.is-selected' )
			?.scrollIntoView( { block: 'nearest' } );
		// eslint-disable-next-line react-hooks/exhaustive-deps -- Solo al cambio di selezione.
	}, [ selectedId ] );

	if ( ! document ) {
		return null;
	}

	const run = ( operations: Operation[], label: string ) =>
		void apply( operations, label ).catch( () => {} );

	const titleOf = ( node: DocNode ) => {
		if ( node.label ) {
			return node.label;
		}
		if ( node.type === 'component' ) {
			return (
				hostTitle( node ) ??
				components.find(
					( c ) => `${ c.name }@${ c.version }` === node.component
				)?.title ??
				node.component ??
				''
			);
		}
		const text = node.props?.text ?? '';
		return typeof text === 'string' && text && node.type !== 'section'
			? `${ typeLabel( node.type ) }: ${ text.replace( /<[^>]+>/g, '' ).slice( 0, 28 ) }`
			: typeLabel( node.type );
	};

	const isVisible = ( node: DocNode ) => {
		const visibility = node.style?.visibility as
			Record< string, boolean > | undefined;
		return valueFor( visibility ?? {}, device, bp ).value !== false;
	};
	const toggleVisible = ( node: DocNode ) =>
		run(
			[
				{
					op: 'update',
					nodeId: node.id,
					...( isVisible( node )
						? { set: { [ `style.visibility.${ device }` ]: false } }
						: { unset: [ `style.visibility.${ device }` ] } ),
				},
			],
			__( 'Visibility changed', 'blubiq' )
		);
	
	const canRename = can( 'sections', level );
	const canLock = can( 'locks', level );
	const isLocked = ( node: DocNode ) => !! node.locks?.props;
	const toggleLock = ( node: DocNode ) =>
		run(
			[
				isLocked( node )
					? {
							op: 'update',
							nodeId: node.id,
							unset: [ 'locks.props', 'locks.style' ],
						}
					: {
							op: 'update',
							nodeId: node.id,
							set: {
								'locks.props': 'design',
								'locks.style': 'design',
							},
						},
			],
			__( 'Lock changed', 'blubiq' )
		);
	const rename = ( node: DocNode, value: string ) => {
		setRenaming( null );
		const label = value.trim();
		if ( label === ( node.label ?? '' ) ) {
			return;
		}
		run(
			[
				label
					? { op: 'update', nodeId: node.id, set: { label } }
					: { op: 'update', nodeId: node.id, unset: [ 'label' ] },
			],
			__( 'Element renamed', 'blubiq' )
		);
	};

	const positionFor = (
		event: React.DragEvent,
		node: DocNode
	): DropPosition => {
		const rect = event.currentTarget.getBoundingClientRect();
		const y = ( event.clientY - rect.top ) / rect.height;
		const container = [ 'section', 'container' ].includes( node.type );
		if ( container && y > 0.25 && y < 0.75 ) {
			return 'inside';
		}
		return y < 0.5 ? 'before' : 'after';
	};

	let order = 0;
	const renderNode = ( node: DocNode, depth: number ): React.ReactNode => {
		const children = node.children ?? [];
		const open = ! collapsed.has( node.id );
		const isRoot = depth === 0;
		const index = order++;
		const valid = ( position: DropPosition ) =>
			!! dragId.current &&
			!! moveOperation( document, dragId.current, node.id, position );

		const row = (
			<div
				className={ [
					'zz-nav__row',
					selectedId === node.id ? 'is-selected' : '',
					hoveredId === node.id ? 'is-hovered' : '',
					isVisible( node ) ? '' : 'is-hidden',
					drop?.id === node.id ? `is-drop-${ drop.position }` : '',
				].join( ' ' ) }
				style={
					{
						paddingLeft: 8 + depth * 14,
						'--zz-i': index,
					} as React.CSSProperties
				}
				draggable={
					! isRoot &&
					renaming !== node.id &&
					canChangeStructure( level, document, node.id )
				}
				onDragStart={ ( event ) => {
					dragId.current = node.id;
					event.dataTransfer.setData( NODE_MIME, node.id );
					event.dataTransfer.effectAllowed = 'move';
				} }
				onDragOver={ ( event ) => {
					const position = positionFor( event, node );
					if ( ! valid( position ) ) {
						setDrop( null );
						return;
					}
					event.preventDefault();
					setDrop( { id: node.id, position } );
				} }
				onDrop={ ( event ) => {
					event.preventDefault();
					const operation =
						dragId.current &&
						moveOperation(
							document,
							dragId.current,
							node.id,
							positionFor( event, node )
						);
					setDrop( null );
					dragId.current = null;
					if ( operation ) {
						run( [ operation ], __( 'Element moved', 'blubiq' ) );
					}
				} }
				onDragEnd={ () => {
					dragId.current = null;
					setDrop( null );
				} }
				onMouseEnter={ () => setHovered( node.id ) }
				onMouseLeave={ () => setHovered( null ) }
				onContextMenu={ ( event ) => {
					event.preventDefault();
					openNodeMenu( node.id, event.clientX, event.clientY );
				} }
			>
				{ children.length ? (
					<button
						type="button"
						className="zz-nav__caret"
						aria-expanded={ open }
						aria-label={
							open
								? __( 'Close', 'blubiq' )
								: __( 'Open', 'blubiq' )
						}
						onClick={ () =>
							setCollapsed( ( prev ) => {
								const next = new Set( prev );
								if ( open ) {
									next.add( node.id );
								} else {
									next.delete( node.id );
								}
								return next;
							} )
						}
					>
						<Icon
							name="chevron-right"
							size={ 15 }
							className="zz-chevron"
						/>
					</button>
				) : (
					<span className="zz-nav__caret" />
				) }
				<NodeIcon node={ node } isRoot={ isRoot } />
				{ renaming === node.id ? (
					<input
						className="zz-nav__rename"
						// eslint-disable-next-line jsx-a11y/no-autofocus -- Il campo compare su richiesta dell'utente.
						autoFocus
						defaultValue={ node.label ?? '' }
						placeholder={ titleOf( { ...node, label: undefined } ) }
						onBlur={ ( event ) =>
							rename( node, event.currentTarget.value )
						}
						onKeyDown={ ( event ) => {
							if ( event.key === 'Enter' ) {
								event.currentTarget.blur();
							} else if ( event.key === 'Escape' ) {
								setRenaming( null );
							}
						} }
					/>
				) : (
					<button
						type="button"
						className="zz-nav__label"
						onClick={ () => select( node.id ) }
						onKeyDown={ ( event ) => {
							
							if (
								event.key === 'ContextMenu' ||
								( event.shiftKey && event.key === 'F10' )
							) {
								event.preventDefault();
								const box =
									event.currentTarget.getBoundingClientRect();
								openNodeMenu( node.id, box.left, box.bottom );
							}
						} }
						onDoubleClick={ () =>
							! isRoot && canRename && setRenaming( node.id )
						}
					>
						{ isRoot ? __( 'Page', 'blubiq' ) : titleOf( node ) }
					</button>
				) }
				{   }
				{ ! isRoot && nodeHasConditions( node ) && (
					<Tooltip
						wrap
						text={ sprintf(
							/* translators: %s: Rules, e.g. Logged-in visitors and Role: Editor. */
							__( 'Show only if: %s', 'blubiq' ),
							conditionsSummary( node.conditions, conditionNames )
						) }
					>
						<span
							className="zz-nav__cond"
							role="img"
							aria-label={ __( 'Show only if', 'blubiq' ) }
						>
							<Icon name="lock" size={ 12 } />
						</span>
					</Tooltip>
				) }
				{ ! isRoot && (
					<span className="zz-nav__actions">
						{ styleAccess( level, node, 'visibility', 'layout' ) ===
							'edit' && (
							<Tooltip
								text={
									isVisible( node )
										? sprintf(
												/* translators: %s: Device. */
												__( 'Hide on %s', 'blubiq' ),
												deviceName( device, bp.custom )
											)
										: sprintf(
												/* translators: %s: Device. */
												__( 'Show on %s', 'blubiq' ),
												deviceName( device, bp.custom )
											)
								}
							>
								<button
									type="button"
									className={ `zz-nav__action${
										isVisible( node ) ? '' : ' is-active'
									}` }
									aria-pressed={ ! isVisible( node ) }
									aria-label={
										isVisible( node )
											? __( 'Hide', 'blubiq' )
											: __( 'Show', 'blubiq' )
									}
									onClick={ () => toggleVisible( node ) }
								>
									<Icon
										name={
											isVisible( node )
												? 'eye'
												: 'eye-off'
										}
										size={ 14 }
									/>
								</button>
							</Tooltip>
						) }
						{ canLock && (
							<Tooltip
								text={
									isLocked( node )
										? __( 'Unlock', 'blubiq' )
										: __(
												'Lock (Design level only)',
												'blubiq'
											)
								}
							>
								<button
									type="button"
									className={ `zz-nav__action${
										isLocked( node ) ? ' is-active' : ''
									}` }
									aria-pressed={ isLocked( node ) }
									aria-label={
										isLocked( node )
											? __( 'Unlock', 'blubiq' )
											: __( 'Lock', 'blubiq' )
									}
									onClick={ () => toggleLock( node ) }
								>
									<Icon
										name={
											isLocked( node ) ? 'lock' : 'unlock'
										}
										size={ 14 }
									/>
								</button>
							</Tooltip>
						) }
					</span>
				) }
			</div>
		);

		return (
			<li
				key={ node.id }
				
				className={ depth === 1 ? 'zz-nav__master' : undefined }
				role="treeitem"
				aria-label={ isRoot ? __( 'Page', 'blubiq' ) : titleOf( node ) }
				aria-selected={ selectedId === node.id }
				aria-expanded={ children.length ? open : undefined }
			>
				{ row }
				{ children.length > 0 && (
					<Collapse open={ open }>
						<ul role="group" className="zz-stagger">
							{ children.map( ( child ) =>
								renderNode( child, depth + 1 )
							) }
						</ul>
					</Collapse>
				) }
			</li>
		);
	};

	return (
		<ul
			className={ `zz-nav${ intro ? ' is-intro' : '' }` }
			ref={ listRef }
			role="tree"
			aria-label={ __( 'Page structure', 'blubiq' ) }
		>
			{ renderNode( document.root, 0 ) }
		</ul>
	);
}

import { useMemo, useState } from 'react';
import { __ } from '../i18n';
import { can } from '../permissions';
import { insertWidget } from '../library/insertWidget';
import { panelDragging, pressPanelItem } from '../canvas/panelDrag';
import {
	componentWidgets,
	elementKey,
	groupTintIndex,
	groupWidgets,
	nativeWidgets,
	type Widget,
} from '../library/widgets';
import { hasShop, shopComponents } from '../library/shop';
import { pluginComponents } from '../library/plugins';
import { useEditorStore } from '../store';
import { emailMode, widgetAllowed } from '../email/mode';
import { SearchField } from '../ui/controls';
import { Icon } from '../ui/Icon';
import { Category, GROUP_TINTS, useCollapsed } from './Category';
import { SectionPreview } from './SectionPreview';
import { Skeleton } from '../ui/Loader';
import { codeLocked, editorConfig, editorMode, widgetOffered } from '../config';
import { applyProFilter, useProSlots } from '../proSlots';
import { lockedWidgets } from '../library/lockedWidgets';
import { formWidgetFree } from '../modes';
import { hasMethod } from '../api/current';
import {
	HOST_KEY,
	hostPanelWidgets,
	isHostComponent,
} from '../host/hostWidgets';

 
const OPEN_BY_DEFAULT = new Set( [ 'layout', 'base' ] );






export function WidgetsPanel( { cssUrl }: { cssUrl: string } ) {
	const components = useEditorStore( ( s ) => s.library.components );
	const level = useEditorStore( ( s ) => s.level );
	const api = useEditorStore( ( s ) => s.api );
	const openComponentEditor = useEditorStore(
		( s ) => s.openComponentEditor
	);
	const canHtml = !! editorConfig()?.canHtml;
	
	useProSlots();
	const html = canHtml && applyProFilter( 'widgets.html', false );
	
	const hasForm = useEditorStore(
		( s ) =>
			! formWidgetFree(
				editorMode(),
				'form',
				s.document?.root ?? undefined
			)
	);
	
	const locked = useMemo(
		() => lockedWidgets( editorConfig(), canHtml, hasShop() ),
		[ canHtml ]
	);
	const widgets = useMemo( () => {
		return [
			...nativeWidgets( { html } ),
			
			...componentWidgets(
				pluginComponents(
					shopComponents( components, hasShop() ),
					editorConfig()?.plugins
				).filter(
					( component ) =>
						! isHostComponent( component ) &&
						! locked.names.has( component.name )
				)
			),
			...locked.widgets,
			
			...hostPanelWidgets( components.find( isHostComponent ) ),
		].filter(
			( widget ) =>
				
				widgetOffered(
					widget.key.startsWith( 'host:' )
						? HOST_KEY
						: elementKey( widget.key )
				) &&
				! ( hasForm && widget.key === 'form' ) &&
				
				widgetAllowed(
					emailMode(),
					widget.node.type,
					widget.node.component,
					widget.group.replace( /^component:/, '' )
				)
		);
	}, [ components, html, hasForm, locked ] );
	const [ query, setQuery ] = useState( '' );
	const groups = useMemo(
		() => groupWidgets( widgets, query ),
		[ widgets, query ]
	);
	const [ isClosed, toggle ] = useCollapsed(
		'widgets',
		( key ) => ! OPEN_BY_DEFAULT.has( key )
	);
	const [ preview, setPreview ] = useState< {
		widget: Widget;
		top: number;
	} | null >( null );
	
	const hovered = preview?.widget;
	const previewWidget = useMemo(
		() =>
			hovered && {
				key: hovered.key,
				node: hovered.preview ?? hovered.node,
				title: hovered.label,
				description: hovered.description,
				size: hovered.previewSize,
			},
		[ hovered ]
	);

	const showPreview =
		( widget: Widget ) => ( event: React.SyntheticEvent< HTMLElement > ) =>
			
			
			! panelDragging() &&
			( event.type !== 'focus' ||
				event.currentTarget.matches( ':focus-visible' ) ) &&
			setPreview( {
				widget,
				top: event.currentTarget.getBoundingClientRect().top,
			} );

	return (
		<div className="zz-widgets" onMouseLeave={ () => setPreview( null ) }>
			<SearchField
				value={ query }
				onChange={ setQuery }
				label={ __( 'Search widgets', 'blubiq' ) }
				placeholder={ __( 'Search widgets…', 'blubiq' ) }
			/>
			{   }
			{   }
			{ can( 'code', level ) &&
				hasMethod( api, 'saveComponent' ) &&
				! emailMode() &&
				codeLocked() && (
					<a
						className="zz-new-component is-locked"
						href={ editorConfig()?.upgradeUrl }
						target="_blank"
						rel="noopener noreferrer"
					>
						<span className="zz-new-component__icon">
							<Icon name="code" size={ 17 } />
						</span>
						<span className="zz-new-component__text">
							<span className="zz-new-component__title">
								{ __( 'New code component', 'blubiq' ) }
							</span>
							<span className="zz-new-component__help">
								{ __(
									'From bqPro up: custom HTML, CSS and JS',
									'blubiq'
								) }
							</span>
						</span>
						<Icon name="lock" size={ 17 } />
					</a>
				) }
			{ can( 'code', level ) &&
				hasMethod( api, 'saveComponent' ) &&
				! emailMode() &&
				! codeLocked() && (
					<button
						type="button"
						className="zz-new-component"
						onClick={ () => openComponentEditor( {} ) }
					>
						<span className="zz-new-component__icon">
							<Icon name="code" size={ 17 } />
						</span>
						<span className="zz-new-component__text">
							<span className="zz-new-component__title">
								{ __( 'New code component', 'blubiq' ) }
							</span>
							<span className="zz-new-component__help">
								{ __( 'Custom HTML, CSS and JS', 'blubiq' ) }
							</span>
						</span>
						<Icon name="plus" size={ 17 } />
					</button>
				) }
			{ ! groups.length && query && (
				<p className="zz-panel__empty">
					{ __( 'No widgets found.', 'blubiq' ) }
				</p>
			) }
			{ ! groups.length && ! query && (
				<Skeleton shape="table" count={ 6 } />
			) }
			{ groups.map( ( group ) => (
				<Category
					key={ group.key }
					label={ group.label }
					count={ group.widgets.length }
					
					tint={
						GROUP_TINTS[
							groupTintIndex( group.key ) % GROUP_TINTS.length
						]
					}
					open={ !! query.trim() || ! isClosed( group.key ) }
					onToggle={ () => toggle( group.key ) }
				>
					<div className="zz-widgets__grid">
						{ group.widgets.map( ( widget ) =>
							locked.keys.has( widget.key ) ? (
								<a
									key={ widget.key }
									className="zz-widgets__item zz-widget is-locked"
									href={ editorConfig()?.upgradeUrl }
									target="_blank"
									rel="noopener noreferrer"
									aria-label={ `${ widget.label }: ${ widget.description ?? '' }` }
								>
									<Icon
										className="zz-widget__lock"
										name="lock"
										size={ 13 }
									/>
									<span className="zz-widgets__icon">
										<Icon
											name={ widget.icon }
											size={ 19 }
										/>
									</span>
									<span className="zz-widgets__label">
										{ widget.label }
									</span>
								</a>
							) : (
								<button
									key={ widget.key }
									type="button"
									className="zz-widgets__item"
									
									onPointerDown={ ( event ) => {
										setPreview( null );
										pressPanelItem( event, {
											kind: 'widget',
											widget,
										} );
									} }
									onClick={ () =>
										void insertWidget( widget )
									}
									onMouseEnter={ showPreview( widget ) }
									onFocus={ showPreview( widget ) }
								>
									<span className="zz-widgets__icon">
										<Icon
											name={ widget.icon }
											size={ 19 }
										/>
									</span>
									<span className="zz-widgets__label">
										{ widget.label }
									</span>
								</button>
							)
						) }
					</div>
				</Category>
			) ) }
			{ preview && previewWidget && (
				<SectionPreview
					widget={ previewWidget }
					top={ preview.top }
					cssUrl={ cssUrl }
				/>
			) }
		</div>
	);
}

import { EmailPageFields } from '../email/EmailPageFields';
import { isEmailMode } from '../email/mode';
import { useMemo, useState, type ReactNode } from 'react';
import { Button } from '../ui/Button';
import { __, sprintf } from '../i18n';
import type { DocNode, Operation, PropDef } from '../api/types';
import { canvasNode } from '../canvas/frame';
import { typeLabel } from '../canvas/nodes';
import { isResponsive, locate } from '../document/tree';
import {
	customRangeLabel,
	deviceLabel,
	deviceName,
	isCustomKey,
	updateFor,
	valueFor,
} from '../document/responsive';
import { useBreakpoints } from '../document/useBreakpoints';
import { Field } from '../inspector/Field';
import { DynamicField } from '../inspector/DynamicField';
import { canBind } from '../inspector/dynamic';
import { nativeFields } from '../inspector/nativeFields';
import { useEditorStore } from '../store';
import { hasMethod } from '../api/current';
import { LegalTextButton } from '../inspector/LegalTextButton';
import { StylePanel, styleTabs } from './StylePanel';
import { GridPanel } from '../grid/GridPanel';
import { GridItemPanel } from '../grid/GridItemPanel';
import { StyleWithClasses } from '../classes/StyleWithClasses';
import { styleProp } from '../inspector/styleProps';
import { Details } from '../ui/Collapse';
import { Tabs } from '../ui/controls';
import { Icon } from '../ui/Icon';
import { InspectorBar, InspectorCard } from './InspectorHeader';
import { ResponsiveField } from './DeviceMark';
import { FormPanel } from './FormPanel';
import { PageLayoutField } from './PageLayoutField';
import { PageFeaturedImage, PageSlugField } from './PageSettings';
import { PageTitleField } from './PageTitleField';
import { articleTermsOn, PageTermsFields } from './PageTermsFields';
import {
	PageContentOptions,
	PageEffectsFields,
	PageShowTitle,
} from './PageOptionsFields';
import { GlobalBlockPanel } from './GlobalBlockPanel';
import {
	FormActionsPanel,
	formActionsTab,
	formsConfig,
} from './FormActionsPanel';
import { canEditStructure, deleteNode } from '../document/actions';
import { can } from '../permissions';
import { propAccess } from '../document/permissions';
import { LockedField } from '../inspector/LockedField';
import { isTranslating } from '../translate/editor/mode';
import { textPaths } from '../translate/editor/textPaths';
import { deviceText } from '../inspector/deviceText';
import type { Device } from '../../../schema/breakpoints';
import { ToggleControl } from '../ui/Switch';
import { withLoopTarget } from '../loops/filterTarget';
import { GroupGuide } from './GroupGuide';
import { CustomCodeNotice } from './CustomCodeNotice';
import {
	codeLocked,
	editorConfig,
	editorMode,
	lockedWidget,
	type ProFeature,
} from '../config';
import { ProSlot } from '../proSlots';
import { ProLock } from '../ui/ProLock';
import {
	findHostWidget,
	hostActionsOf,
	hostFieldsOf,
	hostTitle,
	isHostNode,
	readHostProps,
	writeHostProps,
} from '../host/hostWidgets';
import { HostActions } from '../host/HostActions';












function contentGroups< T extends readonly [ string, PropDef, unknown ] >(
	fields: readonly T[]
): [ string, T[] ][] {
	const groups = new Map< string, T[] >();
	for ( const field of fields ) {
		const title = field[ 1 ].group;
		if ( title ) {
			groups.set( title, [ ...( groups.get( title ) ?? [] ), field ] );
		}
	}
	return Array.from( groups.entries() );
}









function lockFeatureOf(
	html: boolean,
	plan?: string,
	feature?: ProFeature
): ProFeature {
	if ( html ) {
		return 'custom_code';
	}
	
	return feature ?? ( plan === 'plus' ? 'shop' : 'pro_widgets' );
}

export function Inspector( { onBack }: { onBack: () => void } ) {
	const selectedId = useEditorStore( ( s ) => s.selectedId );
	const document = useEditorStore( ( s ) => s.document );
	const library = useEditorStore( ( s ) => s.library );
	const apply = useEditorStore( ( s ) => s.apply );
	const device = useEditorStore( ( s ) => s.device );
	const bp = useBreakpoints();
	const level = useEditorStore( ( s ) => s.level );
	const api = useEditorStore( ( s ) => s.api );
	
	const pageLayout = editorConfig()?.pageLayout;
	
	const pageMetaOn =
		hasMethod( api, 'getPageMeta' ) && hasMethod( api, 'savePageMeta' );
	const openComponentEditor = useEditorStore(
		( s ) => s.openComponentEditor
	);
	const [ selectedTab, setTab ] = useState<
		'content' | 'actions' | 'style' | 'advanced'
	>( 'content' );

	const located = useMemo(
		() => locate( document, selectedId ),
		[ document, selectedId ]
	);
	const node = located?.node;

	const fields = useMemo( (): Record< string, PropDef > => {
		if ( ! node ) {
			return {};
		}
		
		if ( isHostNode( node ) ) {
			const widget = findHostWidget( node.props?.name );
			return widget ? hostFieldsOf( widget.props ) : {};
		}
		if ( node.type === 'component' ) {
			const definition = library.components.find(
				( c ) => `${ c.name }@${ c.version }` === node.component
			);
			
			return withLoopTarget( node.component, definition?.props ?? {} );
		}
		const tokens = library.tokens?.tokens;
		return nativeFields(
			node.type,
			Object.keys( tokens?.typography.scale ?? {} ),
			Object.keys( tokens?.schemes ?? {} ),
			node.props,
			Object.keys( tokens?.shadows ?? {} )
		);
	}, [ node, library ] );

	if ( ! node ) {
		return null;
	}

	const run = ( operations: Operation[], label: string ) =>
		void apply( operations, label ).catch( () => {} );
	
	const host = isHostNode( node );
	
	const hostActions = host
		? hostActionsOf( findHostWidget( node.props?.name )?.props )
		: [];

	
	const visibleFields = Object.entries( fields )
		.map(
			( [ key, def ] ) =>
				[ key, def, propAccess( level, node, key, def ) ] as const
		)
		.filter( ( [ , , fieldAccess ] ) => fieldAccess !== 'hidden' )
		
		.filter(
			( [ key, def ] ) =>
				! def.onlyIfSet || node.props?.[ key ] !== undefined
		)
		
		.filter(
			( [ key ] ) =>
				! ( isEmailMode() && node.type === 'section' && key === 'kind' )
		);
	
	
	const translating = isTranslating();
	const texts =
		translating && ! host
			? textPaths(
					node,
					fields,
					visibleFields
						.filter(
							( [ , , fieldAccess ] ) => fieldAccess === 'edit'
						)
						.map( ( [ key ] ) => key )
				)
			: [];
	const covered = new Set( texts.map( ( path ) => path.split( '.' )[ 0 ] ) );
	
	const contentFields = visibleFields.filter(
		( [ key, def, fieldAccess ] ) =>
			! styleProp( node, key, def ) &&
			! ( translating && fieldAccess === 'locked' && covered.has( key ) )
	);
	const designFields = visibleFields.filter( ( [ key, def ] ) =>
		styleProp( node, key, def )
	);

	 
	const isDeviceField = ( key: string, def: PropDef ) =>
		!! def.responsive || isResponsive( node.props?.[ key ] );

	const change = ( key: string, def: PropDef, next: unknown ) => {
		
		if ( host ) {
			const before = readHostProps( node );
			if ( JSON.stringify( before[ key ] ) === JSON.stringify( next ) ) {
				return;
			}
			run(
				[
					{
						op: 'update',
						nodeId: node.id,
						set: {
							'props.props': writeHostProps(
								before,
								key,
								next === null || next === '' ? undefined : next
							),
						},
					},
				],
				sprintf(
					/* translators: %s: Name of the changed field. */
					__( 'Changed: %s', 'blubiq' ),
					def.label
				)
			);
			return;
		}
		const current = node.props?.[ key ];
		const update = isDeviceField( key, def )
			? updateFor( `props.${ key }`, current, device, next )
			: updateFor( `props.${ key }`, current, 'desktop', next );
		if ( ! update.set && ! update.unset ) {
			return;
		}
		run(
			[ { op: 'update', nodeId: node.id, ...update } ],
			sprintf(
				/* translators: %s: Name of the changed field. */
				__( 'Changed: %s', 'blubiq' ),
				def.label
			)
		);
	};

	
	const imagePreview = ( def: PropDef ) =>
		node.type === 'image' && def.type === 'image'
			? ( url: string | undefined ) => {
					const img = canvasNode( node.id )?.querySelector( 'img' );
					if ( img && url ) {
						img.removeAttribute( 'srcset' );
						img.removeAttribute( 'sizes' );
						img.src = url;
					}
				}
			: undefined;

	const valueOf = ( key: string, def: PropDef ) => {
		if ( host ) {
			return readHostProps( node )[ key ] ?? def.default;
		}
		const value = node.props?.[ key ];
		const resolved = valueFor(
			value,
			isDeviceField( key, def ) ? device : 'desktop',
			bp
		);
		return resolved.value ?? def.default;
	};

	




	const deviceHint = ( current: unknown ) => {
		if ( device === 'desktop' ) {
			return null;
		}
		if ( isCustomKey( device ) ) {
			const def = bp.custom.find( ( each ) => each.key === device );
			return (
				<p className="zz-field__device">
					{ sprintf(
						/* translators: 1: Breakpoint name, 2: Range (e.g. "from 1921 px to 2400 px"). */
						__( '%1$s: applies only %2$s', 'blubiq' ),
						deviceName( device, bp.custom ),
						def ? customRangeLabel( def ) : ''
					) }
				</p>
			);
		}
		const { inheritedFrom, fluid } = valueFor( current, device, bp );
		return (
			<p className="zz-field__device">
				{ fluid &&
					sprintf(
						/* translators: 1: Current device, 2 and 3: Devices with a value, 4: Calculated value. */
						__(
							'%1$s: fluid between %2$s and %3$s (here about %4$s)',
							'blubiq'
						),
						deviceName( device, bp.custom ),
						deviceLabel( fluid.from ),
						deviceLabel( fluid.to ),
						String( fluid.value )
					) }
				{ ! fluid && inheritedFrom
					? sprintf(
							/* translators: 1: Current device, 2: Device it inherits from. */
							__( '%1$s: same as %2$s', 'blubiq' ),
							deviceName( device, bp.custom ),
							deviceLabel( inheritedFrom )
						)
					: ! inheritedFrom &&
						sprintf(
							/* translators: %s: Device. */
							__( 'Specific value for %s', 'blubiq' ),
							deviceName( device, bp.custom )
						) }
			</p>
		);
	};

	const isRoot = ! located?.parent;
	
	
	
	
	const hasActions =
		node.type === 'form' &&
		formActionsTab( editorMode(), api, !! formsConfig()?.canManage ) !==
			false &&
		can( 'layout_props', level );
	
	const tabs =
		node.type === 'global'
			? { style: false, advanced: false }
			: styleTabs( level, node );
	const hasStyle = tabs.style || designFields.length > 0;
	const hasAdvanced = tabs.advanced;
	const structure = canEditStructure( node.id );
	
	const tab =
		( selectedTab === 'actions' && ! hasActions ) ||
		( selectedTab === 'style' && ! hasStyle ) ||
		( selectedTab === 'advanced' && ! hasAdvanced )
			? 'content'
			: selectedTab;
	const title =
		hostTitle( node ) ??
		( node.type === 'component'
			? ( library.components.find(
					( c ) => `${ c.name }@${ c.version }` === node.component
				)?.title ?? node.component )
			: typeLabel( node.type ) );

	 
	
	const ownText = deviceText( node.type, node.props, device );
	const textVersion = ( key: string ) =>
		ownText && ownText.prop === key && ownText.own !== undefined
			? ownText
			: null;
	const setOwnText = ( value: string | undefined ) => {
		if ( ! ownText ) {
			return;
		}
		const path = `props.${ ownText.variants }.${ device }`;
		run(
			[
				value === undefined
					? { op: 'update', nodeId: node.id, unset: [ path ] }
					: {
							op: 'update',
							nodeId: node.id,
							set: { [ path ]: value },
						},
			],
			sprintf(
				/* translators: %s: Device, e.g. Mobile. */
				__( 'Text for %s', 'blubiq' ),
				deviceLabel( device as Device )
			)
		);
	};

	
	const freeOf = ( def: PropDef ) =>
		def.type === 'shadow' && can( 'free_values', level )
			? ( 'shadow' as const )
			: undefined;
	
	const galleryPaid = ( key: string ) =>
		!! node.component?.startsWith( 'zz/gallery@' ) &&
		( key === 'filters' || key === 'allText' );
	const renderField = ( entry: ( typeof visibleFields )[ number ] ) =>
		galleryPaid( entry[ 0 ] ) ? (
			<ProSlot< { children: ReactNode } >
				key={ `${ node.id }-${ entry[ 0 ] }-pro` }
				name="node.galleryFilters"
				fallback={
					entry[ 0 ] === 'filters' && (
						<ProLock
							feature="pro_widgets"
							title={ __( 'Category filters', 'blubiq' ) }
							kept={ node.props?.filters !== false }
						/>
					)
				}
			>
				{ renderPlainField( entry ) }
			</ProSlot>
		) : (
			renderPlainField( entry )
		);
	const renderPlainField = ( [
		key,
		def,
		fieldAccess,
	]: ( typeof visibleFields )[ number ] ) => (
		<div
			key={ `${ node.id }-${ key }-${ device }` }
			
			data-zz-field={ key }
		>
			{ ownText?.prop === key && (
				<ToggleControl
					className="zz-device-text"
					label={ sprintf(
						/* translators: %s: Device, e.g. Mobile. */
						__( 'Different text on %s', 'blubiq' ),
						deviceLabel( device as Device )
					) }
					help={ __(
						'A text that is only visible on this device (and on narrower ones without their own text), in the same element: for example to break the line at a different point on mobile. You write it here or directly on the page; the text for the other devices stays as it is. When off, the inherited one comes back.',
						'blubiq'
					) }
					checked={ ownText.own !== undefined }
					disabled={ fieldAccess === 'locked' }
					onChange={ ( on ) =>
						setOwnText( on ? ownText.inherited : undefined )
					}
				/>
			) }
			<LockedField locked={ fieldAccess === 'locked' }>
				<ResponsiveField active={ isDeviceField( key, def ) }>
					{ ! host &&
					canBind( node, key, def.type, editorConfig()?.dynamic ) ? (
						<DynamicField
							node={ node }
							prop={ key }
							def={ def }
							run={ run }
						>
							<Field
								name={ key }
								def={ def }
								free={ freeOf( def ) }
								onPreview={ imagePreview( def ) }
								value={
									textVersion( key )?.own ??
									valueOf( key, def )
								}
								onChange={ ( next ) =>
									textVersion( key )
										? setOwnText(
												String( next ?? '' ) ||
													undefined
											)
										: change( key, def, next )
								}
							/>
						</DynamicField>
					) : (
						<Field
							name={ key }
							def={ def }
							free={ freeOf( def ) }
							onPreview={ imagePreview( def ) }
							value={
								textVersion( key )?.own ?? valueOf( key, def )
							}
							onChange={ ( next ) =>
								textVersion( key )
									? setOwnText(
											String( next ?? '' ) || undefined
										)
									: change( key, def, next )
							}
						/>
					) }
				</ResponsiveField>
				{ isDeviceField( key, def ) &&
					deviceHint( node.props?.[ key ] ) }
			</LockedField>
		</div>
	);

	
	
	const paidWidget = lockedWidget( node.component );
	const lockedView = ( lockedHtml: boolean ) => (
		<div className="zz-inspector">
			<InspectorBar
				node={ node }
				title={ title ?? '' }
				backLabel={
					can( 'elements', level )
						? __( 'Back to widgets', 'blubiq' )
						: __( 'Back', 'blubiq' )
				}
				onBack={ onBack }
			/>
			<InspectorCard
				node={ node }
				title={ title ?? '' }
				isRoot={ isRoot }
			/>
			<div className="zz-inspector__lock">
				<ProLock
					feature={ lockFeatureOf(
						lockedHtml,
						paidWidget?.plan,
						paidWidget?.feature
					) }
					title={
						lockedHtml
							? __(
									'HTML code: upgrade your plan to edit it',
									'blubiq'
								)
							: __(
									'Pro widget: upgrade your plan to edit it',
									'blubiq'
								)
					}
					text={ __(
						'It stays on the page as it is and looks the same on the site; you can move or delete it.',
						'blubiq'
					) }
				/>
			</div>
		</div>
	);

	const view = (
		<div className="zz-inspector">
			{   }
			<InspectorBar
				node={ node }
				title={ title ?? '' }
				backLabel={
					can( 'elements', level )
						? __( 'Back to widgets', 'blubiq' )
						: __( 'Back', 'blubiq' )
				}
				onBack={ onBack }
			/>
			<InspectorCard
				node={ node }
				title={ title ?? '' }
				isRoot={ isRoot }
			/>

			<Tabs
				tabs={
					[
						[ 'content', __( 'Content', 'blubiq' ) ],
						...( hasActions
							? [ [ 'actions', __( 'Actions', 'blubiq' ) ] ]
							: [] ),
						...( hasStyle
							? [ [ 'style', __( 'Style', 'blubiq' ) ] ]
							: [] ),
						...( hasAdvanced
							? [ [ 'advanced', __( 'Advanced', 'blubiq' ) ] ]
							: [] ),
					] as [ typeof selectedTab, string ][]
				}
				value={ tab }
				onChange={ setTab }
				label={ __( 'Property', 'blubiq' ) }
			/>

			{ tab === 'actions' && (
				<FormActionsPanel node={ node } run={ run } />
			) }
			{ tab === 'content' && node.type === 'form' && ! translating && (
				<FormPanel node={ node } run={ run } />
			) }
			{   }
			{ tab === 'content' && translating && (
				<ProSlot
					name="translate.texts"
					fallback={ null }
					node={ node }
					defs={ fields }
					paths={ texts }
					onSet={ ( key: string, value: unknown, label: string ) =>
						run(
							[
								{
									op: 'update',
									nodeId: node.id,
									set: { [ `props.${ key }` ]: value },
								},
							],
							sprintf(
								/* translators: %s: Name of the translated text. */
								__( 'Translated: %s', 'blubiq' ),
								label
							)
						)
					}
				/>
			) }
			{   }
			<CustomCodeNotice
				node={ node }
				canEdit={ can( 'code', level ) }
				run={ run }
			/>
			{   }
			{ tab === 'style' && designFields.length > 0 && (
				<div className="zz-inspector__fields zz-inspector__style-props">
					{ designFields.map( renderField ) }
				</div>
			) }
			{   }
			{   }
			{ tab === 'style' && isRoot && isEmailMode() && (
				<ProSlot< { root: DocNode } >
					name="email.design"
					root={ node }
					fallback={
						<ProLock
							feature="email_editor"
							title={ __( 'Email appearance', 'blubiq' ) }
							text={ __(
								'Body color, text styles, headings, links and buttons, “View in browser” link, shared header and footer.',
								'blubiq'
							) }
							kept={ !! node.props?.email }
						/>
					}
				/>
			) }
			{   }
			{ ( tab === 'style' || tab === 'advanced' ) && (
				<StyleWithClasses
					node={ node }
					device={ device }
					run={ run }
					hint={ deviceHint }
					tab={ tab }
				/>
			) }
			{   }
			{ tab === 'advanced' && ! isRoot && (
				<GridItemPanel
					node={ node }
					parent={ located?.parent ?? null }
					device={ device }
					run={ run }
				/>
			) }
			{   }
			{ tab === 'advanced' && ! isRoot && (
				<ProSlot< { node: DocNode } >
					name="pixel.element"
					fallback={ null }
					node={ node }
				/>
			) }
			{ tab === 'content' && node.type === 'global' && (
				<GlobalBlockPanel node={ node } />
			) }
			{ tab === 'content' &&
				node.type !== 'form' &&
				node.type !== 'global' && (
					<>
						{ host && ! findHostWidget( node.props?.name ) && (
							<p className="zz-panel__hint">
								{ __(
									'This widget comes from the editor’s host and isn’t available here: it stays in the page as it is, but can’t be edited.',
									'blubiq'
								) }
							</p>
						) }
						{ node.type === 'component' &&
							! host &&
							node.component &&
							can( 'code', level ) &&
							hasMethod( api, 'saveComponent' ) &&
							! codeLocked() && (
								<Button
									variant="secondary"
									icon={ <Icon name="code" /> }
									className="zz-inspector__code"
									onClick={ () =>
										openComponentEditor( {
											component: node.component,
											nodeId: node.id,
										} )
									}
								>
									{ __( 'Edit the code', 'blubiq' ) }
								</Button>
							) }
						{   }
						{ node.type === 'component' &&
							node.component?.startsWith(
								'zz/legal-document@'
							) && (
								<LegalTextButton
									doc={ String(
										(
											node.props as Record<
												string,
												unknown
											>
										 )?.doc ?? 'privacy-policy'
									) }
								/>
							) }
						{   }
						{ ( node.type === 'section' ||
							node.type === 'container' ) && (
							<StylePanel
								node={ node }
								device={ device }
								run={ run }
								hint={ deviceHint }
								tab="content"
							/>
						) }
						{   }
						{ ( node.type === 'section' ||
							node.type === 'container' ) && (
							<GridPanel
								node={ node }
								device={ device }
								run={ run }
							/>
						) }
						{   }
						{ isRoot && isEmailMode() && <EmailPageFields /> }
						{   }
						{ isRoot && pageLayout && (
							<div className="zz-inspector__fields">
								{   }
								{ hasMethod( api, 'savePostTitle' ) && (
									<PageTitleField
										restPath={ pageLayout.restPath }
									/>
								) }
								{ pageMetaOn && (
									<>
										{   }
										<PageShowTitle
											restPath={ pageLayout.restPath }
										/>
										<PageSlugField
											restPath={ pageLayout.restPath }
										/>
										<PageFeaturedImage
											restPath={ pageLayout.restPath }
										/>
									</>
								) }
								{   }
								{ can( 'page_settings', level ) &&
									hasMethod( api, 'setPageTemplate' ) &&
									pageLayout.options.length > 0 && (
										<PageLayoutField
											layout={ pageLayout }
										/>
									) }
								{ pageMetaOn && (
									<PageContentOptions
										restPath={ pageLayout.restPath }
									/>
								) }
								{   }
								{ articleTermsOn( api ) && (
									<PageTermsFields
										restPath={ pageLayout.restPath }
									/>
								) }
							</div>
						) }
						{   }
						{ isRoot &&
							pageLayout &&
							pageMetaOn &&
							can( 'page_settings', level ) && (
								<PageEffectsFields
									restPath={ pageLayout.restPath }
								/>
							) }
						{ contentFields.length === 0 ? (
							! isRoot &&
							hostActions.length === 0 &&
							node.type !== 'section' &&
							node.type !== 'container' && (
								<p className="zz-panel__empty">
									{ designFields.length > 0
										? __(
												'Colors, shape and effects are in the Style tab.',
												'blubiq'
											)
										: __(
												'This element has no properties to edit.',
												'blubiq'
											) }
								</p>
							)
						) : (
							<>
								{ contentFields.some(
									( [ , def ] ) => ! def.group
								) && (
									<div className="zz-inspector__fields">
										{ contentFields
											.filter(
												( [ , def ] ) => ! def.group
											)
											.map( renderField ) }
									</div>
								) }
								{   }
								{ contentGroups( contentFields ).map(
									( [ group, grouped ] ) => (
										<Details
											key={ `${ node.id }-${ group }` }
											className="zz-style__group zz-inspector__group"
											summaryClassName="zz-style__title"
											defaultOpen={ false }
											summary={ group }
											aside={
												<GroupGuide title={ group } />
											}
										>
											<div className="zz-style__fields zz-stagger">
												{ grouped.map( renderField ) }
											</div>
										</Details>
									)
								) }
							</>
						) }
						<HostActions actions={ hostActions } />
						{   }
						{ isRoot &&
							can( 'page_settings', level ) &&
							editorConfig()?.pixelsOn && (
								<ProSlot
									name="pixel.page"
									fallback={
										<ProLock
											feature="pixels"
											title={ __(
												'Pixels and conversions',
												'blubiq'
											) }
											text={ __(
												'Conversions for the page and its elements, pixels turned off here and code only for this page, with bqPixel.',
												'blubiq'
											) }
										/>
									}
								/>
							) }
					</>
				) }
			{ ! isRoot && structure && (
				<div className="zz-inspector__footer">
					<Button
						className="zz-inspector__delete"
						icon={ <Icon name="trash" size={ 16 } /> }
						onClick={ () => deleteNode( node.id ) }
					>
						{ node.type === 'global'
							? __( 'Remove the block from the page', 'blubiq' )
							: sprintf(
									/* translators: %s: Element type, e.g. section. */
									__( 'Delete %s', 'blubiq' ),
									typeLabel( node.type ).toLowerCase()
								) }
					</Button>
				</div>
			) }
		</div>
	);
	if ( node.type === 'component' && paidWidget ) {
		return lockedView( false );
	}
	return node.type === 'html' ? (
		<ProSlot< { children: ReactNode } >
			name="node.html"
			fallback={ lockedView( true ) }
		>
			{ view }
		</ProSlot>
	) : (
		view
	);
}

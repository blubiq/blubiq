import { useEffect, useRef, useState } from 'react';
import { __, _x } from '../i18n';
import { SectionsPanel } from './SectionsPanel';
import { RevisionsPanel } from './RevisionsPanel';
import { SiteSettings } from './SiteSettings';
import { WidgetsPanel } from './WidgetsPanel';
import { Inspector } from './Inspector';
import { can } from '../permissions';
import { useEditorStore } from '../store';
import { hasMethod } from '../api/current';
import { Tabs } from '../ui/controls';
import { Icon } from '../ui/Icon';
import { PanelResizer, usePanelWidth } from '../ui/PanelResizer';
import { SlideViews } from '../ui/SlideViews';
import { Tooltip } from '../ui/Tooltip';
import { isTranslating } from '../translate/editor/mode';
import { ProSlot } from '../proSlots';
import { ProLock } from '../ui/ProLock';
import { emailLocked, getConfig } from '../config';
import { isEmailMode } from '../email/mode';

const COLLAPSED_KEY = 'blubiq:editor-left-collapsed';

function readCollapsed(): boolean {
	try {
		return window.localStorage.getItem( COLLAPSED_KEY ) === '1';
	} catch {
		return false;
	}
}

type Tab = 'translate' | 'widgets' | 'sections' | 'globals' | 'history';






export function LeftPanel( { cssUrl }: { cssUrl: string } ) {
	const level = useEditorStore( ( s ) => s.level );
	const api = useEditorStore( ( s ) => s.api );
	const inspecting = useEditorStore(
		( s ) => s.inspecting && !! s.selectedId
	);
	const setInspecting = useEditorStore( ( s ) => s.setInspecting );
	const panel = useRef< HTMLElement >( null );
	const [ width, setWidth ] = usePanelWidth();
	const [ collapsed, setCollapsed ] = useState( readCollapsed );
	const toggleCollapsed = () => {
		const next = ! collapsed;
		setCollapsed( next );
		try {
			window.localStorage.setItem( COLLAPSED_KEY, next ? '1' : '0' );
		} catch {}
	};
	
	useEffect( () => {
		document.body.style.setProperty(
			'--zz-left-width',
			collapsed ? '0px' : `${ width }px`
		);
	}, [ collapsed, width ] );
	
	const setPreviewMode = useEditorStore( ( s ) => s.setPreviewMode );
	useEffect(
		() => setPreviewMode( collapsed ),
		[ collapsed, setPreviewMode ]
	);
	const wasInspecting = useRef( inspecting );
	
	
	
	useEffect( () => {
		if ( wasInspecting.current === inspecting ) {
			return;
		}
		wasInspecting.current = inspecting;
		const active = panel.current?.ownerDocument.activeElement;
		if (
			active &&
			active !== panel.current?.ownerDocument.body &&
			! panel.current?.contains( active )
		) {
			return;
		}
		panel.current
			?.querySelector< HTMLElement >(
				inspecting
					? '.zz-inspector__back'
					: '[role="tab"][aria-selected="true"]'
			)
			?.focus();
	}, [ inspecting ] );
	
	const design = can( 'elements', level );
	
	
	
	const email = isEmailMode();
	const canAdd = can( 'sections', level );
	
	const tabs: (
		[ Tab, string, string ] | [ Tab, string, string, string ]
	)[] = [
		
		...( isTranslating()
			? [
					[
						'translate',
						__( 'Translation', 'blubiq' ),
						'languages',
					] as [ Tab, string, string ],
				]
			: [] ),
		...( design
			? [
					[ 'widgets', __( 'Widget', 'blubiq' ), 'layers' ] as [
						Tab,
						string,
						string,
					],
				]
			: [] ),
		...( canAdd
			? [
					[ 'sections', __( 'Sections', 'blubiq' ), 'section' ] as [
						Tab,
						string,
						string,
					],
				]
			: [] ),
		
		...( canAdd && hasMethod( api, 'listGlobalBlocks' )
			? [
					
					[
						'globals',
						_x( 'Global', 'plural, left panel', 'blubiq' ),
						'globe',
						__(
							'A global block is the same on all pages that use it: change it once and it changes everywhere. Click to add it after the selected section, or drag it onto the page.',
							'blubiq'
						),
					] as [ Tab, string, string, string ],
				]
			: [] ),
		[ 'history', __( 'Revisions', 'blubiq' ), 'clock' ],
	];
	
	const selectedTab = useEditorStore( ( s ) => s.leftTab );
	const siteSettings = useEditorStore( ( s ) => s.siteSettings );
	const setTab = useEditorStore( ( s ) => s.openLeftTab );
	const tab =
		tabs.find( ( [ key ] ) => key === selectedTab )?.[ 0 ] ??
		tabs[ 0 ][ 0 ];

	
	let view: 'widgets' | 'inspector' | 'site' = 'widgets';
	if ( siteSettings !== null && design && ! email ) {
		view = 'site';
	} else if ( inspecting ) {
		view = 'inspector';
	}
	
	
	
	const pageSettings = useEditorStore(
		( s ) => !! s.document && s.selectedId === s.document.root.id
	);
	const leftRequest = useEditorStore( ( s ) => s.leftRequest );
	const collapsedNow = useRef( collapsed );
	collapsedNow.current = collapsed;
	const requested = useRef( leftRequest );
	useEffect( () => {
		const asked = requested.current !== leftRequest;
		requested.current = leftRequest;
		if (
			collapsedNow.current &&
			( asked ||
				view === 'site' ||
				( view === 'inspector' && pageSettings ) )
		) {
			setCollapsed( false );
			try {
				window.localStorage.setItem( COLLAPSED_KEY, '0' );
			} catch {}
		}
	}, [ view, pageSettings, leftRequest ] );
	let content: React.ReactNode;
	if ( view === 'site' ) {
		content = <SiteSettings />;
	} else if ( view === 'inspector' ) {
		content = <Inspector onBack={ () => setInspecting( false ) } />;
	} else {
		content = (
			<>
				<Tabs
					tabs={ tabs }
					value={ tab }
					onChange={ setTab }
					label={ __( 'Panel', 'blubiq' ) }
					compact
				/>
				{ ! canAdd && tab === 'history' && (
					<p className="zz-panel__hint">
						{ __(
							'Click a text or an image on the page to edit it.',
							'blubiq'
						) }
					</p>
				) }
				{ tab === 'widgets' && <WidgetsPanel cssUrl={ cssUrl } /> }
				{ tab === 'sections' && <SectionsPanel cssUrl={ cssUrl } /> }
				{ tab === 'globals' &&
					
					( email && emailLocked() ? (
						<ProLock
							feature="email_editor"
							title={ __( 'Global blocks in emails', 'blubiq' ) }
							text={ __(
								'Logo, menu and footer made once and used in all templates; those already inserted stay and go out in emails.',
								'blubiq'
							) }
						/>
					) : (
						<SectionsPanel cssUrl={ cssUrl } mode="globals" />
					) ) }
				{ tab === 'history' && <RevisionsPanel cssUrl={ cssUrl } /> }
				{   }
				{ tab === 'translate' && (
					<ProSlot
						name="translate.panel"
						fallback={
							<ProLock
								feature="translate"
								title={ __( 'Translation', 'blubiq' ) }
								why={ getConfig().translate?.lockedText }
								text={ __(
									'The translation stays as it is and shows on the site: to change it you need the plan.',
									'blubiq'
								) }
							/>
						}
					/>
				) }
			</>
		);
	}
	return (
		<div
			className={ `zz-leftdock${ collapsed ? ' is-collapsed' : '' }` }
			style={
				{ '--zz-left-open': `${ width + 6 }px` } as React.CSSProperties
			}
		>
			<div className="zz-leftdock__clip">
				<aside
					id="zz-left-panel"
					className="zz-panel zz-panel--left"
					ref={ panel }
					style={ { width } }
				>
					<SlideViews
						view={ view }
						order={ [ 'widgets', 'inspector', 'site' ] }
					>
						{ content }
					</SlideViews>
				</aside>
				<PanelResizer width={ width } onResize={ setWidth } />
			</div>
			<Tooltip
				text={
					collapsed
						? __( 'Open widgets', 'blubiq' )
						: __( 'Close widgets', 'blubiq' )
				}
				side="right"
				className="zz-leftdock__tip"
			>
				<button
					type="button"
					className="zz-leftdock__toggle"
					aria-controls="zz-left-panel"
					aria-expanded={ ! collapsed }
					aria-label={
						collapsed
							? __( 'Open widgets', 'blubiq' )
							: __( 'Close widgets', 'blubiq' )
					}
					onClick={ toggleCollapsed }
				>
					{   }
					<Icon
						name={ collapsed ? 'chevron-right' : 'chevron-left' }
						size={ 15 }
					/>
				</button>
			</Tooltip>
		</div>
	);
}

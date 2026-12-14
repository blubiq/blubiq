









import { useCallback, useState } from 'react';
import { __ } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { SliderMark, useSlider } from '../../ui/motion';
import { NavToggle, useNavCollapse } from '../../ui/NavCollapse';
import { PageHeadBadge, PageHeadBadges } from '../../ui/PageHeadTools';
import { Toast, useToast } from '../../ui/Toast';
import { guardMove, NavChanges, useUnsavedChanges } from '../../ui/NavChanges';
import { useLeaveGuard } from '../../ui/useLeaveGuard';
import { ModuleProLock } from '../../ui/ProLock';
import { ProSlot } from '../../proSlots';
import { ImagesView } from './ImagesView';
import { Overview } from './Overview';
import {
	FilesView,
	IntegrationsView,
	LoadingView,
	PageView,
	ServerView,
} from './SettingsViews';
import { NotifyContext } from './ui';
import type { CacheAdminConfig, CacheState, View } from './types';

const VIEWS: View[] = [
	'overview',
	'page',
	'images',
	'files',
	'loading',
	'database',
	'server',
	'integrations',
];






export function viewFromHash( hash: string ): View {
	const view = hash.replace( /^#/, '' ) as View;
	return VIEWS.includes( view ) ? view : 'overview';
}

export function CacheApp( { config }: { config: CacheAdminConfig } ) {
	const [ state, setState ] = useState< CacheState >( config.state );
	const [ view, setView ] = useState( () =>
		viewFromHash( window.location.hash )
	);
	const [ dirty, setDirty ] = useState( false );
	const [ toast, notify, closeToast ] = useToast();
	const onDirty = useCallback( ( value: boolean ) => setDirty( value ), [] );
	const [ navRef, navBox ] = useSlider< HTMLDivElement >( [ view ] );
	const navCollapse = useNavCollapse();

	const unsaved = useUnsavedChanges();
	const go = useCallback(
		( next: View ) => {
			const move = () => {
				setDirty( false );
				setView( next );
				window.history.replaceState( null, '', `#${ next }` );
			};
			
			if ( next !== view ) {
				guardMove( move, dirty );
				return;
			}
			move();
		},
		[ dirty, view ]
	);

	useLeaveGuard( dirty );

	const items: { view: View; label: string; icon: string }[] = [
		{
			view: 'overview',
			label: __( 'Overview', 'blubiq' ),
			icon: 'layout-grid',
		},
		{
			view: 'page',
			label: __( 'Page cache', 'blubiq' ),
			icon: 'layers',
		},
		{
			view: 'images',
			label: __( 'Images', 'blubiq' ),
			icon: 'image',
		},
		{ view: 'files', label: __( 'Files', 'blubiq' ), icon: 'code' },
		{
			view: 'loading',
			label: __( 'Loading', 'blubiq' ),
			icon: 'timer',
		},
		{
			view: 'database',
			label: __( 'Database', 'blubiq' ),
			icon: 'database',
		},
		{
			view: 'server',
			label: __( 'Browser and server', 'blubiq' ),
			icon: 'monitor',
		},
		{
			view: 'integrations',
			label: __( 'Integrations', 'blubiq' ),
			icon: 'globe',
		},
	];
	const props = { state, onState: setState, onDirty, locks: config.locks };

	return (
		<NotifyContext.Provider value={ notify }>
			<div className="zz-px zz-cache">
				<PageHeadBadges>
					<PageHeadBadge tone={ state.page.ready ? 'ok' : 'off' }>
						{ state.page.ready
							? __( 'Cache on', 'blubiq' )
							: __( 'Cache off', 'blubiq' ) }
					</PageHeadBadge>
				</PageHeadBadges>
				<div className={ `zz-px__layout ${ navCollapse.className }` }>
					<nav
						id="zz-cache-nav"
						ref={ navCollapse.navRef }
						className="zz-px-nav zz-cache-nav zz-navc__nav"
						aria-label={ __( 'Cache sections', 'blubiq' ) }
					>
						<NavToggle { ...navCollapse } controls="zz-cache-nav" />
						<div ref={ navRef } className="zz-cache-nav__list">
							<SliderMark
								box={ navBox }
								className="zz-cache-nav__mark"
							/>
							{ items.map( ( item ) => (
								<button
									key={ item.view }
									type="button"
									className="zz-px-nav__item zz-navc__item"
									aria-current={
										view === item.view ? 'page' : undefined
									}
									onClick={ () => go( item.view ) }
								>
									<Icon name={ item.icon } size={ 18 } />
									<span className="zz-navc__label">
										{ item.label }
									</span>
									<NavChanges
										show={ unsaved && view === item.view }
									/>
								</button>
							) ) }
						</div>
					</nav>
					{   }
					<main className="zz-px__main zz-view-in" key={ view }>
						{ view === 'overview' && (
							<Overview
								state={ state }
								onState={ setState }
								go={ go }
								locks={ config.locks }
							/>
						) }
						{ view === 'page' && <PageView { ...props } /> }
						{ view === 'images' && <ImagesView { ...props } /> }
						{ view === 'files' && <FilesView { ...props } /> }
						{ view === 'loading' && <LoadingView { ...props } /> }
						{ view === 'database' && (
							<ProSlot
								name="cache.database"
								{ ...props }
								fallback={
									<ModuleProLock
										locks={ config.locks }
										feature="cache_advanced"
										title={ __(
											'Database cleanup',
											'blubiq'
										) }
										text={ __(
											'Revisions, drafts, trash, spam and expired transients removed in one click or automatically, with a backup of the removed rows and restore; optimized tables.',
											'blubiq'
										) }
									/>
								}
							/>
						) }
						{ view === 'server' && <ServerView { ...props } /> }
						{ view === 'integrations' && (
							<IntegrationsView { ...props } />
						) }
					</main>
				</div>
			</div>
			<Toast toast={ toast } onClose={ closeToast } />
		</NotifyContext.Provider>
	);
}

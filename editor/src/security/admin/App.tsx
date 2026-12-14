











import { useCallback, useEffect, useState } from 'react';
import { reducedMotion } from '../../ui/easing';
import { __, _n, sprintf, _x } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { SliderMark, useSlider } from '../../ui/motion';
import { NavToggle, useNavCollapse } from '../../ui/NavCollapse';
import { Toast, useToast } from '../../ui/Toast';
import { guardMove, NavChanges, useUnsavedChanges } from '../../ui/NavChanges';
import { useLeaveGuard } from '../../ui/useLeaveGuard';
import { AccessView } from './AccessView';
import { HardeningView } from './hardening/HardeningView';
import { Overview } from './Overview';
import { QuarantineView } from './quarantine/QuarantineView';
import { ScanView } from './scan/ScanView';
import { AdvisoriesView } from './advisories/AdvisoriesView';
import { ReportsView } from './ReportsView';
import { SettingsView } from './SettingsView';
import { TwoFactorView } from './TwoFactorView';
import type {
	ListsState,
	SecurityAdminConfig,
	SecurityState,
	SettingsState,
	View,
} from './types';

const VIEWS: View[] = [
	'overview',
	'access',
	'twofactor',
	'hardening',
	'scan',
	'advisories',
	'quarantine',
	'reports',
	'settings',
];






export function viewFromHash( hash: string ): View {
	const view = hash.replace( /^#/, '' ).split( '/' )[ 0 ] as View;
	return VIEWS.includes( view ) ? view : 'overview';
}






export function anchorFromHash( hash: string ): string {
	return hash.replace( /^#/, '' ).split( '/' )[ 1 ] ?? '';
}







function scrollToCard( anchor: string ): () => void {
	let frame = 0;
	let tries = 0;
	let timer = 0;
	const find = () => {
		const card = document.getElementById( `zz-sec-${ anchor }` );
		if ( ! card ) {
			if ( ++tries < 30 ) {
				frame = window.requestAnimationFrame( find );
			}
			return;
		}
		card.scrollIntoView( {
			block: 'start',
			behavior: reducedMotion() ? 'auto' : 'smooth',
		} );
		card.classList.remove( 'is-target' );
		
		void card.offsetWidth;
		card.classList.add( 'is-target' );
		timer = window.setTimeout(
			() => card.classList.remove( 'is-target' ),
			2000
		);
	};
	frame = window.requestAnimationFrame( find );
	return () => {
		window.cancelAnimationFrame( frame );
		window.clearTimeout( timer );
	};
}

export function SecurityApp( { config }: { config: SecurityAdminConfig } ) {
	const [ state, setState ] = useState< SecurityState >( config.state );
	const [ settings, setSettings ] = useState< SettingsState >(
		config.settings
	);
	const [ lists, setLists ] = useState< ListsState >( config.lists );
	const [ view, setView ] = useState< View >( () =>
		viewFromHash( window.location.hash )
	);
	
	const [ target, setTarget ] = useState( () => ( {
		anchor: anchorFromHash( window.location.hash ),
		at: 0,
	} ) );
	const [ dirty, setDirty ] = useState( false );
	
	const [ advisories, setAdvisories ] = useState( config.advisories ?? 0 );
	const [ toast, notify, closeToast ] = useToast();
	const onDirty = useCallback( ( value: boolean ) => setDirty( value ), [] );

	const unsaved = useUnsavedChanges();
	const go = useCallback(
		( next: View, anchor = '' ) => {
			const move = () => {
				setDirty( false );
				setView( next );
				setTarget( { anchor, at: Date.now() } );
				window.history.replaceState(
					null,
					'',
					`#${ next }${ anchor ? `/${ anchor }` : '' }`
				);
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

	
	useEffect( () => {
		const follow = () => {
			setDirty( false );
			setView( viewFromHash( window.location.hash ) );
			setTarget( {
				anchor: anchorFromHash( window.location.hash ),
				at: Date.now(),
			} );
		};
		window.addEventListener( 'hashchange', follow );
		return () => window.removeEventListener( 'hashchange', follow );
	}, [] );

	
	useEffect(
		() => ( target.anchor ? scrollToCard( target.anchor ) : undefined ),
		[ target ]
	);

	const items: {
		view: View;
		label: string;
		icon: string;
		badge?: number;
	}[] = [
		{
			view: 'overview',
			label: __( 'Overview', 'blubiq' ),
			icon: 'layout-grid',
		},
		{ view: 'access', label: __( 'Logins', 'blubiq' ), icon: 'log-in' },
		{
			view: 'twofactor',
			label: __( '2FA check', 'blubiq' ),
			icon: 'fingerprint',
		},
		{
			view: 'hardening',
			label: __( 'Protections', 'blubiq' ),
			icon: 'shield',
		},
		{ view: 'scan', label: __( 'Scan', 'blubiq' ), icon: 'search' },
		{
			view: 'advisories',
			label: __( 'Upd. Issues', 'blubiq' ),
			icon: 'shield-alert',
			badge: advisories,
		},
		{
			view: 'quarantine',
			label: _x( 'Quarantine', 'noun, security view title', 'blubiq' ),
			icon: 'lock',
		},
		{
			view: 'reports',
			label: __( 'Reports and alerts', 'blubiq' ),
			icon: 'send',
		},
		{
			view: 'settings',
			label: __( 'Settings', 'blubiq' ),
			icon: 'settings',
		},
	];
	const navCollapse = useNavCollapse();
	const [ navRef, navBox ] = useSlider< HTMLDivElement >( [
		view,
		items.length,
	] );

	return (
		<div className="zz-px zz-sec">
			<div className={ `zz-px__layout ${ navCollapse.className }` }>
				<nav
					id="zz-sec-nav"
					ref={ navCollapse.navRef }
					className="zz-px-nav zz-cache-nav zz-navc__nav"
					aria-label={ __( 'Security sections', 'blubiq' ) }
				>
					<NavToggle { ...navCollapse } controls="zz-sec-nav" />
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
								{ !! item.badge && (
									<span
										className="zz-admin-nav__badge zz-navc__badge"
										aria-label={ sprintf(
											/* translators: %d: Number of issues. */
											_n(
												'%d issue affects you',
												'%d issues affect you',
												item.badge,
												'blubiq'
											),
											item.badge
										) }
									>
										{ item.badge }
									</span>
								) }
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
							lists={ lists }
							config={ config }
							security={ settings }
							onState={ setState }
							onLists={ setLists }
							go={ go }
							notify={ notify }
						/>
					) }
					{ view === 'access' && (
						<AccessView
							lists={ lists }
							config={ config }
							onLists={ setLists }
							notify={ notify }
						/>
					) }
					{ view === 'hardening' && (
						<HardeningView notify={ notify } />
					) }
					{ view === 'scan' && <ScanView notify={ notify } /> }
					{ view === 'advisories' && (
						<AdvisoriesView
							config={ config }
							notify={ notify }
							onCount={ setAdvisories }
						/>
					) }
					{ view === 'quarantine' && (
						<QuarantineView config={ config } notify={ notify } />
					) }
					{ view === 'twofactor' && (
						<TwoFactorView
							config={ config }
							overview={ state }
							state={ settings }
							onState={ setSettings }
							onDirty={ onDirty }
						/>
					) }
					{ view === 'reports' && (
						<ReportsView
							state={ settings }
							onState={ setSettings }
							onDirty={ onDirty }
							notify={ notify }
						/>
					) }
					{ view === 'settings' && (
						<SettingsView
							state={ settings }
							onState={ setSettings }
							onDirty={ onDirty }
							notify={ notify }
						/>
					) }
				</main>
			</div>
			<Toast toast={ toast } onClose={ closeToast } />
		</div>
	);
}

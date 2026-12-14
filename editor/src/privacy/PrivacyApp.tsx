







import { useCallback, useEffect, useState } from 'react';
import { __ } from '../i18n';
import { Button, Notice } from '@wordpress/components';
import { SliderMark, useSlider } from '../ui/motion';
import { guardMove, NavChanges, useUnsavedChanges } from '../ui/NavChanges';
import { NavToggle, useNavCollapse } from '../ui/NavCollapse';
import { PageHeadBadge, PageHeadBadges } from '../ui/PageHeadTools';
import { privacyApi } from './api';
import { PIcon } from './icons';
import { Overview } from './Overview';
import { ServicesView } from './ServicesView';
import { BannerView } from './BannerView';
import { DocumentsView } from './DocumentsView';
import { AccessibilityView } from './AccessibilityView';
import { ProSlot } from '../proSlots';
import { ModuleProLock } from '../ui/ProLock';
import { RequestsView } from './RequestsView';
import { SettingsView } from './SettingsView';
import { Wizard } from './Wizard';
import type { PrivacyAdminConfig, PrivacyState } from './types';

export type View =
	| 'overview'
	| 'services'
	| 'banner'
	| 'documents'
	| 'accessibility'
	| 'consents'
	| 'requests'
	| 'settings';

const VIEWS: View[] = [
	'overview',
	'services',
	'banner',
	'documents',
	'accessibility',
	'consents',
	'requests',
	'settings',
];

 
export const wizardOpensAlone = ( state: PrivacyState ): boolean =>
	! state.wizard &&
	! state.progress?.closed &&
	( ! state.settings.owner.name || !! state.progress?.step );

 
export function viewFromHash( hash: string ): View {
	const key = hash.replace( /^#/, '' ).split( '/' )[ 0 ];
	const old: Record< string, View > = {
		owner: 'settings',
		shop: 'settings',
		records: 'documents',
	};
	if ( old[ key ] ) {
		return old[ key ];
	}
	return ( VIEWS as string[] ).includes( key ) ? ( key as View ) : 'overview';
}

export interface Toast {
	status: 'success' | 'error' | 'info' | 'warning';
	text: string;
}

 
export interface ViewProps {
	config: PrivacyAdminConfig;
	state: PrivacyState;
	 
	setState: (
		state: PrivacyState | ( ( prev: PrivacyState ) => PrivacyState )
	) => void;
	notify: ( toast: Toast ) => void;
	go: ( view: View ) => void;
}







export function wizardLabel(
	state: Pick< PrivacyState, 'wizard' | 'progress' >
): string {
	if ( state.wizard ) {
		return __( 'Review the guided procedure', 'blubiq' );
	}
	
	return state.progress?.completed?.length || state.progress?.step
		? __( 'End the procedure', 'blubiq' )
		: __( 'Setup wizard', 'blubiq' );
}

export function PrivacyApp( { config }: { config: PrivacyAdminConfig } ) {
	const [ state, setState ] = useState< PrivacyState >( config.state );
	const [ view, setView ] = useState< View >( () =>
		viewFromHash( window.location.hash )
	);
	const [ toast, setToast ] = useState< Toast | null >( null );
	const [ wizard, setWizard ] = useState( () =>
		wizardOpensAlone( config.state )
	);

	useEffect( () => {
		const onHash = () => setView( viewFromHash( window.location.hash ) );
		window.addEventListener( 'hashchange', onHash );
		return () => window.removeEventListener( 'hashchange', onHash );
	}, [] );

	
	useEffect( () => {
		if ( ! toast || toast.status === 'error' ) {
			return;
		}
		const timer = window.setTimeout( () => setToast( null ), 5000 );
		return () => window.clearTimeout( timer );
	}, [ toast ] );

	const go = useCallback(
		( next: View ) => {
			const move = () => {
				setView( next );
				window.history.replaceState( null, '', `#${ next }` );
				window.scrollTo( { top: 0 } );
			};
			
			if ( next !== view ) {
				guardMove( move );
				return;
			}
			move();
		},
		[ view ]
	);

	const props: ViewProps = {
		config,
		state,
		setState,
		notify: setToast,
		go,
	};

	if ( wizard ) {
		return (
			<Wizard
				{ ...props }
				onClose={ ( next ) => {
					setWizard( false );
					go( next ?? 'overview' );
				} }
			/>
		);
	}

	return (
		<PrivacyPageView
			{ ...props }
			view={ view }
			toast={ toast }
			onToastClose={ () => setToast( null ) }
			onWizard={ () => {
				
				void privacyApi.wizard( { closed: false } ).catch( () => {} );
				setWizard( true );
			} }
		/>
	);
}

 
const ENTER_TIME = 2000;








export function useEntering( view: View ): boolean {
	const [ entering, setEntering ] = useState( true );
	const [ opened, setOpened ] = useState( view );
	
	
	if ( opened !== view ) {
		setOpened( view );
		setEntering( true );
	}
	useEffect( () => {
		if ( ! entering ) {
			return;
		}
		const timer = window.setTimeout(
			() => setEntering( false ),
			ENTER_TIME
		);
		return () => window.clearTimeout( timer );
	}, [ entering, view ] );
	return entering;
}













function PrivacyPageView( {
	view,
	toast,
	onToastClose,
	onWizard,
	...props
}: ViewProps & {
	view: View;
	toast: Toast | null;
	onToastClose: () => void;
	onWizard: () => void;
} ) {
	const unsaved = useUnsavedChanges();
	const { state, go } = props;
	const problems = state.checks.filter(
		( check ) => check.status === 'error'
	).length;
	const items: { view: View; label: string; icon: string }[] = [
		{
			view: 'overview',
			label: __( 'Overview', 'blubiq' ),
			icon: 'layout-grid',
		},
		{
			view: 'services',
			label: __( 'Services and cookies', 'blubiq' ),
			icon: 'cookie',
		},
		{ view: 'banner', label: __( 'Banner', 'blubiq' ), icon: 'shield' },
		{ view: 'documents', label: __( 'Documents', 'blubiq' ), icon: 'file' },
		{
			view: 'accessibility',
			label: __( 'Accessibility', 'blubiq' ),
			icon: 'accessibility',
		},
		{
			view: 'consents',
			label: __( 'Consents', 'blubiq' ),
			icon: 'checklist',
		},
		{ view: 'requests', label: __( 'Requests', 'blubiq' ), icon: 'inbox' },
		{
			view: 'settings',
			label: __( 'Controller and shop', 'blubiq' ),
			icon: 'building',
		},
	];
	const navCollapse = useNavCollapse();
	const [ navRef, navBox ] = useSlider< HTMLDivElement >( [
		view,
		items.length,
		problems,
	] );
	const entering = useEntering( view );

	return (
		<div className="zz-stats zz-pv">
			<PageHeadBadges>
				<PageHeadBadge tone={ state.consent.active ? 'ok' : 'off' }>
					{ state.consent.active
						? __( 'Banner on', 'blubiq' )
						: __( 'Banner off', 'blubiq' ) }
				</PageHeadBadge>
				<Button
					variant="secondary"
					className="zz-pv-wizard-button"
					icon={ <PIcon name="wand" size={ 16 } /> }
					onClick={ onWizard }
				>
					{ wizardLabel( state ) }
				</Button>
			</PageHeadBadges>
			<div className={ `zz-px__layout ${ navCollapse.className }` }>
				<nav
					id="zz-pv-nav"
					ref={ navCollapse.navRef }
					className="zz-px-nav zz-cache-nav zz-navc__nav"
					aria-label={ __( 'bqLegal sections', 'blubiq' ) }
				>
					<NavToggle { ...navCollapse } controls="zz-pv-nav" />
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
								<PIcon name={ item.icon } size={ 18 } />
								<span className="zz-navc__label">
									{ item.label }
								</span>
								<NavChanges
									show={ unsaved && view === item.view }
								/>
								{ 'overview' === item.view && problems > 0 && (
									<span
										className="zz-admin-nav__badge zz-navc__badge"
										title={ __(
											'Checks to fix',
											'blubiq'
										) }
									>
										{ problems }
									</span>
								) }
							</button>
						) ) }
					</div>
				</nav>
				<main className="zz-px__main">
					{ toast && (
						<Notice
							status={ toast.status }
							onRemove={ onToastClose }
							className="zz-pv-toast"
						>
							{ toast.text }
						</Notice>
					) }
					{ 




 }
					<div
						className={ `zz-pv-view${
							entering ? ' is-entering' : ''
						}` }
						key={ view }
					>
						{ view === 'overview' && <Overview { ...props } /> }
						{ view === 'services' && <ServicesView { ...props } /> }
						{ view === 'banner' && <BannerView { ...props } /> }
						{ view === 'documents' && (
							<DocumentsView { ...props } />
						) }
						{ view === 'accessibility' && (
							<AccessibilityView { ...props } />
						) }
						{   }
						{ view === 'consents' && (
							<ProSlot
								name="privacy.consents"
								{ ...props }
								locks={ window.blubiqPrivacyAdmin?.locks }
								fallback={
									<section className="zz-stats-card">
										<ModuleProLock
											locks={
												window.blubiqPrivacyAdmin?.locks
											}
											feature="legal_consents"
											title={ __(
												'Consent log',
												'blubiq'
											) }
											text={ __(
												'Visitors’ choices in the banner are also being recorded now, as proof of consent: with the plan you can search them, see the charts and export them to CSV.',
												'blubiq'
											) }
										/>
									</section>
								}
							/>
						) }
						{ view === 'requests' && <RequestsView { ...props } /> }
						{ view === 'settings' && <SettingsView { ...props } /> }
					</div>
				</main>
			</div>
		</div>
	);
}

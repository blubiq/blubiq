








import { PageHeadBadge, PageHeadBadges } from '../ui/PageHeadTools';
import { useCallback, useEffect, useRef, useState } from 'react';
import { __ } from '../i18n';
import { Button, Notice } from '@wordpress/components';
import { Icon } from '../ui/Icon';
import { SliderMark, useSlider } from '../ui/motion';
import { NavToggle, useNavCollapse } from '../ui/NavCollapse';
import { FloatingSaveBar, type SaveBarResult } from '../ui/SaveBar';
import { Tabs } from '../ui/controls';
import { commentsApi, errorMessage } from './api';
import { changed, routeFromHash, type View } from './chart';
import { Overview } from './Overview';
import { useLeaveGuard } from '../ui/useLeaveGuard';
import { guardMove, NavChanges, useUnsavedChanges } from '../ui/NavChanges';
import { AntispamView, AreaView, sectionItems } from './SettingsViews';
import type {
	AdminState,
	CommentSettings,
	CommentsAdminConfig,
	WordPressRules,
} from './types';

export type { View } from './chart';

export interface Toast {
	status: 'success' | 'error' | 'info' | 'warning';
	text: string;
}

export interface Form {
	settings: CommentSettings;
	wordpress: WordPressRules;
	 
	agreement: string;
}

 
export interface ViewProps {
	config: CommentsAdminConfig;
	state: AdminState;
	setState: ( state: AdminState ) => void;
	notify: ( toast: Toast ) => void;
	go: ( view: View, section?: string ) => void;
	form: Form;
	setForm: ( form: Form ) => void;
	 
	section: string;
}

const formOf = ( state: AdminState ): Form => ( {
	settings: state.settings,
	wordpress: state.wordpress,
	agreement: '',
} );

export function CommentsApp( { config }: { config: CommentsAdminConfig } ) {
	const [ state, setState ] = useState< AdminState >( config.state );
	const [ form, setForm ] = useState< Form >( () => formOf( config.state ) );
	const [ route, setRoute ] = useState( () =>
		routeFromHash( window.location.hash )
	);
	const [ toast, setToast ] = useState< Toast | null >( null );
	const [ saving, setSaving ] = useState( false );
	const [ result, setResult ] = useState< SaveBarResult | null >( null );
	const dirty = changed( form, formOf( state ) );
	const { view, section } = route;
	const [ navRef, navBox ] = useSlider< HTMLDivElement >( [ view, section ] );
	const navCollapse = useNavCollapse();

	useEffect( () => {
		const onHash = () => setRoute( routeFromHash( window.location.hash ) );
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

	useLeaveGuard( dirty );

	
	const saved = useRef( state );
	saved.current = state;
	const here = useRef( route );
	here.current = route;
	const unsaved = useUnsavedChanges();

	const go = useCallback( ( next: View, part = '' ) => {
		const target = routeFromHash(
			`#${ next }${ part ? `/${ part }` : '' }`
		);
		const move = ( reset: boolean ) => {
			
			if ( reset ) {
				setForm( formOf( saved.current ) );
			}
			setRoute( target );
			window.history.replaceState(
				null,
				'',
				`#${ target.view }${ part ? `/${ target.section }` : '' }`
			);
			window.scrollTo( { top: 0 } );
		};
		
		if (
			target.view !== here.current.view ||
			target.section !== here.current.section
		) {
			guardMove( () => move( true ) );
			return;
		}
		move( false );
	}, [] );

	const save = async () => {
		setSaving( true );
		setResult( null );
		try {
			const next = await commentsApi.save(
				form.settings,
				form.wordpress,
				form.agreement
			);
			const merged = { ...state, ...next };
			setState( merged );
			setForm( formOf( merged ) );
			setResult( {
				status: 'success',
				messages: [ __( 'Settings saved.', 'blubiq' ) ],
			} );
		} catch ( error ) {
			setResult( {
				status: 'error',
				messages: [
					errorMessage( error, __( 'Unsaved settings.', 'blubiq' ) ),
				],
			} );
		}
		setSaving( false );
	};

	const props: ViewProps = {
		config,
		state,
		setState,
		notify: setToast,
		go,
		form,
		setForm,
		section,
	};
	const active = state.settings.antispam.enabled;
	const items = view === 'overview' ? [] : sectionItems( view );

	return (
		<div className="zz-cm">
			<PageHeadBadges>
				<PageHeadBadge tone={ active ? 'ok' : 'off' }>
					{ active
						? __( 'Antispam on', 'blubiq' )
						: __( 'Antispam off', 'blubiq' ) }
				</PageHeadBadge>
				<Button variant="secondary" href={ config.urls.moderate }>
					{ __( 'Moderate comments', 'blubiq' ) }
				</Button>
			</PageHeadBadges>
			<nav
				className="zz-cm__nav"
				aria-label={ __( 'Sections', 'blubiq' ) }
			>
				<Tabs
					tabs={ [
						[ 'overview', __( 'Overview', 'blubiq' ) ],
						[ 'area', __( 'Comments area', 'blubiq' ) ],
						[ 'antispam', __( 'Antispam management', 'blubiq' ) ],
					] }
					value={ view }
					onChange={ ( next ) => go( next ) }
					label={ __( 'Comments and Antispam', 'blubiq' ) }
				/>
			</nav>
			{ toast && (
				<Notice
					status={ toast.status }
					onRemove={ () => setToast( null ) }
					className="zz-cm__toast"
				>
					{ toast.text }
				</Notice>
			) }
			<div className="zz-cm__view" key={ view }>
				{ view === 'overview' && <Overview { ...props } /> }
				{ view !== 'overview' && (
					<div
						className={ `zz-cm__layout ${ navCollapse.className }` }
					>
						<nav
							id="zz-cm-nav"
							ref={ navCollapse.navRef }
							className="zz-cm-nav zz-navc__nav"
							aria-label={
								view === 'area'
									? __( 'Comments area sections', 'blubiq' )
									: __( 'Antispam sections', 'blubiq' )
							}
						>
							<NavToggle
								{ ...navCollapse }
								controls="zz-cm-nav"
							/>
							<div ref={ navRef } className="zz-cm-nav__list">
								<SliderMark
									box={ navBox }
									className="zz-cm-nav__mark"
								/>
								{ items.map( ( item ) => (
									<button
										key={ item.key }
										type="button"
										className="zz-cm-nav__item zz-navc__item"
										aria-current={
											section === item.key
												? 'page'
												: undefined
										}
										onClick={ () => go( view, item.key ) }
									>
										<Icon name={ item.icon } size={ 18 } />
										<span className="zz-navc__label">
											{ item.label }
										</span>
										<NavChanges
											show={
												unsaved && section === item.key
											}
										/>
									</button>
								) ) }
							</div>
						</nav>
						<main
							className="zz-cm__main zz-view-in"
							key={ section }
						>
							{ view === 'area' && <AreaView { ...props } /> }
							{ view === 'antispam' && (
								<AntispamView { ...props } />
							) }
						</main>
					</div>
				) }
			</div>
			<FloatingSaveBar
				dirty={ dirty }
				busy={ saving }
				result={ result }
				onSave={ save }
				onReset={ () => setForm( formOf( state ) ) }
			/>
		</div>
	);
}

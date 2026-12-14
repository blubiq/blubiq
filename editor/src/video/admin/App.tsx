












import { useCallback, useEffect, useState } from 'react';
import { Button } from '@wordpress/components';
import { __, sprintf } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { SliderMark, useSlider } from '../../ui/motion';
import { NavToggle, useNavCollapse } from '../../ui/NavCollapse';
import { Skeleton } from '../../ui/Loader';
import { FloatingSaveBar, type SaveBarResult } from '../../ui/SaveBar';
import { Toast, useToast } from '../../ui/Toast';
import { Card } from '../../pixels/admin/ui';
import { errorText, videoApi } from './api';
import { ConnectionView } from './ConnectionView';
import { UsageView } from './UsageView';
import { lockedPages } from './locked';
import { ProLocked } from './ProLocked';
import {
	draftFrom,
	isDirty,
	isPlayerDirty,
	missingFields,
	viewFromHash,
	type Draft,
} from './draft';
import { adminKit } from './kit';
import { LibraryView } from './LibraryView';
import { PlayerView } from './PlayerView';
import { useSections } from './sections';
import type {
	PlayerSettings,
	SettingsResponse,
	Video,
	VideoAdminConfig,
	View,
} from './types';
import { useUploads } from './useUploads';

 
const extraViews = (): string[] =>
	( window.bqVideoAdminSections ?? [] )
		.filter( ( section ) => 'page' === section.tab )
		.map( ( section ) => section.key );

export function VideoApp( { config }: { config: VideoAdminConfig } ) {
	const [ data, setData ] = useState< SettingsResponse | null >( null );
	const [ draft, setDraft ] = useState< Draft | null >( null );
	const [ player, setPlayer ] = useState< PlayerSettings | null >( null );
	const [ playerDraft, setPlayerDraft ] = useState< PlayerSettings | null >(
		null
	);
	const [ view, setView ] = useState< View | null >( null );
	const [ loadError, setLoadError ] = useState( '' );
	const [ busy, setBusy ] = useState( false );
	const [ result, setResult ] = useState< SaveBarResult | null >( null );
	const [ refresh, setRefresh ] = useState( 0 );
	const [ toast, notify, closeToast ] = useToast();
	
	const pages = useSections( 'page' ).filter(
		( page ) =>
			/^[a-z0-9-]+$/.test( page.key ) &&
			! [ 'library', 'player', 'usage', 'connection' ].includes(
				page.key
			) &&
			'string' === typeof page.label
	);
	
	const locked = lockedPages(
		!! config.pro,
		pages.map( ( page ) => page.key )
	);
	const pageKeys = [ ...pages, ...locked ]
		.map( ( page ) => page.key )
		.join( ',' );
	
	const navCollapse = useNavCollapse();
	const [ navRef, navBox ] = useSlider< HTMLDivElement >( [
		view,
		pageKeys,
		
		!! ( data && draft && player && playerDraft ),
	] );

	
	const onUploaded = useCallback(
		( video: Video ) => {
			setRefresh( ( value ) => value + 1 );
			notify(
				sprintf(
					/* translators: %s: Title or file name. */
					__(
						'“%s” is uploaded: it is queued for transcoding.',
						'blubiq'
					),
					video.title || video.fileName
				)
			);
		},
		[ notify ]
	);
	
	const methodOf = useCallback(
		( provider?: string ) => {
			const id = provider || data?.settings.provider || '';
			return (
				data?.providers.find( ( item ) => item.id === id )?.upload ??
				'parts'
			);
		},
		[ data ]
	);
	const uploads = useUploads( { onDone: onUploaded, methodOf } );

	const load = useCallback( () => {
		setLoadError( '' );
		Promise.all( [ videoApi.settings(), videoApi.player() ] )
			.then( ( [ next, playerSettings ] ) => {
				
				if ( 'service' === next.settings.provider ) {
					videoApi.service().catch( () => undefined );
				}
				setData( next );
				setDraft( draftFrom( next.settings ) );
				setPlayer( playerSettings.settings );
				setPlayerDraft( playerSettings.settings );
				
				setView(
					( current ) =>
						current ??
						viewFromHash( window.location.hash, extraViews() ) ??
						( next.settings.provider ? 'library' : 'connection' )
				);
			} )
			.catch( ( error ) =>
				setLoadError(
					errorText(
						error,
						__( 'The settings did not load.', 'blubiq' )
					)
				)
			);
	}, [] );

	useEffect( () => {
		load();
	}, [ load ] );

	
	useEffect( () => {
		const extra = pageKeys ? pageKeys.split( ',' ) : [];
		const follow = () => {
			const next = viewFromHash( window.location.hash, extra );
			if ( next ) {
				setView( next );
			}
		};
		
		follow();
		window.addEventListener( 'hashchange', follow );
		return () => window.removeEventListener( 'hashchange', follow );
	}, [ pageKeys ] );

	const go = useCallback( ( next: View ) => {
		window.history.replaceState( null, '', `#${ next }` );
		setView( next );
	}, [] );

	if ( loadError ) {
		return (
			<div className="zz-px bqvideo">
				<Card
					className="bqvideo-error"
					title={ __( 'The page did not load', 'blubiq' ) }
					sub={ loadError }
					actions={
						<Button
							variant="secondary"
							onClick={ load }
							icon={ <Icon name="refresh" /> }
						>
							{ __( 'Try again', 'blubiq' ) }
						</Button>
					}
				/>
			</div>
		);
	}

	if ( ! data || ! draft || ! player || ! playerDraft || ! view ) {
		return (
			<div className="zz-px bqvideo">
				<Skeleton shape="cards" count={ 6 } />
			</div>
		);
	}

	
	const setPlayerKey = ( key: string, value: unknown ) =>
		setPlayerDraft( ( current ) => ( {
			...( current ?? {} ),
			[ key ]: value,
		} ) );

	const connectionDirty = isDirty( draft, data.settings );
	const playerDirty = isPlayerDirty( playerDraft, player );
	const dirty = connectionDirty || playerDirty;

	const save = async () => {
		setBusy( true );
		setResult( null );
		try {
			let status: SaveBarResult[ 'status' ] = 'success';
			const messages: string[] = [];
			if ( connectionDirty ) {
				const next = await videoApi.save( draft );
				setData( next );
				setDraft( draftFrom( next.settings ) );
				const provider = next.providers.find(
					( p ) => p.id === next.settings.provider
				);
				const missing = provider
					? missingFields( provider, next.settings )
					: [];
				if ( provider && missing.length ) {
					status = 'warning';
					messages.push(
						sprintf(
							/* translators: 1: Provider, 2: Missing fields. */
							__(
								'Saved, but to use %1$s the following are missing: %2$s.',
								'blubiq'
							),
							provider.label,
							missing.join( ', ' )
						)
					);
				} else {
					messages.push( __( 'Connection saved.', 'blubiq' ) );
				}
			}
			if ( playerDirty ) {
				const next = await videoApi.savePlayer( playerDraft );
				setPlayer( next.settings );
				setPlayerDraft( next.settings );
				messages.push( __( 'Player settings saved.', 'blubiq' ) );
			}
			setResult( { status, messages } );
		} catch ( error ) {
			setResult( {
				status: 'error',
				messages: [
					errorText(
						error,
						__( 'Could not save: try again.', 'blubiq' )
					),
				],
			} );
		} finally {
			setBusy( false );
		}
	};

	const items: [ View, string, string ][] = [
		[ 'library', __( 'Library', 'blubiq' ), 'play' ],
		...pages.map( ( page ): [ View, string, string ] => [
			page.key,
			page.label,
			page.icon ?? 'chart',
		] ),
		[ 'player', __( 'Player', 'blubiq' ), 'settings' ],
		
		...( 'service' === data.settings.provider
			? [
					[ 'usage', __( 'Usage', 'blubiq' ), 'chart' ] as [
						View,
						string,
						string,
					],
				]
			: [] ),
		[ 'connection', __( 'Connection', 'blubiq' ), 'link' ],
	];
	
	items.splice(
		1,
		0,
		...locked.map( ( page ): [ View, string, string ] => [
			page.key,
			page.label,
			page.icon,
		] )
	);
	const isLocked = new Set( locked.map( ( page ) => page.key ) );

	return (
		<div className="zz-px bqvideo">
			<div className={ `zz-px__layout ${ navCollapse.className }` }>
				<nav
					id="bqvideo-nav"
					ref={ navCollapse.navRef }
					className="zz-px-nav bqvideo-nav zz-navc__nav"
					aria-label={ __( 'bqVideo sections', 'blubiq' ) }
				>
					<NavToggle { ...navCollapse } controls="bqvideo-nav" />
					<div ref={ navRef } className="bqvideo-nav__list">
						<SliderMark
							box={ navBox }
							className="bqvideo-nav__mark"
						/>
						{ items.map( ( [ key, label, icon ] ) => (
							<button
								key={ key }
								type="button"
								className="zz-px-nav__item zz-navc__item"
								aria-current={
									view === key ? 'page' : undefined
								}
								onClick={ () => go( key ) }
							>
								<Icon name={ icon } size={ 18 } />
								<span className="zz-navc__label">
									{ label }
								</span>
								{ isLocked.has( key ) && (
									<span className="bqvideo-nav__lock">
										<Icon name="lock" size={ 14 } />
										<span className="screen-reader-text">
											{ __(
												'bqVideo Pro feature',
												'blubiq'
											) }
										</span>
									</span>
								) }
							</button>
						) ) }
					</div>
				</nav>
				<main className="zz-px__main">
					{   }
					<div className="zz-view-in" key={ view }>
						{ 'library' === view && (
							<LibraryView
								hasProvider={ '' !== data.settings.provider }
								onConnect={ () => go( 'connection' ) }
								uploads={ uploads }
								refresh={ refresh }
								notify={ notify }
							/>
						) }
						{ 'player' === view && (
							<PlayerView
								config={ config }
								settings={ playerDraft }
								onChange={ setPlayerKey }
							/>
						) }
						{ pages.map(
							( { key, Component } ) =>
								key === view && (
									<Component
										key={ key }
										config={ config }
										ui={ adminKit }
										notify={ notify }
										go={ go }
										player={ {
											settings: playerDraft,
											onChange: setPlayerKey,
										} }
									/>
								)
						) }
						{ locked.map(
							( page ) =>
								page.key === view && (
									<ProLocked
										key={ page.key }
										page={ page }
										url={ config.proUrl ?? '' }
										message={ config.proMessage ?? '' }
									/>
								)
						) }
						{ 'usage' === view && <UsageView /> }
						{ 'connection' === view && (
							<ConnectionView
								config={ config }
								providers={ data.providers }
								settings={ data.settings }
								draft={ draft }
								onDraft={ setDraft }
							/>
						) }
					</div>
				</main>
			</div>
			<FloatingSaveBar
				dirty={ dirty }
				busy={ busy }
				result={ result }
				onSave={ () => void save() }
				onReset={ () => {
					setDraft( draftFrom( data.settings ) );
					setPlayerDraft( player );
				} }
			/>
			<Toast toast={ toast } onClose={ closeToast } />
		</div>
	);
}










import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { __, sprintf, _x } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { SliderMark, useSlider } from '../../ui/motion';
import { NavToggle, useNavCollapse } from '../../ui/NavCollapse';
import { PageHeadBadge, PageHeadBadges } from '../../ui/PageHeadTools';
import { Toast, useToast } from '../../ui/Toast';
import { guardMove, NavChanges, useUnsavedChanges } from '../../ui/NavChanges';
import { useLeaveGuard } from '../../ui/useLeaveGuard';
import { backupApi } from './api';
import { dateTime } from './format';
import { BackupContext, type BackupData } from './context';
import { CloudNotice } from './CloudUsage';
import { DestinationsView } from './DestinationsView';
import { LogView } from './LogView';
import { Overview } from './Overview';
import { BackupLock, JobPanel } from './parts';
import { ProSlot } from '../../proSlots';
import { RestoreView } from './RestoreView';
import { ScheduleView } from './ScheduleView';
import { SetsView } from './SetsView';
import { SettingsView } from './SettingsView';
import { StagingView } from './StagingView';
import { JobContext, useJobRunner } from './useJob';
import type {
	BackupAdminConfig,
	BackupJob,
	BackupSet,
	BackupSettings,
	BackupStatus,
	CloudState,
	View,
} from './types';

const VIEWS: View[] = [
	'overview',
	'sets',
	'restore',
	'schedule',
	'destinations',
	'staging',
	'replace',
	'settings',
	'log',
	'activity',
];

 
const POLL_MS = 60000;






export function routeFromHash( hash: string ): { view: View; arg: string } {
	const [ head, ...rest ] = hash.replace( /^#/, '' ).split( '/' );
	const view = head as View;
	return VIEWS.includes( view )
		? { view, arg: decodeURIComponent( rest.join( '/' ) ) }
		: { view: 'overview', arg: '' };
}






function finishText( job: BackupJob ): string {
	if ( job.status === 'error' ) {
		return (
			job.error ||
			__(
				'The job stopped because of an error: check the log.',
				'blubiq'
			)
		);
	}
	if ( job.status === 'stopped' ) {
		return __( 'Job stopped.', 'blubiq' );
	}
	return (
		{
			backup: __( 'Backup done.', 'blubiq' ),
			send: _x(
				'Backup sent to the storage.',
				'backup app message',
				'blubiq'
			),
			fetch: __(
				'Backup downloaded to the server: it’s now in the list.',
				'blubiq'
			),
			restore: __( 'Restore finished.', 'blubiq' ),
			import: __( 'File read: the backup is in the list.', 'blubiq' ),
			push: __( 'Backup sent to the other site.', 'blubiq' ),
			verify: __( 'Restore test finished.', 'blubiq' ),
			pick: __( 'Backup files ready.', 'blubiq' ),
			staging: __( 'Staging copy ready.', 'blubiq' ),
			publish: __( 'Staging copy published to the site.', 'blubiq' ),
			replace: __( 'Search and replace finished.', 'blubiq' ),
			recover: __( 'Backup pages ready to recover.', 'blubiq' ),
			replay: __( 'Real-time orders put back on the site.', 'blubiq' ),
		}[ job.type ] ?? __( 'Done.', 'blubiq' )
	);
}










function HeadStatus( {
	status,
	timezone,
}: {
	status: BackupStatus;
	timezone: string;
} ) {
	const { last, job } = status;
	const failed =
		!! job &&
		job.type === 'backup' &&
		job.status === 'error' &&
		( ! last || job.started > last.created );
	let badge = (
		<PageHeadBadge
			tone="warning"
			tip={ __(
				'There’s no site backup yet: make one now from the Overview.',
				'blubiq'
			) }
		>
			{ __( 'No backups', 'blubiq' ) }
		</PageHeadBadge>
	);
	if ( failed ) {
		badge = (
			<PageHeadBadge
				tone="error"
				tip={ __(
					'The last backup stopped: the log says why.',
					'blubiq'
				) }
			>
				{ __( 'Last backup failed', 'blubiq' ) }
			</PageHeadBadge>
		);
	} else if ( last ) {
		const old = Date.now() / 1000 - last.created > 7 * 86400;
		badge = (
			<PageHeadBadge
				tone={ old ? 'warning' : 'ok' }
				tip={
					old
						? __(
								'The last backup is more than a week old: you should schedule them.',
								'blubiq'
							)
						: undefined
				}
			>
				{ sprintf(
					/* translators: %s: Date and time of the last successful backup. */
					__( 'Last backup on %s', 'blubiq' ),
					dateTime( last.created, timezone )
				) }
			</PageHeadBadge>
		);
	}
	return <PageHeadBadges>{ badge }</PageHeadBadges>;
}

export function BackupApp( { config }: { config: BackupAdminConfig } ) {
	const [ status, setStatus ] = useState< BackupStatus >( config.status );
	const [ settings, setSettings ] = useState< BackupSettings >(
		config.settings
	);
	const [ sets, setSets ] = useState< BackupSet[] | null >( null );
	const [ route, setRoute ] = useState( () =>
		routeFromHash( window.location.hash )
	);
	const [ dirty, setDirty ] = useState( false );
	const [ toast, notify, closeToast ] = useToast();
	const refreshRef = useRef< () => Promise< void > >( async () => undefined );

	const onFinish = useCallback(
		( job: BackupJob ) => {
			notify(
				finishText( job ),
				job.status === 'done' ? 'success' : 'error'
			);
			void refreshRef.current();
		},
		[ notify ]
	);
	const jobs = useJobRunner( config.status.job, onFinish );
	const { adopt } = jobs;

	const loadSets = useCallback( async () => {
		try {
			const response = await backupApi.sets();
			setSets( response.sets );
		} catch {
			setSets( ( current ) => current ?? [] );
		}
	}, [] );

	const refresh = useCallback( async () => {
		try {
			const next = await backupApi.status();
			setStatus( next );
			adopt( next.job );
		} catch {
			
		}
		await loadSets();
	}, [ adopt, loadSets ] );
	refreshRef.current = refresh;

	
	useEffect( () => {
		void loadSets();
	}, [ loadSets ] );

	
	const [ cloud, setCloud ] = useState< CloudState | null >( null );
	useEffect( () => {
		backupApi
			.cloud( true )
			.then( setCloud )
			.catch( () => setCloud( null ) );
	}, [] );

	
	const running = jobs.running;
	useEffect( () => {
		if ( running ) {
			return undefined;
		}
		const timer = window.setInterval( () => {
			if ( document.visibilityState === 'visible' ) {
				void refresh();
			}
		}, POLL_MS );
		return () => window.clearInterval( timer );
	}, [ running, refresh ] );

	const unsaved = useUnsavedChanges();
	const go = useCallback(
		( next: View, arg = '' ) => {
			const move = () => {
				setDirty( false );
				setRoute( { view: next, arg } );
				window.history.replaceState(
					null,
					'',
					`#${ next }${ arg ? `/${ encodeURIComponent( arg ) }` : '' }`
				);
			};
			
			if ( next !== route.view ) {
				guardMove( move, dirty );
				return;
			}
			move();
		},
		[ dirty, route.view ]
	);

	useLeaveGuard( dirty );

	
	useEffect( () => {
		const follow = () => {
			setDirty( false );
			setRoute( routeFromHash( window.location.hash ) );
		};
		window.addEventListener( 'hashchange', follow );
		return () => window.removeEventListener( 'hashchange', follow );
	}, [] );

	const onDirty = useCallback( ( value: boolean ) => setDirty( value ), [] );

	const data = useMemo< BackupData >(
		() => ( {
			config,
			status,
			settings,
			sets,
			refresh,
			onSettings: setSettings,
			go,
			notify,
			cloud,
		} ),
		[ config, status, settings, sets, refresh, go, notify, cloud ]
	);

	const items: { view: View; label: string; icon: string }[] = [
		{
			view: 'overview',
			label: __( 'Overview', 'blubiq' ),
			icon: 'layout-grid',
		},
		{ view: 'sets', label: __( 'Backup', 'blubiq' ), icon: 'layers' },
		{
			view: 'restore',
			label: __( 'Restore and migrate', 'blubiq' ),
			icon: 'rotate-ccw-clock',
		},
		{
			view: 'schedule',
			label: __( 'Schedule', 'blubiq' ),
			icon: 'calendar-clock',
		},
		{
			view: 'destinations',
			label: __( 'Destinations', 'blubiq' ),
			icon: 'send',
		},
		{
			view: 'staging',
			label: __( 'Staging copy', 'blubiq' ),
			icon: 'copy',
		},
		{
			view: 'replace',
			label: __( 'Search and replace', 'blubiq' ),
			icon: 'search',
		},
		{
			view: 'settings',
			label: __( 'Settings', 'blubiq' ),
			icon: 'settings',
		},
		{
			view: 'activity',
			label: __( 'Activity', 'blubiq' ),
			icon: 'calendar-clock',
		},
		{ view: 'log', label: __( 'Log', 'blubiq' ), icon: 'file-text' },
	];
	const navCollapse = useNavCollapse();
	const view = route.view;
	const [ navRef, navBox ] = useSlider< HTMLDivElement >( [
		view,
		items.length,
	] );

	return (
		<BackupContext.Provider value={ data }>
			<JobContext.Provider value={ jobs }>
				<div className="zz-px zz-bk">
					<HeadStatus
						status={ status }
						timezone={ config.timezone }
					/>
					<div
						className={ `zz-px__layout ${ navCollapse.className }` }
					>
						<nav
							id="zz-bk-nav"
							ref={ navCollapse.navRef }
							className="zz-px-nav zz-cache-nav zz-navc__nav"
							aria-label={ __( 'bqBackup sections', 'blubiq' ) }
						>
							<NavToggle
								{ ...navCollapse }
								controls="zz-bk-nav"
							/>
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
											view === item.view
												? 'page'
												: undefined
										}
										onClick={ () => go( item.view ) }
									>
										<Icon name={ item.icon } size={ 18 } />
										<span className="zz-navc__label">
											{ item.label }
										</span>
										<NavChanges
											show={
												unsaved && view === item.view
											}
										/>
									</button>
								) ) }
							</div>
						</nav>
						{   }
						<main
							className="zz-px__main zz-view-in"
							key={ `${ view }/${ route.arg }` }
						>
							<CloudNotice />
							{   }
							{ view !== 'restore' && view !== 'overview' && (
								<JobPanel />
							) }
							{ view === 'overview' && <Overview /> }
							{ view === 'sets' && <SetsView /> }
							{ view === 'restore' && (
								<RestoreView initialSet={ route.arg } />
							) }
							{ view === 'schedule' && (
								<ScheduleView onDirty={ onDirty } />
							) }
							{ view === 'destinations' && <DestinationsView /> }
							{ view === 'staging' && <StagingView /> }
							{   }
							{ view === 'replace' && (
								<ProSlot
									name="backup.replace"
									fallback={
										<div className="zz-px-view">
											<BackupLock
												feature="replace"
												title={ __(
													'Search and replace in the database',
													'blubiq'
												) }
												text={ __(
													'Changes a text across the whole database (an old address, a name, an email) and keeps the data of plugins, themes and pages valid.',
													'blubiq'
												) }
											/>
										</div>
									}
								/>
							) }
							{ view === 'settings' && (
								<SettingsView onDirty={ onDirty } />
							) }
							{ view === 'log' && <LogView set={ route.arg } /> }
							{ view === 'activity' && (
								<ProSlot
									name="backup.activity"
									fallback={
										<div className="zz-px-view">
											<BackupLock
												feature="activity"
												title={ __(
													'Activity log',
													'blubiq'
												) }
												text={ __(
													'What changed on the site, day by day, with the backup to go back to before each change.',
													'blubiq'
												) }
											/>
										</div>
									}
								/>
							) }
						</main>
					</div>
					<Toast toast={ toast } onClose={ closeToast } />
				</div>
			</JobContext.Provider>
		</BackupContext.Provider>
	);
}

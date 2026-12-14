





import { useEffect, useState } from 'react';
import { Button, Notice, TextControl } from '@wordpress/components';
import { __, sprintf, _x } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { InfoTip, InfoToggle } from '../../ui/InfoTip';
import { confirmMessage } from '../../ui/confirm';
import { Card, Pill, type DotTone } from '../../pixels/admin/ui';
import { errorText } from '../../security/admin/api';
import { backupApi } from './api';
import { useBackup } from './context';
import {
	ago,
	bytes,
	dateTime,
	DEFAULT_PARTS,
	filesCount,
	FILE_PARTS,
	frequencyLabel,
	number,
	PARTS,
	setTypeLabel,
	timeLeft,
	type Tone,
} from './format';
import {
	ActionButton,
	CronHelp,
	DestinationsPicker,
	JobPanel,
	PartBadges,
	PartsPicker,
	WhereList,
} from './parts';
import { CloudUsageCard } from './CloudUsage';
import { busyReason, useJob } from './useJob';
import type { Estimate, Part } from './types';
import { Skeleton } from '../../ui/Loader';

 
const OLD_DAYS = 7;











function Kpi( {
	icon,
	label,
	value,
	note,
	tone = 'off',
}: {
	icon: string;
	label: string;
	value: string;
	note?: string;
	tone?: Tone;
} ) {
	return (
		<div className={ `zz-bk-kpi is-${ tone }` }>
			<span className="zz-bk-kpi__label">
				<Icon name={ icon } size={ 16 } />
				{ label }
			</span>
			<strong className="zz-bk-kpi__value">{ value }</strong>
			{ note && <span className="zz-bk-kpi__note">{ note }</span> }
		</div>
	);
}

 
function Warnings() {
	const { status } = useBackup();
	const cron = status.cron.disabled || status.cron.late;
	return (
		<>
			{ status.multisite && (
				<Notice status="info" isDismissible={ false }>
					{ __(
						'Multisite network: each backup saves the whole network (all the sites, their tables and their media), and a restore puts it all back as it was.',
						'blubiq'
					) }
				</Notice>
			) }
			{ ! status.zip && (
				<Notice status="warning" isDismissible={ false }>
					{ __(
						'The PHP ZipArchive extension is missing on the server: without it, only the database is saved. Ask your host to enable it to save the files too.',
						'blubiq'
					) }
				</Notice>
			) }
			{ status.cron.late && (
				<Notice status="warning" isDismissible={ false }>
					{ __(
						'A scheduled backup is more than an hour late. WordPress only runs scheduled jobs when someone visits the site: set up the host’s real cron (how to do it is below).',
						'blubiq'
					) }
				</Notice>
			) }
			{ status.cron.disabled && ! status.cron.late && (
				<Notice status="info" isDismissible={ false }>
					{ __(
						'WP-Cron is turned off in wp-config.php (DISABLE_WP_CRON): scheduled backups only run if the host calls the site’s real cron.',
						'blubiq'
					) }
				</Notice>
			) }
			{ status.warnings.map( ( warning ) => (
				<Notice
					key={ warning }
					status="warning"
					isDismissible={ false }
				>
					{ warning }
				</Notice>
			) ) }
			{ cron && (
				<div className="zz-px-card zz-bk-cron">
					<CronHelp open={ status.cron.late } />
				</div>
			) }
		</>
	);
}

 
function UndoCard() {
	const { status, config, refresh, notify } = useBackup();
	const { running } = useJob();
	const undo = status.undo;
	if ( ! undo ) {
		return null;
	}
	const run = async () => {
		const ok = await confirmMessage(
			__(
				'Put the database back as it was before the last restore? Whatever changed in the database after the restore will be lost. Files stay as they are.',
				'blubiq'
			),
			{ confirmLabel: __( 'Undo the restore', 'blubiq' ) }
		);
		if ( ! ok ) {
			return;
		}
		try {
			const response = await backupApi.undo();
			notify( response.message, response.ok ? 'success' : 'error' );
		} catch ( error ) {
			notify(
				errorText(
					error,
					__( 'It couldn’t be undone: try again.', 'blubiq' )
				),
				'error'
			);
		}
		await refresh();
	};
	return (
		<Card
			className="zz-bk-undo"
			title={ __( 'Undo the last restore', 'blubiq' ) }
			sub={ sprintf(
				/* translators: 1: Date and time, 2: Time left (e.g. "12 hours"). */
				__(
					'The database tables from before the last restore are kept until %1$s (%2$s left). If something’s wrong, put them back: the database returns to how it was.',
					'blubiq'
				),
				dateTime( undo.until, config.timezone ),
				timeLeft( undo.until )
			) }
		>
			<div className="zz-px-actions">
				<ActionButton
					icon="undo"
					onClick={ run }
					reason={ running ? busyReason() : '' }
				>
					{ __( 'Undo the restore', 'blubiq' ) }
				</ActionButton>
			</div>
		</Card>
	);
}

 
function BackupNow() {
	const { status, settings } = useBackup();
	const control = useJob();
	const [ parts, setParts ] = useState< Part[] >( () =>
		status.zip ? DEFAULT_PARTS : [ 'database' ]
	);
	const [ destinations, setDestinations ] = useState< string[] >( [] );
	const [ onlyRemote, setOnlyRemote ] = useState( false );
	const [ label, setLabel ] = useState( '' );
	const [ incremental, setIncremental ] = useState( false );
	const [ phrase, setPhrase ] = useState( '' );
	const [ again, setAgain ] = useState( '' );
	const [ estimate, setEstimate ] = useState< Estimate | null >( null );
	const [ estimating, setEstimating ] = useState( false );
	const [ error, setError ] = useState( '' );
	const encrypt = settings.encryption.enabled;

	
	const key = parts.join();
	useEffect( () => {
		if ( ! key ) {
			setEstimate( null );
			return undefined;
		}
		let live = true;
		setEstimating( true );
		const timer = window.setTimeout( () => {
			backupApi
				.estimate( key.split( ',' ) as Part[] )
				.then( ( next ) => live && setEstimate( next ) )
				.catch( () => live && setEstimate( null ) )
				.finally( () => live && setEstimating( false ) );
		}, 400 );
		return () => {
			live = false;
			window.clearTimeout( timer );
		};
	}, [ key ] );

	
	const ready = status.archives.map( ( archive ) => archive.id );
	const chosen = destinations.filter( ( id ) => ready.includes( id ) );

	const off: Partial< Record< Part, string > > = {};
	if ( ! status.zip ) {
		for ( const part of FILE_PARTS ) {
			off[ part ] = __(
				'The ZipArchive extension is required on the server.',
				'blubiq'
			);
		}
	}

	
	const canIncrement =
		! encrypt && parts.some( ( part ) => part !== 'database' );

	let reason = '';
	if ( control.running ) {
		reason = busyReason();
	} else if ( ! parts.length ) {
		reason = __( 'Choose at least one part of the site.', 'blubiq' );
	} else if ( encrypt && ! phrase ) {
		reason = __( 'Enter the passphrase.', 'blubiq' );
	} else if ( encrypt && phrase !== again ) {
		reason = __( 'The two passphrases don’t match.', 'blubiq' );
	}

	const start = async () => {
		setError( '' );
		try {
			const job = await backupApi.create( {
				parts,
				destinations: chosen,
				onlyRemote: chosen.length > 0 && onlyRemote,
				label: label.trim(),
				phrase: encrypt ? phrase : undefined,
				incremental: canIncrement && incremental,
			} );
			setPhrase( '' );
			setAgain( '' );
			setLabel( '' );
			control.start( job );
			
			window.setTimeout(
				() =>
					document.querySelector( '.zz-bk-job' )?.scrollIntoView( {
						block: 'nearest',
						behavior: 'smooth',
					} ),
				50
			);
		} catch ( failure ) {
			setError(
				errorText(
					failure,
					__( 'The backup didn’t start: try again.', 'blubiq' )
				)
			);
		}
	};

	return (
		<Card
			className="zz-bk-now"
			title={ __( 'Make a backup now', 'blubiq' ) }
			sub={ __(
				'Choose what to save and where. The backup runs in short rounds: you can close the page, it continues on the server.',
				'blubiq'
			) }
		>
			<PartsPicker
				legend={ __( 'What to save', 'blubiq' ) }
				parts={ PARTS }
				value={ parts }
				onChange={ setParts }
				off={ off }
				disabled={ control.running }
			/>
			<DestinationsPicker
				archives={ status.archives }
				value={ chosen }
				onChange={ setDestinations }
				onlyRemote={ onlyRemote }
				onOnlyRemote={ setOnlyRemote }
				disabled={ control.running }
			/>
			<div className="zz-px-fields zz-bk-fields">
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Note (optional)', 'blubiq' ) }
					placeholder={ __(
						'For example: before the new theme',
						'blubiq'
					) }
					help={ __(
						'You’ll find it in the backup list.',
						'blubiq'
					) }
					value={ label }
					maxLength={ 120 }
					disabled={ control.running }
					onChange={ setLabel }
				/>
			</div>
			{ canIncrement && (
				<div className="zz-bk-incremental-now">
					<InfoToggle
						label={ __(
							'Only files changed since the last backup (incremental)',
							'blubiq'
						) }
						info={ __(
							'Lighter and faster. It needs a full backup made earlier with the same parts: if there isn’t one, this one will be full. The database is always saved in full.',
							'blubiq'
						) }
						checked={ incremental }
						disabled={ control.running }
						onChange={ setIncremental }
					/>
				</div>
			) }
			{ encrypt && (
				<div className="zz-bk-phrase">
					<p className="zz-bk-phrase__note">
						<Icon name="lock" size={ 16 } />
						<span>
							{ __(
								'Backups are encrypted: without the passphrase they can’t be opened, not even by you. Write it down in a safe place: blubiq doesn’t save it.',
								'blubiq'
							) }
						</span>
					</p>
					<div className="zz-px-fields zz-bk-fields">
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							type="password"
							autoComplete="new-password"
							label={ __( 'Passphrase', 'blubiq' ) }
							value={ phrase }
							disabled={ control.running }
							onChange={ setPhrase }
						/>
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							type="password"
							autoComplete="new-password"
							label={ __( 'Enter it again', 'blubiq' ) }
							value={ again }
							disabled={ control.running }
							help={
								again && phrase !== again
									? __(
											'The two phrases don’t match.',
											'blubiq'
										)
									: undefined
							}
							onChange={ setAgain }
						/>
					</div>
				</div>
			) }
			<div className="zz-bk-estimate" aria-live="polite">
				{ estimating && (
					<Skeleton
						shape="lines"
						count={ 1 }
						label={ __( 'Calculating the size…', 'blubiq' ) }
					/>
				) }
				{ ! estimating && estimate && (
					<>
						<span>
							{ __( 'Estimated size', 'blubiq' ) }{ ' ' }
							<strong>{ bytes( estimate.bytes ) }</strong>
							<InfoTip
								text={ __(
									'This is how much files and tables weigh now: compressed in zips, they usually weigh less. To be safe, the server should have 20% more free.',
									'blubiq'
								) }
								label={ __(
									'How the size is calculated',
									'blubiq'
								) }
							/>
						</span>
						<span className="zz-px-muted">
							{ filesCount( estimate.files ) }
							{ ' · ' }
							{ sprintf(
								/* translators: %s: Number of tables. */
								__( '%s tables', 'blubiq' ),
								number( estimate.tables )
							) }
						</span>
						{ estimate.free !== null && (
							<span>
								{ __( 'Free space on the server', 'blubiq' ) }{ ' ' }
								<strong>{ bytes( estimate.free ) }</strong>
							</span>
						) }
					</>
				) }
			</div>
			{ estimate && ! estimate.enough && (
				<Notice status="warning" isDismissible={ false }>
					{ sprintf(
						/* translators: 1: Space required, 2: Free space. */
						__(
							'There isn’t enough space on the server: about %1$s needed, %2$s free. Remove some parts, delete old backups or ask your host for more space.',
							'blubiq'
						),
						bytes( estimate.bytes * 1.2 ),
						bytes( estimate.free ?? 0 )
					) }
				</Notice>
			) }
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			<div className="zz-bk-now__actions">
				<ActionButton
					variant="primary"
					icon="download"
					big
					reason={ reason }
					onClick={ start }
				>
					{ __( 'Make the backup', 'blubiq' ) }
				</ActionButton>
				{ reason && ! control.running && (
					<span className="zz-px-muted">{ reason }</span>
				) }
			</div>
		</Card>
	);
}

export function Overview() {
	const { status, settings, config, go } = useBackup();
	const { last, next } = status;
	const job = status.job;
	const failed =
		!! job &&
		job.type === 'backup' &&
		job.status === 'error' &&
		( ! last || job.started > last.created );

	const old = !! last && Date.now() / 1000 - last.created > OLD_DAYS * 86400;
	let lastTone: Tone = last ? 'ok' : 'warn';
	if ( failed ) {
		lastTone = 'error';
	} else if ( old ) {
		lastTone = 'warn';
	}
	let lastDot: DotTone = last ? 'ok' : 'off';
	if ( failed ) {
		lastDot = 'error';
	}

	const upcoming = [ next.files, next.database ].filter( Boolean );
	const soonest = upcoming.length ? Math.min( ...upcoming ) : 0;
	const schedules = settings.schedules;
	const anySchedule =
		schedules.files.frequency !== 'off' ||
		schedules.database.frequency !== 'off';

	return (
		<div className="zz-px-view zz-bk-overview">
			<Warnings />
			<UndoCard />

			<div className="zz-bk-kpis">
				<Kpi
					icon="clock"
					label={ __( 'Last backup', 'blubiq' ) }
					value={
						last ? ago( last.created ) : __( 'Never', 'blubiq' )
					}
					note={
						last
							? `${ bytes( last.size ) } · ${ setTypeLabel(
									last.type
								) }`
							: __( 'Make one now, below.', 'blubiq' )
					}
					tone={ lastTone }
				/>
				<Kpi
					icon="calendar-clock"
					label={ __( 'Next backup', 'blubiq' ) }
					value={
						soonest
							? dateTime( soonest, config.timezone )
							: __( 'None', 'blubiq' )
					}
					note={
						soonest
							? _x(
									'Scheduled',
									'overview and format, planned',
									'blubiq'
								)
							: __( 'No schedule turned on.', 'blubiq' )
					}
					tone={ soonest ? 'ok' : 'warn' }
				/>
				<Kpi
					icon="layers"
					label={ __( 'Backups on the server', 'blubiq' ) }
					value={ number( status.sets ) }
					note={ sprintf(
						/* translators: %s: Space taken by backups. */
						__( '%s used', 'blubiq' ),
						bytes( status.used )
					) }
				/>
				<Kpi
					icon="monitor"
					label={ __( 'Free space', 'blubiq' ) }
					value={
						status.free === null
							? __( 'Unknown', 'blubiq' )
							: bytes( status.free )
					}
					note={
						status.free === null
							? __( 'The server doesn’t say.', 'blubiq' )
							: __( 'On the server’s disk.', 'blubiq' )
					}
				/>
			</div>

			<JobPanel />
			<BackupNow />

			<div className="zz-px-grid zz-bk-grid">
				<Card
					title={ __( 'Last backup', 'blubiq' ) }
					status={ lastDot }
					actions={
						<Button
							variant="secondary"
							onClick={ () => go( 'sets' ) }
						>
							{ __( 'All backups', 'blubiq' ) }
						</Button>
					}
				>
					{ last ? (
						<dl className="zz-bk-facts">
							<div>
								<dt>{ __( 'When', 'blubiq' ) }</dt>
								<dd>
									{ dateTime(
										last.created,
										config.timezone
									) }
									{ last.label && (
										<span className="zz-px-muted">
											{ ' · ' }
											{ last.label }
										</span>
									) }
								</dd>
							</div>
							<div>
								<dt>{ __( 'Outcome', 'blubiq' ) }</dt>
								<dd>
									<Pill tone="ok">
										{ _x(
											'Succeeded',
											'masculine, result',
											'blubiq'
										) }
									</Pill>{ ' ' }
									<span className="zz-px-muted">
										{ setTypeLabel( last.type ) }
									</span>
								</dd>
							</div>
							<div>
								<dt>{ __( 'Size', 'blubiq' ) }</dt>
								<dd>{ bytes( last.size ) }</dd>
							</div>
							<div>
								<dt>{ __( 'Where', 'blubiq' ) }</dt>
								<dd>
									<WhereList set={ last } />
								</dd>
							</div>
							<div>
								<dt>{ __( 'Parts', 'blubiq' ) }</dt>
								<dd>
									<PartBadges parts={ last.parts } />
								</dd>
							</div>
						</dl>
					) : (
						<p className="zz-px-muted">
							{ __(
								'No backups yet. Make one above: for a small site a few minutes is enough.',
								'blubiq'
							) }
						</p>
					) }
					{ failed && job && (
						<p className="zz-bk-failed" role="alert">
							<Icon name="triangle-alert" size={ 16 } />
							<span>
								{ sprintf(
									/* translators: 1: Date and time, 2: Reason. */
									__(
										'The last attempt (%1$s) failed: %2$s',
										'blubiq'
									),
									dateTime( job.started, config.timezone ),
									job.error ||
										__( 'reason in the log.', 'blubiq' )
								) }{ ' ' }
								<Button
									variant="link"
									onClick={ () => go( 'log' ) }
								>
									{ __( 'Open the log', 'blubiq' ) }
								</Button>
							</span>
						</p>
					) }
				</Card>

				<Card
					title={ __( 'Scheduled backups', 'blubiq' ) }
					status={ anySchedule ? 'ok' : 'off' }
					actions={
						<Button
							variant="secondary"
							onClick={ () => go( 'schedule' ) }
						>
							{ __( 'Schedule', 'blubiq' ) }
						</Button>
					}
				>
					<ul className="zz-bk-next">
						{ (
							[
								[
									'files',
									__( 'Files', 'blubiq' ),
									'images',
									schedules.files.frequency,
									next.files,
								],
								[
									'database',
									__( 'Database', 'blubiq' ),
									'database',
									schedules.database.frequency,
									next.database,
								],
							] as const
						 ).map( ( [ id, name, icon, frequency, when ] ) => (
							<li key={ id }>
								<span
									className="zz-bk-next__icon"
									aria-hidden="true"
								>
									<Icon name={ icon } size={ 16 } />
								</span>
								<span className="zz-bk-next__text">
									<strong>{ name }</strong>
									<span className="zz-px-muted">
										{ frequencyLabel( frequency ) }
									</span>
								</span>
								<span className="zz-bk-next__when">
									{ frequency !== 'off' && when
										? sprintf(
												/* translators: %s: Date and time. */
												_x(
													'Next: %s',
													'masculine, overview next item',
													'blubiq'
												),
												dateTime(
													when,
													config.timezone
												)
											)
										: '—' }
								</span>
							</li>
						) ) }
					</ul>
					<p className="zz-px-muted">
						{ status.free === null
							? sprintf(
									/* translators: %s: Space taken by backups. */
									__(
										'Backups on the server take up %s.',
										'blubiq'
									),
									bytes( status.used )
								)
							: sprintf(
									/* translators: 1: Space used, 2: Free space. */
									__(
										'Backups on the server take up %1$s; %2$s remain free on the disk.',
										'blubiq'
									),
									bytes( status.used ),
									bytes( status.free )
								) }
					</p>
				</Card>

				<CloudUsageCard />
			</div>
		</div>
	);
}

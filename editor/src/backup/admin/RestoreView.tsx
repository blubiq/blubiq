














import { useCallback, useEffect, useState } from 'react';
import { Button, Notice, TextControl } from '@wordpress/components';
import { __, _n, sprintf, _x } from '../../i18n';
import { Collapse } from '../../ui/Collapse';
import { Icon } from '../../ui/Icon';
import { InfoToggle } from '../../ui/InfoTip';
import { Pill } from '../../pixels/admin/ui';
import { errorText } from '../../security/admin/api';
import { backupApi } from './api';
import { useBackup } from './context';
import { bytes, dateTime, partLabel, setTypeLabel } from './format';
import { ActionButton, JobPanel, PartsPicker } from './parts';
import {
	ImportsList,
	KeyPanel,
	RemotePanel,
	SetPicker,
	SourcePicker,
	UploadPanel,
	type Source,
} from './RestoreSources';
import { CloudSitesPanel } from './CloudSites';
import { SITE_PARTS, SitePicker } from './SitePicker';
import { TablePicker } from './TablePicker';
import { busyReason, useJob } from './useJob';
import type {
	BackupJob,
	BackupSet,
	Part,
	RestoreChange,
	RestoreCheck,
	SetTables,
} from './types';
import { Skeleton } from '../../ui/Loader';

type Step = 'source' | 'parts' | 'checks' | 'confirm';

const STEPS: Step[] = [ 'source', 'parts', 'checks', 'confirm' ];






const stepLabel = ( step: Step ): string =>
	( {
		source: __( 'Choose the backup', 'blubiq' ),
		parts: __( 'Choose what', 'blubiq' ),
		checks: __( 'Checks and address', 'blubiq' ),
		confirm: __( 'Confirm', 'blubiq' ),
	} )[ step ];








function ChangeRow( {
	label,
	change,
}: {
	label: string;
	change: RestoreChange;
} ) {
	if ( ! change.changes ) {
		return null;
	}
	return (
		<li>
			<span className="zz-bk-change__label">{ label }</span>
			<code>{ change.from || '—' }</code>
			<Icon name="arrow-right" size={ 14 } />
			<code>{ change.to || '—' }</code>
		</li>
	);
}

export function RestoreView( { initialSet }: { initialSet: string } ) {
	const { settings, status, config, go, refresh } = useBackup();
	const control = useJob();
	const [ step, setStep ] = useState< Step >( 'source' );
	const [ reached, setReached ] = useState< Step >( 'source' );
	const [ source, setSource ] = useState< Source >( 'list' );
	const [ picked, setPicked ] = useState( initialSet );
	const [ setId, setSetId ] = useState( '' );
	const [ first, setFirst ] = useState< RestoreCheck | null >( null );
	const [ parts, setParts ] = useState< Part[] >( [] );
	
	const [ some, setSome ] = useState( false );
	const [ tables, setTables ] = useState< string[] >( [] );
	const [ tableList, setTableList ] = useState< SetTables | null >( null );
	const [ tablesError, setTablesError ] = useState( '' );
	const [ check, setCheck ] = useState< RestoreCheck | null >( null );
	
	const [ siteId, setSiteId ] = useState( 0 );
	const [ phrase, setPhrase ] = useState( '' );
	const [ checkedPhrase, setCheckedPhrase ] = useState( '' );
	const [ restorePoint, setRestorePoint ] = useState( settings.restorePoint );
	
	const [ realtimeOn, setRealtimeOn ] = useState( false );
	const [ replay, setReplay ] = useState( true );
	useEffect( () => {
		let alive = true;
		backupApi
			.realtime()
			.then( ( next ) => {
				if ( alive ) {
					setRealtimeOn( next.settings.on && ! next.unavailable );
				}
			} )
			.catch( () => undefined );
		return () => {
			alive = false;
		};
	}, [] );
	const [ typed, setTyped ] = useState( '' );
	const [ loading, setLoading ] = useState( false );
	const [ error, setError ] = useState( '' );
	
	const [ awaiting, setAwaiting ] = useState( '' );
	
	const [ started, setStarted ] = useState( '' );

	const job = control.job;
	const restoring =
		!! job &&
		job.type === 'restore' &&
		( job.status === 'running' || job.id === started );

	const goTo = ( next: Step ) => {
		setError( '' );
		setStep( next );
		if ( STEPS.indexOf( next ) > STEPS.indexOf( reached ) ) {
			setReached( next );
		}
	};

	 
	const choose = useCallback( async ( id: string ) => {
		setError( '' );
		setLoading( true );
		try {
			const result = await backupApi.check( id, [], '' );
			setSetId( id );
			setPicked( id );
			setFirst( result );
			setCheck( null );
			setSiteId( 0 );
			setSome( false );
			setTables( [] );
			setTableList( null );
			setTablesError( '' );
			setPhrase( '' );
			setCheckedPhrase( '' );
			setTyped( '' );
			
			setParts(
				result.parts
					.filter(
						( item ) => item.available && item.part !== 'core'
					)
					.map( ( item ) => item.part )
			);
			setStep( 'parts' );
			setReached( 'parts' );
		} catch ( failure ) {
			setError(
				errorText(
					failure,
					__(
						'The backup can’t be read: try again or choose another.',
						'blubiq'
					)
				)
			);
		} finally {
			setLoading( false );
		}
	}, [] );

	
	useEffect( () => {
		if ( initialSet && ! restoring ) {
			void choose( initialSet );
		}
		
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [] );

	
	useEffect( () => {
		if (
			! awaiting ||
			! job ||
			job.id !== awaiting ||
			job.status === 'running'
		) {
			return;
		}
		setAwaiting( '' );
		if ( job.status === 'done' && job.set ) {
			void choose( job.set );
		}
	}, [ job, awaiting, choose ] );

	 
	const changeParts = ( next: Part[] ) => {
		setParts( next );
		setCheck( null );
		setReached( 'parts' );
	};

	 
	const changeSite = ( next: number ) => {
		setSiteId( next );
		setCheck( null );
		setReached( 'parts' );
		if ( next ) {
			setSome( false );
			setParts( ( current ) =>
				current.filter( ( part ) =>
					( SITE_PARTS as readonly string[] ).includes( part )
				)
			);
		}
	};

	 
	const chosenTables = some && parts.includes( 'database' ) ? tables : [];
	
	const canReplay =
		realtimeOn &&
		parts.includes( 'database' ) &&
		! chosenTables.length &&
		! siteId;

	 
	const toggleSome = async ( on: boolean ) => {
		setSome( on );
		setCheck( null );
		setReached( 'parts' );
		if ( ! on || tableList ) {
			return;
		}
		setTablesError( '' );
		try {
			const list = await backupApi.setTables( setId );
			setTableList( list );
			setTables( list.tables.map( ( table ) => table.name ) );
		} catch ( failure ) {
			setSome( false );
			setTablesError(
				errorText(
					failure,
					__( 'The backup’s tables can’t be read.', 'blubiq' )
				)
			);
		}
	};

	 
	const follow = ( next: BackupJob ) => {
		control.start( next );
		setAwaiting( next.id );
	};

	 
	const runCheck = async ( withPhrase = phrase ) => {
		setError( '' );
		setLoading( true );
		try {
			const result = await backupApi.check(
				setId,
				parts,
				withPhrase,
				chosenTables,
				siteId
			);
			setCheck( result );
			setCheckedPhrase( withPhrase );
			goTo( 'checks' );
		} catch ( failure ) {
			setError(
				errorText(
					failure,
					__( 'The checks didn’t start: try again.', 'blubiq' )
				)
			);
		} finally {
			setLoading( false );
		}
	};

	const restore = async () => {
		if ( ! check ) {
			return;
		}
		setError( '' );
		try {
			const next = await backupApi.restore( {
				set: setId,
				parts,
				confirm: typed.trim(),
				restorePoint,
				phrase: phrase || undefined,
				tables: chosenTables,
				site: siteId || undefined,
				replay: canReplay && replay ? true : undefined,
			} );
			setStarted( next.id );
			control.start( next );
		} catch ( failure ) {
			setError(
				errorText(
					failure,
					__( 'The restore didn’t start: try again.', 'blubiq' )
				)
			);
		}
	};

	const set = first?.set ?? check?.set ?? null;
	const networkSites = first?.sites ?? [];
	const chosenSite = siteId
		? ( networkSites.find( ( item ) => item.id === siteId ) ?? null )
		: null;
	const pickable = ( first?.parts ?? [] ).filter(
		( item ) =>
			! siteId ||
			( SITE_PARTS as readonly string[] ).includes( item.part )
	);
	 
	const change = () => {
		goTo( 'source' );
		void refresh();
	};
	const index = STEPS.indexOf( step );
	const busy = control.running ? busyReason() : '';

	 

	if ( restoring && job ) {
		const done = job.status === 'done';
		return (
			<div className="zz-px-view zz-bk-restore">
				<Steps current="confirm" reached="confirm" all={ done } />
				<section className="zz-onboarding__panel zz-bk-wizard">
					<h2>
						{ done
							? __( 'Restore finished', 'blubiq' )
							: __( 'Restore in progress', 'blubiq' ) }
					</h2>
					<p className="zz-onboarding__help">
						{ done
							? __(
									'The site is back as it was in the backup and is open to visitors again. Check a few pages.',
									'blubiq'
								)
							: __(
									'The site is in maintenance mode for visitors until the job finishes. You can close the page: the server continues on its own.',
									'blubiq'
								) }
					</p>
					<JobPanel types={ [ 'restore' ] } flat />
					{ ! control.running && (
						<footer className="zz-onboarding__actions">
							<Button
								variant="tertiary"
								onClick={ () => {
									setStarted( '' );
									control.dismiss();
									setStep( 'source' );
									setReached( 'source' );
								} }
							>
								{ __( 'New restore', 'blubiq' ) }
							</Button>
							{ ! control.loggedOut && (
								<Button
									variant="primary"
									onClick={ () => go( 'overview' ) }
								>
									{ __( 'Go to the overview', 'blubiq' ) }
									<Icon name="arrow-right" size={ 16 } />
								</Button>
							) }
						</footer>
					) }
				</section>
			</div>
		);
	}

	 

	const nameOk =
		!! check &&
		typed.trim() !== '' &&
		typed.trim() === check.siteName.trim();
	const phraseOk =
		! check?.needsPhrase || ( phrase !== '' && phrase === checkedPhrase );

	let next: {
		label: string;
		reason: string;
		run: () => Promise< void > | void;
	} | null = null;
	if ( step === 'source' ) {
		next =
			source === 'list'
				? {
						label: __( 'Continue', 'blubiq' ),
						reason: picked
							? ''
							: __( 'Choose a backup.', 'blubiq' ),
						run: () => choose( picked ),
					}
				: null;
	} else if ( step === 'parts' ) {
		let reason = '';
		if ( ! parts.length ) {
			reason = __( 'Choose at least one part.', 'blubiq' );
		} else if ( some && parts.includes( 'database' ) && ! tables.length ) {
			reason = __( 'Choose at least one table.', 'blubiq' );
		}
		next = {
			label: __( 'Check', 'blubiq' ),
			reason,
			run: () => runCheck(),
		};
	} else if ( step === 'checks' ) {
		let reason = '';
		if ( ! check?.ok ) {
			reason = __( 'First fix the problems in red.', 'blubiq' );
		} else if ( ! phraseOk ) {
			reason = __(
				'Enter the passphrase and click “Check the passphrase”.',
				'blubiq'
			);
		}
		next = {
			label: __( 'Continue', 'blubiq' ),
			reason,
			run: () => goTo( 'confirm' ),
		};
	} else if ( step === 'confirm' ) {
		let reason = busy;
		if ( ! reason && ! nameOk ) {
			reason = __( 'Enter the site name to confirm.', 'blubiq' );
		}
		next = {
			label: __( 'Reset', 'blubiq' ),
			reason,
			run: restore,
		};
	}

	const problems = check?.problems ?? [];
	const errors = problems.filter( ( item ) => item.level === 'error' );
	const warnings = problems.filter( ( item ) => item.level === 'warning' );
	const moved =
		!! check &&
		( check.url.changes || check.path.changes || check.prefix.changes );

	return (
		<div className="zz-px-view zz-bk-restore">
			<JobPanel
				types={ [ 'backup', 'send', 'fetch', 'import', 'push' ] }
			/>
			<Steps
				current={ step }
				reached={ reached }
				onPick={ loading || control.running ? undefined : goTo }
			/>
			<section className="zz-onboarding__panel zz-bk-wizard" key={ step }>
				{ step === 'source' && (
					<>
						<h2>
							{ __(
								'Where does the backup come from?',
								'blubiq'
							) }
						</h2>
						<p className="zz-onboarding__help">
							{ __(
								'To go back on this site, choose a backup from the list. To move a site here (another domain or another host), use a file, an external storage or the migration key.',
								'blubiq'
							) }
						</p>
						<SourcePicker value={ source } onChange={ setSource } />
						<div className="zz-bk-source-panel">
							{ source === 'list' && (
								<SetPicker
									value={ picked }
									onChange={ setPicked }
								/>
							) }
							{ source === 'upload' && (
								<UploadPanel onJob={ follow } />
							) }
							{ source === 'ftp' && (
								<ImportsList ftp onJob={ follow } />
							) }
							{ source === 'remote' && (
								<RemotePanel
									onJob={ follow }
									onChoose={ choose }
								/>
							) }
							{ source === 'cloud' && (
								<CloudSitesPanel
									onJob={ follow }
									onChoose={ choose }
								/>
							) }
							{ source === 'key' && (
								<KeyPanel onArrived={ choose } />
							) }
						</div>
						{ awaiting && (
							<p className="zz-bk-wait" aria-live="polite">
								<span
									className="zz-bk-wait__dot"
									aria-hidden="true"
								/>
								{ __(
									'When the backup is ready on the server, the procedure continues on its own.',
									'blubiq'
								) }
							</p>
						) }
					</>
				) }

				{ step === 'parts' && first && set && (
					<>
						<h2>
							{ __( 'What do you want to restore?', 'blubiq' ) }
						</h2>
						<SetSummary
							set={ set }
							timezone={ config.timezone }
							onChange={ change }
						/>
						{ !! networkSites.length && (
							<SitePicker
								sites={ networkSites }
								value={ siteId }
								onChange={ changeSite }
							/>
						) }
						<PartsPicker
							legend={ __( 'Backup parts', 'blubiq' ) }
							parts={ pickable.map( ( item ) => item.part ) }
							value={ parts }
							onChange={ changeParts }
							sizes={ Object.fromEntries(
								pickable.map( ( item ) => [
									item.part,
									item.size,
								] )
							) }
							off={ Object.fromEntries(
								first.parts
									.filter( ( item ) => ! item.available )
									.map( ( item ) => [
										item.part,
										__(
											'It can’t be restored: some backup files are missing.',
											'blubiq'
										),
									] )
							) }
						/>
						{ parts.includes( 'database' ) &&
							! status.multisite && (
								<InfoToggle
									label={ __(
										'Only some database tables',
										'blubiq'
									) }
									info={ __(
										'For example only comments or only a plugin’s table: the chosen tables are restored, the others stay as they are now. Tables linked to each other (posts and their meta, users and their meta) must be chosen together.',
										'blubiq'
									) }
									checked={ some }
									onChange={ ( on ) => void toggleSome( on ) }
								/>
							) }
						{ tablesError && (
							<Notice status="warning" isDismissible={ false }>
								{ tablesError }
							</Notice>
						) }
						<Collapse open={ some && parts.includes( 'database' ) }>
							{ ! tableList && (
								<Skeleton
									shape="lines"
									count={ 2 }
									label={ __(
										'Reading the backup tables…',
										'blubiq'
									) }
								/>
							) }
							{ tableList && (
								<>
									<TablePicker
										legend={ __(
											'Backup tables',
											'blubiq'
										) }
										tables={ tableList.tables }
										value={ tables }
										onChange={ ( chosen ) => {
											setTables( chosen );
											setCheck( null );
											setReached( 'parts' );
										} }
									/>
									{ ! tableList.complete && (
										<p className="zz-px-muted zz-bk-note-line">
											<Icon name="info" size={ 15 } />
											{ __(
												'The backup database is large: the list may not include every table.',
												'blubiq'
											) }
										</p>
									) }
								</>
							) }
						</Collapse>
						<p className="zz-px-muted zz-bk-note-line">
							<Icon name="info" size={ 15 } />
							{ __(
								'blubiq is not replaced: the version installed right now stays, even if you restore the plugins.',
								'blubiq'
							) }
						</p>
					</>
				) }

				{ step === 'checks' && check && (
					<>
						<h2>{ __( 'Checks before the restore', 'blubiq' ) }</h2>
						<SetSummary
							set={ check.set }
							timezone={ config.timezone }
							onChange={ change }
						/>
						{ ! problems.length && (
							<p className="zz-bk-ok">
								<Icon name="check" size={ 16 } />
								{ __(
									'All good: no problems found.',
									'blubiq'
								) }
							</p>
						) }
						{ !! problems.length && (
							<ul className="zz-bk-problems">
								{ [ ...errors, ...warnings ].map( ( item ) => (
									<li
										key={ item.message }
										className={ `is-${ item.level }` }
									>
										<Icon
											name={
												item.level === 'error'
													? 'x'
													: 'triangle-alert'
											}
											size={ 15 }
										/>
										<span>{ item.message }</span>
									</li>
								) ) }
							</ul>
						) }
						{ moved && (
							<div className="zz-bk-change">
								<strong>
									{ __(
										'The backup comes from somewhere else',
										'blubiq'
									) }
								</strong>
								<ul>
									<ChangeRow
										label={ __( 'Address', 'blubiq' ) }
										change={ check.url }
									/>
									<ChangeRow
										label={ __(
											'Folder on the server',
											'blubiq'
										) }
										change={ check.path }
									/>
									<ChangeRow
										label={ __( 'Table prefix', 'blubiq' ) }
										change={ check.prefix }
									/>
								</ul>
								<p className="zz-px-muted">
									{ __(
										'blubiq changes it automatically across the whole database, including data saved by plugins and themes and pages built with blubiq and Elementor.',
										'blubiq'
									) }
								</p>
							</div>
						) }
						{ !! check.chain?.length && (
							<p className="zz-bk-note-line">
								<Icon name="layers" size={ 15 } />
								{ sprintf(
									/* translators: %d: Number of backups. */
									_n(
										'This is an incremental backup: the unchanged files come from %d earlier backup, which bqBackup uses automatically.',
										'This is an incremental backup: the unchanged files come from %d earlier backups, which bqBackup uses automatically.',
										check.chain.length,
										'blubiq'
									),
									check.chain.length
								) }
							</p>
						) }
						{ check.needsDownload && (
							<p className="zz-bk-note-line">
								<Icon name="download" size={ 15 } />
								{ __(
									'The parts are in external storage: they are downloaded to the server first, then restored.',
									'blubiq'
								) }
							</p>
						) }
						{ check.needsPhrase && (
							<div className="zz-bk-phrase">
								<p className="zz-bk-phrase__note">
									<Icon name="lock" size={ 16 } />
									<span>
										{ __(
											'The backup is encrypted: enter the passphrase used when it was made.',
											'blubiq'
										) }
									</span>
								</p>
								<div className="zz-bk-phrase__row">
									<TextControl
										__next40pxDefaultSize
										__nextHasNoMarginBottom
										type="password"
										autoComplete="off"
										label={ __( 'Passphrase', 'blubiq' ) }
										value={ phrase }
										onChange={ setPhrase }
									/>
									<ActionButton
										icon="check"
										reason={
											phrase
												? ''
												: _x(
														'Enter the passphrase.',
														'restore view, short form',
														'blubiq'
													)
										}
										onClick={ () => runCheck( phrase ) }
									>
										{ __(
											'Check the passphrase',
											'blubiq'
										) }
									</ActionButton>
								</div>
								{ phrase &&
									phrase === checkedPhrase &&
									check.ok && (
										<p className="zz-bk-ok">
											<Icon name="check" size={ 16 } />
											{ __(
												'The passphrase is correct.',
												'blubiq'
											) }
										</p>
									) }
							</div>
						) }
						<InfoToggle
							label={ __(
								'First make a database restore point',
								'blubiq'
							) }
							info={ __(
								'A quick backup of the current database only, before replacing it. If you don’t like the result, restore the restore point and go back to how things were.',
								'blubiq'
							) }
							checked={ restorePoint }
							onChange={ setRestorePoint }
						/>
						{ canReplay && (
							<InfoToggle
								label={ __(
									'Then reapply the orders received after the backup',
									'blubiq'
								) }
								info={ __(
									'WooCommerce real-time brings back the orders, customers, stock levels and coupon uses that changed after the backup, up to the last send (at most one minute earlier). The shop stays in maintenance mode until they are done.',
									'blubiq'
								) }
								checked={ replay }
								onChange={ setReplay }
							/>
						) }
					</>
				) }

				{ step === 'confirm' && check && set && (
					<>
						<h2>{ __( 'Confirm the restore', 'blubiq' ) }</h2>
						<div className="zz-bk-danger" role="note">
							<p className="zz-bk-danger__title">
								<Icon name="triangle-alert" size={ 18 } />
								{ __(
									'You are about to replace part of the site',
									'blubiq'
								) }
							</p>
							<ul>
								<li>
									{ __(
										'The site goes into maintenance mode for visitors until the restore is finished.',
										'blubiq'
									) }
								</li>
								{ chosenSite && (
									<li>
										{ sprintf(
											/* translators: %s: Name of the network site. */
											__(
												'Only the site “%s” is restored: the other sites in the network, users, plugins and themes don’t change.',
												'blubiq'
											),
											check.siteName
										) }
									</li>
								) }
								<li>
									{ sprintf(
										/* translators: 1: Parts (e.g. "Database, Media"), 2: Backup date. */
										__(
											'It will be replaced with the backup from %2$s: %1$s. Anything changed after that is lost.',
											'blubiq'
										),
										parts.map( partLabel ).join( ', ' ),
										dateTime( set.created, config.timezone )
									) }
								</li>
								{ !! chosenTables.length && (
									<li>
										{ sprintf(
											/* translators: 1: Number of tables, 2: Names. */
											_n(
												'Only %1$d database table (%2$s) is restored: the others stay as they are.',
												'Only %1$d database tables (%2$s) are restored: the others stay as they are.',
												chosenTables.length,
												'blubiq'
											),
											chosenTables.length,
											chosenTables
												.slice( 0, 8 )
												.join( ', ' ) +
												( chosenTables.length > 8
													? '…'
													: '' )
										) }
									</li>
								) }
								{ parts.includes( 'database' ) &&
									! chosenSite && (
										<li>
											{ __(
												'Users become those of the backup: at the end you may need to log in again with the username and password from back then.',
												'blubiq'
											) }
										</li>
									) }
								{ parts.includes( 'database' ) &&
									chosenSite && (
										<li>
											{ __(
												'Users and roles stay as they are now: anyone added after the backup stays.',
												'blubiq'
											) }
										</li>
									) }
								{ parts.includes( 'database' ) && (
									<li>
										{ __(
											'For 24 hours you can undo the database restore from the Overview.',
											'blubiq'
										) }
									</li>
								) }
								{ restorePoint &&
									parts.includes( 'database' ) && (
										<li>
											{ __(
												'First a restore point of the current database is made.',
												'blubiq'
											) }
										</li>
									) }
							</ul>
						</div>
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ sprintf(
								/* translators: %s: Site name. */
								__(
									'To confirm, enter the site name: %s',
									'blubiq'
								),
								check.siteName
							) }
							value={ typed }
							autoComplete="off"
							onChange={ setTyped }
						/>
					</>
				) }

				{ loading && (
					<Skeleton
						shape="lines"
						count={ 3 }
						label={ __( 'Checking the backup…', 'blubiq' ) }
					/>
				) }
				{ error && (
					<Notice status="error" isDismissible={ false }>
						{ error }
					</Notice>
				) }

				{ ( index > 0 || next ) && (
					<footer className="zz-onboarding__actions">
						{ index > 0 && (
							<Button
								variant="tertiary"
								disabled={ loading }
								onClick={ () => goTo( STEPS[ index - 1 ] ) }
							>
								<Icon name="arrow-left" size={ 16 } />
								{ __( 'Back', 'blubiq' ) }
							</Button>
						) }
						{ step === 'checks' && (
							<ActionButton
								variant="secondary"
								icon="refresh"
								onClick={ () => runCheck() }
							>
								{ __( 'Check again', 'blubiq' ) }
							</ActionButton>
						) }
						{ next && (
							<ActionButton
								variant="primary"
								danger={ step === 'confirm' }
								big
								reason={
									loading
										? __( 'One moment…', 'blubiq' )
										: next.reason
								}
								onClick={ next.run }
							>
								{ next.label }
								{ step !== 'confirm' && (
									<Icon name="arrow-right" size={ 16 } />
								) }
							</ActionButton>
						) }
					</footer>
				) }
			</section>
			{ status.multisite && (
				<Notice status="info" isDismissible={ false }>
					{ __(
						'Multisite network: the restore puts back the whole network, all sites together, or, from a network backup, a single site. Only a backup of a network of the same type can be restored; the domain can change.',
						'blubiq'
					) }
				</Notice>
			) }
		</div>
	);
}









function SetSummary( {
	set,
	timezone,
	onChange,
}: {
	set: BackupSet;
	timezone: string;
	onChange: () => void;
} ) {
	return (
		<div className="zz-bk-chosen">
			<span className="zz-bk-chosen__icon" aria-hidden="true">
				<Icon name="layers" size={ 18 } />
			</span>
			<span className="zz-bk-chosen__text">
				<strong>
					{ sprintf(
						/* translators: %s: Backup date. */
						__( 'Backup from %s', 'blubiq' ),
						dateTime( set.created, timezone )
					) }
				</strong>
				<span className="zz-px-muted">
					{ set.site.home }
					{ ' · ' }
					{ bytes( set.size ) }
					{ ' · ' }
					{ setTypeLabel( set.type ) }
				</span>
			</span>
			{ set.encrypted && (
				<Pill tone="off">{ __( 'Encrypted', 'blubiq' ) }</Pill>
			) }
			<Button variant="link" onClick={ onChange }>
				{ __( 'Change', 'blubiq' ) }
			</Button>
		</div>
	);
}











function Steps( {
	current,
	reached,
	all = false,
	onPick,
}: {
	current: Step;
	reached: Step;
	all?: boolean;
	onPick?: ( step: Step ) => void;
} ) {
	const last = STEPS.indexOf( reached );
	return (
		<nav aria-label={ __( 'Restore steps', 'blubiq' ) }>
			<ol className="zz-onboarding__steps zz-bk-steps">
				{ STEPS.map( ( item, i ) => {
					const isCurrent = item === current && ! all;
					const done = all || i < STEPS.indexOf( current );
					const reachable = !! onPick && ! isCurrent && i <= last;
					const content = (
						<>
							<span className="zz-onboarding__step-number">
								{ done && ! isCurrent ? (
									<Icon name="check" size={ 14 } />
								) : (
									i + 1
								) }
							</span>
							{ stepLabel( item ) }
							{ done && ! isCurrent && (
								<span className="screen-reader-text">
									{ __( '(done)', 'blubiq' ) }
								</span>
							) }
						</>
					);
					return (
						<li
							key={ item }
							className={ [
								isCurrent && 'is-current',
								done && 'is-done',
								reachable && 'is-reachable',
							]
								.filter( Boolean )
								.join( ' ' ) }
							aria-current={ isCurrent ? 'step' : undefined }
						>
							{ reachable ? (
								<button
									type="button"
									className="zz-onboarding__step-button"
									onClick={ () => onPick?.( item ) }
								>
									{ content }
								</button>
							) : (
								<span className="zz-onboarding__step-label">
									{ content }
								</span>
							) }
						</li>
					);
				} ) }
			</ol>
		</nav>
	);
}

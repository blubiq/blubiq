






import { useState } from 'react';
import { Button, Modal } from '@wordpress/components';
import { ProSlot } from '../../proSlots';
import { __, _n, sprintf, _x } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { DataTable, type DataColumn } from '../../ui/DataTable';
import { InfoToggle } from '../../ui/InfoTip';
import { confirmMessage } from '../../ui/confirm';
import { Card, Pill } from '../../pixels/admin/ui';
import { errorText } from '../../security/admin/api';
import { backupApi } from './api';
import { useBackup } from './context';
import {
	bytes,
	dateTime,
	fileUrl,
	partLabel,
	providerLabel,
	setTypeLabel,
	sourceLabel,
} from './format';
import { BrowseDialog } from './BrowseDialog';
import { PushForm } from './migration';
import {
	ActionButton,
	ActionMenu,
	Empty,
	PartBadges,
	LockDialog,
	tierItem,
	tierOf,
	WhereList,
	type MenuItem,
} from './parts';
import { busyReason, useJob } from './useJob';
import type { BackupSet } from './types';
import { Skeleton } from '../../ui/Loader';







const dependentsOf = (
	set: BackupSet,
	sets: BackupSet[] | null
): BackupSet[] =>
	( sets ?? [] ).filter( ( other ) =>
		( other.incremental?.needs ?? [] ).includes( set.id )
	);






const dependentsText = ( count: number ): string =>
	sprintf(
		/* translators: %d: Number of incremental backups. */
		_n(
			'This backup has %d incremental backup that depends on it: that one is deleted too.',
			'This backup has %d incremental backups that depend on it: those are deleted too.',
			count,
			'blubiq'
		),
		count
	);








function RemoveModal( {
	set,
	onClose,
}: {
	set: BackupSet;
	onClose: ( deleted: boolean ) => void;
} ) {
	const { notify, sets } = useBackup();
	const dependents = dependentsOf( set, sets ).length;
	
	const [ remote, setRemote ] = useState( ! set.local );
	const names = set.remotes
		.map( ( item ) => item.label || providerLabel( item.provider ) )
		.join( ', ' );
	const remove = async () => {
		try {
			await backupApi.remove( set.id, remote, dependents > 0 );
			notify( __( 'Backup deleted.', 'blubiq' ) );
			onClose( true );
		} catch ( error ) {
			notify(
				errorText(
					error,
					__( 'Could not delete it: try again.', 'blubiq' )
				),
				'error'
			);
		}
	};
	return (
		<Modal
			title={ _x(
				'Delete this backup?',
				'backup sets, delete question',
				'blubiq'
			) }
			className="zz-modal zz-bk-modal"
			onRequestClose={ () => onClose( false ) }
		>
			<p>
				{ set.local
					? __(
							'The parts on the server are deleted and can’t be recovered.',
							'blubiq'
						)
					: __(
							'The backup is only in external storage: it is deleted from there and can’t be recovered.',
							'blubiq'
						) }
			</p>
			{ set.locked && (
				<p className="zz-bk-modal__warn">
					<Icon name="lock" size={ 16 } />
					{ __( 'It is one of the backups kept forever.', 'blubiq' ) }
				</p>
			) }
			{ dependents > 0 && (
				<p className="zz-bk-modal__warn">
					<Icon name="triangle-alert" size={ 16 } />
					{ dependentsText( dependents ) }
				</p>
			) }
			{ set.local && (
				<InfoToggle
					label={ sprintf(
						/* translators: %s: Archive names. */
						__( 'Also delete from storage (%s)', 'blubiq' ),
						names
					) }
					info={ __(
						'Without this, the copy in storage stays and you can still restore it.',
						'blubiq'
					) }
					checked={ remote }
					onChange={ setRemote }
				/>
			) }
			<div className="zz-bk-modal__actions">
				<Button variant="tertiary" onClick={ () => onClose( false ) }>
					{ __( 'Cancel', 'blubiq' ) }
				</Button>
				<ActionButton
					variant="primary"
					danger
					icon="trash"
					onClick={ remove }
				>
					{ __( 'Delete', 'blubiq' ) }
				</ActionButton>
			</div>
		</Modal>
	);
}













function SetActions( {
	set,
	onPush,
	onRemove,
	onBrowse,
	onInstaller,
	onRecover,
	onDiff,
}: {
	set: BackupSet;
	onPush: () => void;
	onRemove: () => void;
	onBrowse: () => void;
	onInstaller: () => void;
	onRecover: () => void;
	onDiff: () => void;
} ) {
	const { config, status, sets, go, refresh, notify } = useBackup();
	const control = useJob();
	const busy = control.running ? busyReason() : '';
	const notLocal = set.local
		? ''
		: __(
				'It’s only in storage: download it to the server first.',
				'blubiq'
			);
	
	const partial = set.incremental
		? __(
				'This is an incremental backup: to migrate or download everything in one file, use a full backup.',
				'blubiq'
			)
		: '';
	const dependents = dependentsOf( set, sets ).length;
	const startJob = async (
		action: () => Promise< Parameters< typeof control.start >[ 0 ] >
	) => {
		try {
			control.start( await action() );
		} catch ( error ) {
			notify(
				errorText(
					error,
					__( 'It didn’t start: try again.', 'blubiq' )
				),
				'error'
			);
		}
	};

	const lock = async () => {
		try {
			await backupApi.lock( set.id, ! set.locked );
			notify(
				set.locked
					? __(
							'The backup goes back to normal retention.',
							'blubiq'
						)
					: __(
							'The backup stays forever: automatic cleanup won’t delete it.',
							'blubiq'
						)
			);
			await refresh();
		} catch ( error ) {
			notify(
				errorText(
					error,
					__( 'It didn’t work: try again.', 'blubiq' )
				),
				'error'
			);
		}
	};

	const remove = async () => {
		if ( set.remotes.length ) {
			onRemove();
			return;
		}
		const ok = await confirmMessage(
			[
				set.locked
					? __(
							'Delete this backup? It is one of those kept forever. The parts on the server are deleted and can’t be recovered.',
							'blubiq'
						)
					: __(
							'Delete this backup? The parts on the server are deleted and can’t be recovered.',
							'blubiq'
						),
				dependents > 0 ? dependentsText( dependents ) : '',
			]
				.filter( Boolean )
				.join( ' ' ),
			{ confirmLabel: __( 'Delete', 'blubiq' ), tone: 'danger' }
		);
		if ( ! ok ) {
			return;
		}
		try {
			await backupApi.remove( set.id, false, dependents > 0 );
			notify( __( 'Backup deleted.', 'blubiq' ) );
			await refresh();
		} catch ( error ) {
			notify(
				errorText(
					error,
					__( 'Could not delete it: try again.', 'blubiq' )
				),
				'error'
			);
		}
	};

	const downloads: MenuItem[] = set.local
		? [
				{
					key: '__all',
					label: __( 'Everything in one file', 'blubiq' ),
					help: __(
						'A .zip with all the parts: handy for migrating.',
						'blubiq'
					),
					icon: 'download',
					reason: partial,
					href: fileUrl( config.downloadUrl, set.id, '__all' ),
				},
				...set.files.map( ( file ) => ( {
					key: file.name,
					label: file.name,
					help: `${ partLabel( file.part ) } · ${ bytes( file.size ) }`,
					icon: 'file-text',
					href: fileUrl( config.downloadUrl, set.id, file.name ),
				} ) ),
			]
		: set.remotes.map( ( remote ) => ( {
				key: `fetch-${ remote.archive }`,
				label: sprintf(
					/* translators: %s: Archive name. */
					__( 'Download to the server from %s', 'blubiq' ),
					remote.label || providerLabel( remote.provider )
				),
				help: __(
					'Then you download it to your computer too.',
					'blubiq'
				),
				icon: 'download',
				reason: busy,
				onSelect: () =>
					void startJob( () =>
						backupApi.fetch( remote.archive, set.id )
					),
			} ) );

	const targets = status.archives.filter(
		( archive ) =>
			! set.remotes.some( ( remote ) => remote.archive === archive.id )
	);
	
	let noPages = '';
	if ( ! set.parts.includes( 'database' ) ) {
		noPages = __( 'This backup does not have the database.', 'blubiq' );
	} else if ( ! set.local ) {
		noPages = notLocal;
	}
	
	const restoreParts = tierOf( config.tiers, 'restore_parts' );
	const diffTier = tierOf( config.tiers, 'diff' );
	const installerTier = tierOf( config.tiers, 'installer' );
	const more: MenuItem[] = [
		{
			key: 'recover',
			label: __( 'Recover a page', 'blubiq' ),
			help: __(
				'A page as it was in this backup, as a new version or a new draft.',
				'blubiq'
			),
			icon: 'file-pen',
			...tierItem( restoreParts, noPages ),
			onSelect: onRecover,
		},
		{
			key: 'diff',
			label: __( 'Compare', 'blubiq' ),
			help: __(
				'What changed compared with another backup or the current site.',
				'blubiq'
			),
			icon: 'split',
			...tierItem( diffTier ),
			onSelect: onDiff,
		},
		{
			key: 'verify',
			label: __( 'Test the restore', 'blubiq' ),
			help: __(
				'Checks every file and imports the database into test tables, without touching the site.',
				'blubiq'
			),
			icon: 'check',
			reason: busy,
			onSelect: () => void startJob( () => backupApi.verify( set.id ) ),
		},
		{
			key: 'browse',
			label: __( 'Browse files', 'blubiq' ),
			help: __(
				'Put back in place or download only some files and folders.',
				'blubiq'
			),
			icon: 'search',
			...tierItem( restoreParts, busy ),
			onSelect: onBrowse,
		},
		...targets.map( ( archive ) => ( {
			key: `send-${ archive.id }`,
			label: sprintf(
				/* translators: %s: Archive name. */
				__( 'Send to %s', 'blubiq' ),
				archive.label
			),
			help: providerLabel( archive.provider ),
			icon: 'send',
			reason: notLocal || busy,
			onSelect: () =>
				void startJob( () => backupApi.send( set.id, archive.id ) ),
		} ) ),
		...( status.archives.length
			? []
			: [
					{
						key: 'archives',
						label: __( 'Send to external storage…', 'blubiq' ),
						help: __(
							'First connect a storage in Destinations.',
							'blubiq'
						),
						icon: 'send',
						onSelect: () => go( 'destinations' ),
					},
				] ),
		{
			key: 'installer',
			label: __( 'Package for an empty server', 'blubiq' ),
			help: __(
				'Installer and archive to upload via FTP, without WordPress.',
				'blubiq'
			),
			icon: 'upload',
			...tierItem( installerTier ),
			onSelect: onInstaller,
		},
		{
			key: 'push',
			label: __( 'Send to another site', 'blubiq' ),
			help: __( 'With the migration key of the new site.', 'blubiq' ),
			icon: 'route',
			reason: notLocal || partial || busy,
			onSelect: onPush,
		},
		{
			key: 'lock',
			label: set.locked
				? __( 'Don’t keep forever', 'blubiq' )
				: __( 'Keep forever', 'blubiq' ),
			help: set.locked
				? __( 'Automatic cleanup will be able to delete it.', 'blubiq' )
				: __( 'Automatic cleanup won’t delete it.', 'blubiq' ),
			icon: set.locked ? 'unlock' : 'lock',
			onSelect: () => void lock(),
		},
		{
			key: 'log',
			label: __( 'Log', 'blubiq' ),
			help: __( 'The jobs of this backup.', 'blubiq' ),
			icon: 'file-text',
			onSelect: () => go( 'log', set.id ),
		},
		{
			key: 'remove',
			label: __( 'Delete', 'blubiq' ),
			icon: 'trash',
			danger: true,
			reason: busy,
			onSelect: () => void remove(),
		},
	];

	return (
		<div className="zz-bk-actions">
			<ActionButton
				icon="rotate-ccw-clock"
				reason={ busy }
				onClick={ () => go( 'restore', set.id ) }
			>
				{ __( 'Reset', 'blubiq' ) }
			</ActionButton>
			<ActionMenu
				label={ __( 'Download', 'blubiq' ) }
				icon="download"
				items={ downloads }
			/>
			<ActionMenu
				label={ __( 'More actions', 'blubiq' ) }
				icon="ellipsis"
				iconOnly
				items={ more }
			/>
		</div>
	);
}







function SetFlags( { set }: { set: BackupSet } ) {
	const { config } = useBackup();
	let verifiedText = '';
	if ( set.verified ) {
		verifiedText = set.verified.ok
			? sprintf(
					/* translators: %s: Date. */
					__( 'Restore tested on %s: all good.', 'blubiq' ),
					dateTime( set.verified.time, config.timezone )
				)
			: sprintf(
					/* translators: 1: Date, 2: Reason. */
					__( 'Restore test failed on %1$s: %2$s', 'blubiq' ),
					dateTime( set.verified.time, config.timezone ),
					set.verified.message
				);
	}

	return (
		<span className="zz-bk-flags">
			{ set.locked && (
				<span
					className="zz-bk-flag"
					title={ __( 'Kept forever', 'blubiq' ) }
				>
					<Icon name="lock" size={ 15 } />
					<span className="screen-reader-text">
						{ __( 'Kept forever', 'blubiq' ) }
					</span>
				</span>
			) }
			{ set.verified && (
				<span
					className={ `zz-bk-flag${
						set.verified.ok ? ' is-ok' : ' is-error'
					}` }
					title={ verifiedText }
				>
					<Icon
						name={ set.verified.ok ? 'check' : 'triangle-alert' }
						size={ 15 }
					/>
					<span className="screen-reader-text">{ verifiedText }</span>
				</span>
			) }
			{ set.encrypted && (
				<span
					className="zz-bk-flag"
					title={ __( 'Encrypted', 'blubiq' ) }
				>
					<Icon name="shield" size={ 15 } />
					<span className="screen-reader-text">
						{ __( 'Encrypted', 'blubiq' ) }
					</span>
				</span>
			) }
		</span>
	);
}

export function SetsView() {
	const { sets, go, refresh, config } = useBackup();
	const [ pushFor, setPushFor ] = useState< BackupSet | null >( null );
	const [ removeFor, setRemoveFor ] = useState< BackupSet | null >( null );
	const [ browseFor, setBrowseFor ] = useState< BackupSet | null >( null );
	const [ installerFor, setInstallerFor ] = useState< BackupSet | null >(
		null
	);
	const [ recoverFor, setRecoverFor ] = useState< BackupSet | null >( null );
	const [ diffFor, setDiffFor ] = useState< BackupSet | null >( null );

	if ( sets === null ) {
		return (
			<Card title={ __( 'Backup', 'blubiq' ) }>
				<Skeleton
					shape="table"
					count={ 5 }
					label={ __( 'Reading the backup list…', 'blubiq' ) }
				/>
			</Card>
		);
	}

	if ( ! sets.length ) {
		return (
			<Card title={ __( 'Backup', 'blubiq' ) }>
				<Empty icon="layers" title={ __( 'No backups yet', 'blubiq' ) }>
					<p className="zz-px-muted">
						{ __(
							'The first backup saves the whole site: database, media, plugins and themes. For a small site a few minutes are enough.',
							'blubiq'
						) }
					</p>
					<div className="zz-px-actions">
						<Button
							variant="primary"
							className="zz-bk-btn"
							onClick={ () => go( 'overview' ) }
						>
							<Icon name="download" size={ 16 } />
							{ __( 'Make the first backup', 'blubiq' ) }
						</Button>
						<Button
							variant="secondary"
							className="zz-bk-btn"
							onClick={ () => go( 'restore' ) }
						>
							{ __(
								'I already have a backup to restore',
								'blubiq'
							) }
						</Button>
					</div>
				</Empty>
			</Card>
		);
	}

	const columns: DataColumn< BackupSet >[] = [
		{
			key: 'created',
			label: __( 'Date', 'blubiq' ),
			value: ( set ) => set.created,
			format: ( value ) => dateTime( value, config.timezone ),
			render: ( set ) => (
				<>
					<strong className="zz-bk-date">
						{ dateTime( set.created, config.timezone ) }
					</strong>
					{ set.label && (
						<span className="zz-bk-note">{ set.label }</span>
					) }
				</>
			),
		},
		{
			key: 'type',
			label: __( 'Type', 'blubiq' ),
			value: ( set ) => setTypeLabel( set.type ),
			render: ( set ) => {
				const source = sourceLabel( set.source );
				return (
					<span className="zz-bk-type">
						<Pill tone="off">{ setTypeLabel( set.type ) }</Pill>
						{ set.incremental && (
							<span
								title={ sprintf(
									/* translators: %d: Position after the full backup. */
									__(
										'Changed files only: number %d after the full backup.',
										'blubiq'
									),
									set.incremental.length
								) }
							>
								<Pill tone="ok">
									{ __( 'Incremental', 'blubiq' ) }
								</Pill>
							</span>
						) }
						{ source && <Pill tone="warn">{ source }</Pill> }
					</span>
				);
			},
		},
		{
			key: 'parts',
			label: __( 'Parts', 'blubiq' ),
			value: ( set ) => set.parts.map( partLabel ).join( ', ' ),
			render: ( set ) => <PartBadges parts={ set.parts } />,
		},
		{
			key: 'size',
			label: __( 'Size', 'blubiq' ),
			numeric: true,
			className: 'zz-bk-nowrap',
			value: ( set ) => set.size,
			format: ( value ) => bytes( value ),
			render: ( set ) => bytes( set.size ),
		},
		{
			key: 'where',
			label: __( 'Where', 'blubiq' ),
			render: ( set ) => <WhereList set={ set } />,
		},
		{
			key: 'flags',
			label: __( 'Status', 'blubiq' ),
			hideLabel: true,
			render: ( set ) => <SetFlags set={ set } />,
		},
		{
			key: 'actions',
			label: __( 'Actions', 'blubiq' ),
			hideLabel: true,
			actions: true,
			className: 'zz-bk-row-actions',
			render: ( set ) => (
				<SetActions
					set={ set }
					onPush={ () => setPushFor( set ) }
					onRemove={ () => setRemoveFor( set ) }
					onBrowse={ () => setBrowseFor( set ) }
					onInstaller={ () => setInstallerFor( set ) }
					onRecover={ () => setRecoverFor( set ) }
					onDiff={ () => setDiffFor( set ) }
				/>
			),
		},
	];

	return (
		<div className="zz-px-view zz-bk-sets">
			<Card
				title={ __( 'Backup', 'blubiq' ) }
				sub={ __(
					'Each backup has one file per part of the site (database, media, plugins…): it also opens without blubiq, with a program for zip files.',
					'blubiq'
				) }
				actions={
					<>
						{   }
						<Button
							variant="tertiary"
							onClick={ () => setDiffFor( sets[ 0 ] ) }
						>
							<Icon name="split" size={ 16 } />
							{ __( 'Compare', 'blubiq' ) }
						</Button>
						<Button
							variant="secondary"
							onClick={ () => go( 'overview' ) }
						>
							<Icon name="plus" size={ 16 } />
							{ __( 'Make a backup', 'blubiq' ) }
						</Button>
					</>
				}
			>
				<DataTable
					label={ __( 'Backup', 'blubiq' ) }
					id="backup-sets"
					className="zz-bk-table"
					columns={ columns }
					rows={ sets }
					rowKey={ ( set ) => set.id }
					sortBy="created"
					sortDesc
				/>
			</Card>
			{ pushFor && (
				<Modal
					title={ __( 'Send to another site', 'blubiq' ) }
					className="zz-modal zz-bk-modal"
					onRequestClose={ () => setPushFor( null ) }
				>
					<ol className="zz-bk-steps-text">
						<li>
							{ __(
								'On the new site, install blubiq and open bqMagic › bqBackup › Restore and migrate › From another site.',
								'blubiq'
							) }
						</li>
						<li>
							{ __(
								'Click “Generate the key” and copy it.',
								'blubiq'
							) }
						</li>
						<li>
							{ __(
								'Paste it below: the backup goes from this server to the new one.',
								'blubiq'
							) }
						</li>
					</ol>
					<PushForm
						set={ pushFor }
						onSent={ () => setPushFor( null ) }
					/>
				</Modal>
			) }
			{ browseFor && (
				<BrowseDialog
					set={ browseFor }
					onClose={ () => setBrowseFor( null ) }
				/>
			) }
			{ recoverFor && (
				<ProSlot
					name="backup.recover"
					set={ recoverFor }
					onClose={ () => setRecoverFor( null ) }
					fallback={
						<LockDialog
							feature="restore_parts"
							title={ __( 'Recover a page', 'blubiq' ) }
							onClose={ () => setRecoverFor( null ) }
						/>
					}
				/>
			) }
			{ diffFor && (
				<ProSlot
					name="backup.diff"
					set={ diffFor }
					onClose={ () => setDiffFor( null ) }
					fallback={
						<LockDialog
							feature="diff"
							title={ __( 'Compare', 'blubiq' ) }
							onClose={ () => setDiffFor( null ) }
						/>
					}
				/>
			) }
			{ installerFor && (
				<ProSlot
					name="backup.installer"
					set={ installerFor }
					onClose={ () => setInstallerFor( null ) }
					fallback={
						<LockDialog
							feature="installer"
							title={ __(
								'Package for an empty server',
								'blubiq'
							) }
							onClose={ () => setInstallerFor( null ) }
						/>
					}
				/>
			) }
			{ removeFor && (
				<RemoveModal
					set={ removeFor }
					onClose={ ( deleted ) => {
						setRemoveFor( null );
						if ( deleted ) {
							void refresh();
						}
					} }
				/>
			) }
		</div>
	);
}

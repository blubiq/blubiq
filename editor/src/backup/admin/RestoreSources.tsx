














import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Notice, TextControl } from '@wordpress/components';
import { __, _n, sprintf } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { Select } from '../../ui/Select';
import { radioKeyDown } from '../../ui/controls';
import { confirmMessage } from '../../ui/confirm';
import { Pill } from '../../pixels/admin/ui';
import { Progress } from '../../cache/admin/ui';
import { errorText } from '../../security/admin/api';
import { backupApi } from './api';
import { useBackup } from './context';
import {
	bytes,
	dateTime,
	filesCount,
	importKindLabel,
	setTypeLabel,
	sourceLabel,
} from './format';
import { MigrationKeyPanel, PushForm } from './migration';
import {
	ActionButton,
	ArchiveLogo,
	Empty,
	PartBadges,
	WhereList,
} from './parts';
import { busyReason, useJob } from './useJob';
import type { BackupJob, ImportFile, RemoteSet } from './types';
import { Skeleton } from '../../ui/Loader';

 
export type Source = 'list' | 'upload' | 'ftp' | 'remote' | 'cloud' | 'key';

 
const ACCEPT = '.zip,.gz,.wpress,.sql';






const wait = ( ms: number ) =>
	new Promise< void >( ( resolve ) => window.setTimeout( resolve, ms ) );












async function uploadFile(
	file: File,
	chunkBytes: number,
	signal: AbortSignal,
	onProgress: ( done: number ) => void
): Promise< string > {
	const size = Math.max( 64 * 1024, chunkBytes );
	let offset = 0;
	let failures = 0;
	for (;;) {
		const body = new FormData();
		body.append( 'name', file.name );
		body.append( 'offset', String( offset ) );
		body.append( 'size', String( file.size ) );
		body.append( 'chunk', file.slice( offset, offset + size ), file.name );
		try {
			const response = await backupApi.upload( body, signal );
			failures = 0;
			onProgress( response.received );
			if ( response.done || response.received >= file.size ) {
				return response.name || file.name;
			}
			offset = response.received;
		} catch ( error ) {
			if ( signal.aborted || ++failures > 3 ) {
				throw error;
			}
			await wait( 2000 * failures );
		}
	}
}








export function SourcePicker( {
	value,
	onChange,
}: {
	value: Source;
	onChange: ( source: Source ) => void;
} ) {
	const { config } = useBackup();
	const options: {
		value: Source;
		icon: string;
		logo?: string;
		label: string;
		help: string;
	}[] = [
		{
			value: 'list',
			icon: 'layers',
			label: __( 'A backup of this site', 'blubiq' ),
			help: __(
				'From the list: on the server or in the storage locations.',
				'blubiq'
			),
		},
		{
			value: 'upload',
			icon: 'upload',
			label: __( 'A file from your computer', 'blubiq' ),
			help: __(
				'Even several GB, and also from UpdraftPlus, All-in-One or Duplicator.',
				'blubiq'
			),
		},
		{
			value: 'ftp',
			icon: 'paperclip',
			label: __( 'A file copied via FTP', 'blubiq' ),
			help: __(
				'For huge files: you copy it to the right folder yourself.',
				'blubiq'
			),
		},
		{
			value: 'remote',
			icon: 'globe',
			label: __( 'From an external storage', 'blubiq' ),
			help: __(
				'Google Drive, Dropbox, S3, FTP…: the server downloads it.',
				'blubiq'
			),
		},
		{
			value: 'cloud',
			icon: 'layers',
			logo: config.cloudLogo,
			label: __( 'From another site in the Cloud', 'blubiq' ),
			help: __(
				'The backups of your account’s other sites in bqBackup Cloud.',
				'blubiq'
			),
		},
		{
			value: 'key',
			icon: 'route',
			label: __( 'From another site', 'blubiq' ),
			help: __( 'With the migration key, server to server.', 'blubiq' ),
		},
	];
	return (
		<div
			className="zz-bk-sources"
			role="radiogroup"
			aria-label={ __( 'Where the backup comes from', 'blubiq' ) }
		>
			{ options.map( ( option, index ) => {
				const checked = option.value === value;
				return (
					<button
						key={ option.value }
						type="button"
						role="radio"
						aria-checked={ checked }
						tabIndex={ checked ? 0 : -1 }
						className={ `zz-bk-source${ checked ? ' is-checked' : '' }` }
						onClick={ () => onChange( option.value ) }
						onKeyDown={ ( event ) =>
							radioKeyDown(
								event,
								index,
								options.length,
								( next ) => onChange( options[ next ].value )
							)
						}
					>
						<span className="zz-bk-source__icon" aria-hidden="true">
							{ option.logo ? (
								<ArchiveLogo logo={ option.logo } size={ 20 } />
							) : (
								<Icon name={ option.icon } size={ 20 } />
							) }
						</span>
						<strong>{ option.label }</strong>
						<small>{ option.help }</small>
					</button>
				);
			} ) }
		</div>
	);
}








export function SetPicker( {
	value,
	onChange,
}: {
	value: string;
	onChange: ( set: string ) => void;
} ) {
	const { sets, config, go } = useBackup();
	if ( sets === null ) {
		return (
			<Skeleton
				shape="table"
				count={ 4 }
				label={ __( 'Reading the backup list…', 'blubiq' ) }
			/>
		);
	}
	if ( ! sets.length ) {
		return (
			<Empty
				icon="layers"
				title={ __( 'No backups in the list', 'blubiq' ) }
			>
				<p className="zz-px-muted">
					{ __(
						'Make one in the Overview, or choose another route above: a file, a storage or another site.',
						'blubiq'
					) }
				</p>
				<Button variant="secondary" onClick={ () => go( 'overview' ) }>
					{ __( 'Make a backup', 'blubiq' ) }
				</Button>
			</Empty>
		);
	}
	const sorted = [ ...sets ].sort( ( a, b ) => b.created - a.created );
	return (
		<div
			className="zz-bk-setpick"
			role="radiogroup"
			aria-label={ __( 'Backup to restore', 'blubiq' ) }
		>
			{ sorted.map( ( set, index ) => {
				const checked = set.id === value;
				const focusable = checked || ( ! value && index === 0 );
				const source = sourceLabel( set.source );
				return (
					<button
						key={ set.id }
						type="button"
						role="radio"
						aria-checked={ checked }
						tabIndex={ focusable ? 0 : -1 }
						className={ `zz-bk-setpick__item${ checked ? ' is-checked' : '' }` }
						onClick={ () => onChange( set.id ) }
						onKeyDown={ ( event ) =>
							radioKeyDown(
								event,
								index,
								sorted.length,
								( next ) => onChange( sorted[ next ].id )
							)
						}
					>
						<span
							className="zz-bk-setpick__radio"
							aria-hidden="true"
						/>
						<span className="zz-bk-setpick__main">
							<strong>
								{ dateTime( set.created, config.timezone ) }
								{ set.encrypted && (
									<Icon name="shield" size={ 14 } />
								) }
							</strong>
							<span className="zz-bk-setpick__meta">
								<Pill tone="off">
									{ setTypeLabel( set.type ) }
								</Pill>
								{ source && (
									<Pill tone="warn">{ source }</Pill>
								) }
								{ set.label && (
									<span className="zz-px-muted">
										{ set.label }
									</span>
								) }
							</span>
							<PartBadges parts={ set.parts } />
						</span>
						<span className="zz-bk-setpick__side">
							<strong>{ bytes( set.size ) }</strong>
							<WhereList set={ set } />
						</span>
					</button>
				);
			} ) }
		</div>
	);
}










export function ImportsList( {
	reload = 0,
	onJob,
	ftp = false,
}: {
	reload?: number;
	onJob: ( job: BackupJob ) => void;
	ftp?: boolean;
} ) {
	const { status, config, notify } = useBackup();
	const control = useJob();
	const [ files, setFiles ] = useState< ImportFile[] | null >( null );
	const [ error, setError ] = useState( '' );

	const load = useCallback( async () => {
		setError( '' );
		try {
			const response = await backupApi.imports();
			setFiles( response.files );
		} catch ( failure ) {
			setFiles( [] );
			setError(
				errorText(
					failure,
					__( 'The folder couldn’t be read.', 'blubiq' )
				)
			);
		}
	}, [] );

	useEffect( () => {
		void load();
	}, [ load, reload ] );

	const use = async ( file: ImportFile ) => {
		try {
			onJob( await backupApi.importFile( file.name ) );
		} catch ( failure ) {
			notify(
				errorText(
					failure,
					__( 'The file can’t be read: try again.', 'blubiq' )
				),
				'error'
			);
		}
	};

	const remove = async ( file: ImportFile ) => {
		const ok = await confirmMessage(
			sprintf(
				/* translators: %s: File name. */
				__(
					'Delete %s from the folder? The file is deleted from the server.',
					'blubiq'
				),
				file.name
			),
			{ confirmLabel: __( 'Delete', 'blubiq' ), tone: 'danger' }
		);
		if ( ! ok ) {
			return;
		}
		try {
			await backupApi.removeImport( file.name );
			notify( __( 'File deleted.', 'blubiq' ) );
			await load();
		} catch ( failure ) {
			notify(
				errorText(
					failure,
					__( 'It didn’t work: try again.', 'blubiq' )
				),
				'error'
			);
		}
	};

	return (
		<div className="zz-bk-imports">
			{ ftp && (
				<div className="zz-bk-ftp">
					<p>
						{ __(
							'With an FTP program (for example FileZilla) or the host’s file manager, copy the backup file to this site folder:',
							'blubiq'
						) }
					</p>
					<code className="zz-bk-path">{ status.importDir }</code>
					<p className="zz-px-muted">
						{ __(
							'Good for huge files, which would take too long from the browser. For UpdraftPlus, copy all the files of the same backup (database, plugins, themes, uploads, others); for All-in-One the .wpress file; for Duplicator the package’s _archive.zip file.',
							'blubiq'
						) }
					</p>
				</div>
			) }
			<div className="zz-bk-imports__head">
				<strong>{ __( 'Files ready on the server', 'blubiq' ) }</strong>
				<Button
					variant="tertiary"
					className="zz-bk-btn"
					onClick={ () => void load() }
				>
					<Icon name="refresh" size={ 15 } />
					{ __( 'Refresh', 'blubiq' ) }
				</Button>
			</div>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			{ files === null && (
				<Skeleton
					shape="table"
					count={ 4 }
					label={ __( 'Looking in the folder…', 'blubiq' ) }
				/>
			) }
			{ files && ! files.length && ! error && (
				<p className="zz-px-muted">
					{ ftp
						? __(
								'The folder is empty. Copy the file and click “Refresh”.',
								'blubiq'
							)
						: __( 'No file uploaded.', 'blubiq' ) }
				</p>
			) }
			{ !! files?.length && (
				<ul className="zz-bk-files">
					{ files.map( ( file ) => {
						let reason = '';
						if ( file.kind === 'unknown' ) {
							reason = __(
								'This doesn’t look like a backup blubiq can read.',
								'blubiq'
							);
						} else if ( control.running ) {
							reason = busyReason();
						}
						return (
							<li key={ file.name }>
								<span className="zz-bk-files__name">
									<Icon name="file-text" size={ 16 } />
									<strong>{ file.name }</strong>
								</span>
								<span className="zz-bk-files__meta">
									<Pill
										tone={
											file.kind === 'unknown'
												? 'error'
												: 'ok'
										}
									>
										{ importKindLabel( file.kind ) }
									</Pill>
									<span className="zz-px-muted">
										{ bytes( file.size ) }
										{ ' · ' }
										{ dateTime(
											file.modified,
											config.timezone
										) }
									</span>
								</span>
								<span className="zz-bk-files__actions">
									<ActionButton
										variant="primary"
										reason={ reason }
										onClick={ () => use( file ) }
									>
										{ __( 'Use this file', 'blubiq' ) }
									</ActionButton>
									<ActionButton
										variant="tertiary"
										icon="trash"
										reason={
											control.running ? busyReason() : ''
										}
										onClick={ () => remove( file ) }
									>
										{ __( 'Delete', 'blubiq' ) }
									</ActionButton>
								</span>
							</li>
						);
					} ) }
				</ul>
			) }
			{ !! files?.some( ( file ) => file.kind === 'updraftplus' ) && (
				<p className="zz-px-muted">
					{ __(
						'For an UpdraftPlus backup, choose one of its files: blubiq also picks up the others from the same backup.',
						'blubiq'
					) }
				</p>
			) }
		</div>
	);
}









export function UploadPanel( {
	onJob,
}: {
	onJob: ( job: BackupJob ) => void;
} ) {
	const { config, notify } = useBackup();
	const control = useJob();
	const [ progress, setProgress ] = useState< {
		name: string;
		done: number;
		total: number;
		index: number;
		count: number;
	} | null >( null );
	const [ error, setError ] = useState( '' );
	const [ reload, setReload ] = useState( 0 );
	const [ dragging, setDragging ] = useState( false );
	const abort = useRef< AbortController | null >( null );
	const input = useRef< HTMLInputElement >( null );

	
	useEffect( () => () => abort.current?.abort(), [] );

	const upload = async ( list: File[] ) => {
		if ( ! list.length || abort.current ) {
			return;
		}
		setError( '' );
		const controller = new AbortController();
		abort.current = controller;
		const names: string[] = [];
		try {
			for ( let index = 0; index < list.length; index++ ) {
				const file = list[ index ];
				setProgress( {
					name: file.name,
					done: 0,
					total: file.size,
					index,
					count: list.length,
				} );
				names.push(
					await uploadFile(
						file,
						config.chunkBytes,
						controller.signal,
						( done ) =>
							setProgress( {
								name: file.name,
								done,
								total: file.size,
								index,
								count: list.length,
							} )
					)
				);
			}
		} catch ( failure ) {
			if ( controller.signal.aborted ) {
				notify( __( 'Upload canceled.', 'blubiq' ) );
			} else {
				setError(
					errorText(
						failure,
						__(
							'The upload stopped: try again, it will restart from the beginning of the file.',
							'blubiq'
						)
					)
				);
			}
			return;
		} finally {
			abort.current = null;
			setProgress( null );
			if ( input.current ) {
				input.current.value = '';
			}
		}
		setReload( ( value ) => value + 1 );
		if ( names.length === 1 ) {
			try {
				onJob( await backupApi.importFile( names[ 0 ] ) );
			} catch ( failure ) {
				setError(
					errorText(
						failure,
						__(
							'The file arrived but can’t be read: choose it from the list below.',
							'blubiq'
						)
					)
				);
			}
		} else {
			notify(
				sprintf(
					/* translators: %d: Uploaded files. */
					_n(
						'%d file uploaded.',
						'%d files uploaded.',
						names.length,
						'blubiq'
					),
					names.length
				)
			);
		}
	};

	const busy = !! progress;
	return (
		<div className="zz-bk-upload">
			{   }
			{  }
			<div
				className={ `zz-bk-drop${ dragging ? ' is-over' : '' }${
					busy ? ' is-busy' : ''
				}` }
				onDragOver={ ( event ) => {
					event.preventDefault();
					setDragging( true );
				} }
				onDragLeave={ () => setDragging( false ) }
				onDrop={ ( event ) => {
					event.preventDefault();
					setDragging( false );
					if ( ! busy && ! control.running ) {
						void upload( Array.from( event.dataTransfer.files ) );
					}
				} }
			>
				<span className="zz-bk-drop__icon" aria-hidden="true">
					<Icon name="upload" size={ 24 } />
				</span>
				<strong>{ __( 'Drag the backup file here', 'blubiq' ) }</strong>
				<span className="zz-px-muted">
					{ __(
						'A bqBackup .zip (also “All in one file”), an All-in-One .wpress, a Duplicator package’s _archive.zip, or UpdraftPlus’s .gz and .zip files (all together).',
						'blubiq'
					) }
				</span>
				<input
					ref={ input }
					type="file"
					className="screen-reader-text"
					id="zz-bk-file"
					accept={ ACCEPT }
					multiple
					disabled={ busy || control.running }
					onChange={ ( event ) =>
						void upload( Array.from( event.target.files ?? [] ) )
					}
				/>
				<Button
					variant="secondary"
					className="zz-bk-btn"
					disabled={ busy || control.running }
					accessibleWhenDisabled
					title={ control.running ? busyReason() : undefined }
					onClick={ () => input.current?.click() }
				>
					<Icon name="upload" size={ 16 } />
					{ __( 'Choose the file', 'blubiq' ) }
				</Button>
			</div>
			{ progress && (
				<div className="zz-bk-upload__progress">
					<Progress
						value={ progress.done }
						total={ Math.max( 1, progress.total ) }
						label={
							progress.count > 1
								? sprintf(
										/* translators: 1: File, 2: Total files, 3: Name, 4: Received, 5: Size. */
										__(
											'File %1$d of %2$d: %3$s (%4$s of %5$s)',
											'blubiq'
										),
										progress.index + 1,
										progress.count,
										progress.name,
										bytes( progress.done ),
										bytes( progress.total )
									)
								: sprintf(
										/* translators: 1: Name, 2: Received, 3: Size. */
										__( '%1$s: %2$s of %3$s', 'blubiq' ),
										progress.name,
										bytes( progress.done ),
										bytes( progress.total )
									)
						}
					/>
					<Button
						variant="tertiary"
						className="zz-bk-btn"
						onClick={ () => abort.current?.abort() }
					>
						<Icon name="x" size={ 15 } />
						{ __( 'Cancel the upload', 'blubiq' ) }
					</Button>
				</div>
			) }
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			<ImportsList reload={ reload } onJob={ onJob } />
		</div>
	);
}









export function RemotePanel( {
	onJob,
	onChoose,
}: {
	onJob: ( job: BackupJob ) => void;
	onChoose: ( set: string ) => void;
} ) {
	const { status, config, go, notify } = useBackup();
	const control = useJob();
	const [ archive, setArchive ] = useState( status.archives[ 0 ]?.id ?? '' );
	const [ sets, setSets ] = useState< RemoteSet[] | null >( null );
	const [ error, setError ] = useState( '' );
	const [ phrase, setPhrase ] = useState( '' );

	const load = useCallback( async ( id: string ) => {
		if ( ! id ) {
			return;
		}
		setSets( null );
		setError( '' );
		try {
			const response = await backupApi.remote( id );
			setSets( response.sets );
		} catch ( failure ) {
			setSets( [] );
			setError(
				errorText(
					failure,
					__( 'The storage isn’t responding: try again.', 'blubiq' )
				)
			);
		}
	}, [] );

	useEffect( () => {
		void load( archive );
	}, [ archive, load ] );

	if ( ! status.archives.length ) {
		return (
			<Empty
				icon="globe"
				title={ __( 'No storage connected', 'blubiq' ) }
			>
				<p className="zz-px-muted">
					{ __(
						'Connect the storage where the backups are (the same as the old site’s, if you’re migrating).',
						'blubiq'
					) }
				</p>
				<Button
					variant="secondary"
					onClick={ () => go( 'destinations' ) }
				>
					{ __( 'Connect a storage', 'blubiq' ) }
				</Button>
			</Empty>
		);
	}

	const fetch = async ( set: RemoteSet ) => {
		try {
			onJob( await backupApi.fetch( archive, set.id, phrase ) );
		} catch ( failure ) {
			notify(
				errorText(
					failure,
					__( 'It didn’t start: try again.', 'blubiq' )
				),
				'error'
			);
		}
	};

	return (
		<div className="zz-bk-remote">
			<div className="zz-px-fields">
				<Select
					label={ __( 'Archive', 'blubiq' ) }
					value={ archive }
					options={ status.archives.map( ( item ) => ( {
						value: item.id,
						label: item.where
							? `${ item.label } · ${ item.where }`
							: item.label,
					} ) ) }
					onChange={ setArchive }
				/>
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					type="password"
					autoComplete="off"
					label={ __( 'Encrypted backups passphrase', 'blubiq' ) }
					help={ __(
						'Only if it’s different from the one saved on this site: in the storage, the manifest of encrypted backups is encrypted too.',
						'blubiq'
					) }
					value={ phrase }
					onChange={ setPhrase }
				/>
			</div>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			{ sets === null && ! error && (
				<Skeleton
					shape="table"
					count={ 4 }
					label={ __(
						'Reading the backups in the storage…',
						'blubiq'
					) }
				/>
			) }
			{ sets && ! sets.length && ! error && (
				<p className="zz-px-muted">
					{ __(
						'There are no bqBackup backups in this storage (folders starting with bqbackup-).',
						'blubiq'
					) }
				</p>
			) }
			{ !! sets?.length && (
				<ul className="zz-bk-files">
					{ [ ...sets ]
						.sort( ( a, b ) => b.created - a.created )
						.map( ( set ) => (
							<li key={ set.id }>
								<span className="zz-bk-files__name">
									<Icon name="layers" size={ 16 } />
									<strong>
										{ dateTime(
											set.created,
											config.timezone
										) }
									</strong>
								</span>
								<span className="zz-bk-files__meta">
									<span className="zz-px-muted">
										{ bytes( set.size ) }
										{ ' · ' }
										{ filesCount( set.files ) }
									</span>
									{ set.local && (
										<Pill tone="ok">
											{ __(
												'Already on the server',
												'blubiq'
											) }
										</Pill>
									) }
								</span>
								<span className="zz-bk-files__actions">
									{ set.local ? (
										<ActionButton
											variant="primary"
											reason={
												control.running
													? busyReason()
													: ''
											}
											onClick={ () => onChoose( set.id ) }
										>
											{ __(
												'Use this backup',
												'blubiq'
											) }
										</ActionButton>
									) : (
										<ActionButton
											variant="primary"
											icon="download"
											reason={
												control.running
													? busyReason()
													: ''
											}
											onClick={ () => fetch( set ) }
										>
											{ __(
												'Download to the server',
												'blubiq'
											) }
										</ActionButton>
									) }
								</span>
							</li>
						) ) }
				</ul>
			) }
		</div>
	);
}







export function KeyPanel( {
	onArrived,
}: {
	onArrived: ( set: string ) => void;
} ) {
	return (
		<div className="zz-bk-keys">
			<section className="zz-bk-keys__side">
				<h3>
					<span className="zz-bk-keys__tag">
						{ __( 'New site', 'blubiq' ) }
					</span>
					{ __(
						'This is the site you’re moving everything to',
						'blubiq'
					) }
				</h3>
				<MigrationKeyPanel onArrived={ onArrived } />
			</section>
			<section className="zz-bk-keys__side">
				<h3>
					<span className="zz-bk-keys__tag is-old">
						{ __( 'Old site', 'blubiq' ) }
					</span>
					{ __( 'This is the site to move', 'blubiq' ) }
				</h3>
				<p className="zz-px-muted">
					{ __(
						'Paste the key the new site gave you and choose the backup: it goes straight from this server. You can also do it from Backups, in each row’s menu.',
						'blubiq'
					) }
				</p>
				<PushForm />
			</section>
		</div>
	);
}





















import { Button, Modal, TextareaControl } from '@wordpress/components';
import { useCallback, useEffect, useRef, useState } from 'react';
import { __, _n, sprintf, _x } from '../i18n';
import {
	CircleCheck,
	FingerprintPattern,
	Info,
	Lock,
	Pencil,
	Plug,
	Plus,
	RefreshCw,
	Server,
	ShieldAlert,
	Trash2,
	TriangleAlert,
} from 'lucide-static';
import { Choice } from '../ui/controls';
import { FieldLabel, InfoToggle } from '../ui/InfoTip';
import { InfoTextControl } from '../ui/InfoTextControl';
import { CopyBlock } from '../ui/CopyBlock';
import { Select } from '../ui/Select';
import { zzConfirm } from '../ui/confirm';
import {
	archivesApi,
	draftOf,
	errorText,
	LOCK_DAYS,
	LOCK_DAYS_MAX,
	lockOf,
	lockSupported,
	payloadOf,
	providerKind,
} from './api';
import type {
	ArchiveDraft,
	ArchiveFingerprint,
	ArchiveFrom,
	ArchiveNotice,
	ArchiveRow,
	ArchiveService,
	ArchivesState,
} from './types';
import '../ui/controls.css';
import './archives.css';
import { Skeleton } from '../ui/Loader';

 
interface Message {
	tone: 'ok' | 'warn' | 'error';
	text: string;
}

 
interface Fresh {
	id: string;
	warnings: string[];
	test: boolean;
}








function Glyph( { svg, size = 16 }: { svg: string; size?: number } ) {
	return (
		<span
			className="zz-arch-glyph"
			style={
				{ '--zz-arch-glyph': `${ size }px` } as React.CSSProperties
			}
			aria-hidden="true"
			
			dangerouslySetInnerHTML={ { __html: svg } }
		/>
	);
}








function Logo( {
	service,
	protocol,
}: {
	service: ArchiveService | undefined;
	protocol: string;
} ) {
	if (
		! service ||
		service.kind === 'ftp' ||
		service.kind === 'sftp' ||
		service.kind === 'webdav'
	) {
		return (
			<span className="zz-arch-logo is-server" aria-hidden="true">
				<Glyph svg={ Server } size={ 18 } />
				{ protocol && (
					<span className="zz-arch-logo__tag">{ protocol }</span>
				) }
			</span>
		);
	}
	return (
		<span className="zz-arch-logo" aria-hidden="true">
			{ service.logo ? <img src={ service.logo } alt="" /> : null }
		</span>
	);
}








function Pill( {
	tone,
	children,
}: {
	tone: 'ok' | 'warn' | 'error' | 'off';
	children: React.ReactNode;
} ) {
	return <span className={ `zz-arch-pill is-${ tone }` }>{ children }</span>;
}






const needsFingerprint = ( row: ArchiveRow ): boolean =>
	row.provider === 'sftp' &&
	! row.fingerprint &&
	!! row.host &&
	!! row.user &&
	( row.auth === 'key' ? row.privateKey : row.password );







function status(
	row: ArchiveRow,
	service: ArchiveService | undefined
): { tone: 'ok' | 'warn' | 'error'; text: string } {
	if ( service && ! service.available ) {
		return { tone: 'error', text: __( 'Not available', 'blubiq' ) };
	}
	if ( providerKind( row.provider ) === 'oauth' ) {
		if ( row.token ) {
			return { tone: 'ok', text: __( 'Connected', 'blubiq' ) };
		}
		return row.error === 'revoked'
			? { tone: 'error', text: __( 'Connection lost', 'blubiq' ) }
			: { tone: 'warn', text: __( 'To connect', 'blubiq' ) };
	}
	if ( row.ready ) {
		return { tone: 'ok', text: __( 'Ready', 'blubiq' ) };
	}
	return needsFingerprint( row )
		? { tone: 'warn', text: __( 'Fingerprint to confirm', 'blubiq' ) }
		: { tone: 'warn', text: __( 'Incomplete', 'blubiq' ) };
}







function missing( draft: ArchiveDraft, row: ArchiveRow | null ): string {
	const kind = providerKind( draft.provider );
	if ( kind === 's3' && ! draft.bucket.trim() ) {
		return __( 'Enter the bucket name.', 'blubiq' );
	}
	if (
		kind === 's3' &&
		draft.lock !== 'off' &&
		lockSupported( draft.provider, draft.endpoint )
	) {
		const days = Number( draft.lockDays.trim() );
		if ( ! Number.isInteger( days ) || days < 1 || days > LOCK_DAYS_MAX ) {
			return sprintf(
				/* translators: %d: Maximum days. */
				__( 'Enter the lock days, from 1 to %d.', 'blubiq' ),
				LOCK_DAYS_MAX
			);
		}
	}
	
	if ( kind === 'webdav' ) {
		if ( ! /^https:\/\/[^/\s]+/i.test( draft.endpoint.trim() ) ) {
			return __( 'Enter the WebDAV address, with https://.', 'blubiq' );
		}
		if ( ! draft.user.trim() ) {
			return __( 'Enter the user.', 'blubiq' );
		}
		const sameUrl =
			!! row &&
			row.provider === 'webdav' &&
			row.endpoint === draft.endpoint.trim().replace( /\/+$/, '' );
		return draft.password || ( sameUrl && row?.password )
			? ''
			: __( 'Enter the password.', 'blubiq' );
	}
	if ( kind !== 'ftp' && kind !== 'sftp' ) {
		return '';
	}
	if ( ! draft.host.trim() ) {
		return __( 'Enter the server.', 'blubiq' );
	}
	if ( ! draft.user.trim() ) {
		return __( 'Enter the user.', 'blubiq' );
	}
	
	const same =
		!! row &&
		row.provider === draft.provider &&
		row.host === draft.host.trim().toLowerCase() &&
		( row.port || '' ) === ( draft.port.trim() || row.port || '' );
	if ( kind === 'sftp' && draft.auth === 'key' ) {
		return draft.privateKey.trim() || ( same && row?.privateKey )
			? ''
			: __( 'Paste the private key.', 'blubiq' );
	}
	return draft.password || ( same && row?.password )
		? ''
		: __( 'Enter the password.', 'blubiq' );
}








export function ArchivesPanel( {
	from,
	onChange,
}: {
	from: ArchiveFrom;
	onChange?: ( archives: ArchiveRow[] ) => void;
} ) {
	const [ state, setState ] = useState< ArchivesState | null >( null );
	const [ failure, setFailure ] = useState( '' );
	const [ notice, setNotice ] = useState< ArchiveNotice | null >( null );
	const [ adding, setAdding ] = useState( false );
	const [ fresh, setFresh ] = useState< Fresh | null >( null );
	const changed = useRef( onChange );
	changed.current = onChange;

	const update = useCallback( ( archives: ArchiveRow[] ) => {
		setState( ( current ) =>
			current ? { ...current, archives } : current
		);
		changed.current?.( archives );
	}, [] );

	useEffect( () => {
		let live = true;
		archivesApi
			.list()
			.then( ( loaded ) => {
				if ( live ) {
					setState( loaded );
					setNotice( loaded.notice );
					changed.current?.( loaded.archives );
				}
			} )
			.catch( ( error: unknown ) => {
				if ( live ) {
					setFailure(
						errorText(
							error,
							__(
								'The storage locations can’t be read: reload the page.',
								'blubiq'
							)
						)
					);
				}
			} );
		return () => {
			live = false;
		};
	}, [] );

	if ( failure ) {
		return (
			<div className="zz-arch">
				<p className="zz-arch-note is-error" role="alert">
					{ failure }
				</p>
			</div>
		);
	}
	if ( ! state ) {
		return (
			<div className="zz-arch">
				<Skeleton
					shape="cards"
					count={ 6 }
					label={ __( 'Reading the storage locations…', 'blubiq' ) }
				/>
			</div>
		);
	}

	const saved = ( next: Fresh, archives: ArchiveRow[] ) => {
		update( archives );
		setFresh( next );
		setAdding( false );
	};
	const full = state.archives.length >= state.max;

	return (
		<div className="zz-arch">
			{ notice && (
				<div
					className={ `zz-arch-note ${
						notice.ok ? 'is-ok' : 'is-error'
					}` }
					role="status"
				>
					<Glyph svg={ notice.ok ? CircleCheck : TriangleAlert } />
					<span>{ notice.message }</span>
					<button
						type="button"
						className="zz-arch-note__close"
						aria-label={ __( 'Close', 'blubiq' ) }
						onClick={ () => setNotice( null ) }
					>
						×
					</button>
				</div>
			) }
			<div className="zz-arch-list">
				{ state.archives.map( ( row ) => (
					<ArchiveCard
						key={ row.id }
						row={ row }
						services={ state.services }
						from={ from }
						fresh={ fresh?.id === row.id ? fresh : null }
						onFresh={ () => setFresh( null ) }
						onSaved={ saved }
						onArchives={ update }
					/>
				) ) }
				{ adding && (
					<ArchiveCard
						row={ null }
						services={ state.services }
						from={ from }
						fresh={ null }
						onFresh={ () => setFresh( null ) }
						onSaved={ saved }
						onArchives={ update }
						onClose={ () => setAdding( false ) }
					/>
				) }
			</div>
			{ ! state.archives.length && ! adding && (
				<div className="zz-arch-empty">
					<Glyph svg={ Server } size={ 22 } />
					<p>
						{ __(
							'No storage yet. Add one: Google Drive, Dropbox, OneDrive, pCloud, an S3-compatible service, your own FTP or SFTP server, or a WebDAV like Nextcloud.',
							'blubiq'
						) }
					</p>
				</div>
			) }
			<div className="zz-arch-foot">
				<Button
					variant="secondary"
					onClick={ () => setAdding( true ) }
					disabled={ adding || full }
				>
					<Glyph svg={ Plus } />
					{ __( 'Add a storage', 'blubiq' ) }
				</Button>
				<span className="zz-arch-muted">
					{ full
						? sprintf(
								/* translators: %d: Maximum archives. */
								__(
									'%d storage locations at most: remove one to add another.',
									'blubiq'
								),
								state.max
							)
						: sprintf(
								/* translators: 1: Saved archives, 2: Maximum archives. */
								__(
									'%1$d of %2$d storage locations',
									'blubiq'
								),
								state.archives.length,
								state.max
							) }
				</span>
			</div>
			{   }
			<p className="zz-arch-message is-info zz-arch-help">
				<Glyph svg={ Info } />
				<span>
					{ __(
						'Google Drive, Dropbox, OneDrive and pCloud: consent goes through Zen0lab’s connection service, which first asks you to confirm it’s your site, keeps the apps’ secrets and stores nothing. Then files go from the site straight to the service. Passwords, secrets and keys stay on the server, encrypted, and never come back to this page.',
						'blubiq'
					) }
				</span>
			</p>
		</div>
	);
}














function ArchiveCard( {
	row,
	services,
	from,
	fresh,
	onFresh,
	onSaved,
	onArchives,
	onClose,
}: {
	row: ArchiveRow | null;
	services: ArchiveService[];
	from: ArchiveFrom;
	fresh: Fresh | null;
	onFresh: () => void;
	onSaved: ( fresh: Fresh, archives: ArchiveRow[] ) => void;
	onArchives: ( archives: ArchiveRow[] ) => void;
	onClose?: () => void;
} ) {
	const [ editing, setEditing ] = useState( ! row );
	const [ draft, setDraft ] = useState< ArchiveDraft >( () =>
		draftOf( row )
	);
	const [ busy, setBusy ] = useState( '' );
	const [ message, setMessage ] = useState< Message | null >( null );
	const [ warnings, setWarnings ] = useState< string[] >( [] );
	const [ print, setPrint ] = useState< ArchiveFingerprint | null >( null );
	const service = services.find(
		( item ) => item.id === ( editing ? draft.provider : row?.provider )
	);
	const dirty =
		editing &&
		JSON.stringify( payloadOf( draft ) ) !==
			JSON.stringify( payloadOf( draftOf( row, draft.provider ) ) );

	
	useEffect( () => {
		if ( ! dirty ) {
			return undefined;
		}
		const stay = ( event: BeforeUnloadEvent ) => {
			event.preventDefault();
		};
		window.addEventListener( 'beforeunload', stay );
		return () => window.removeEventListener( 'beforeunload', stay );
	}, [ dirty ] );

	const test = useCallback( async () => {
		if ( ! row ) {
			return;
		}
		setBusy( 'test' );
		setMessage( null );
		setPrint( null );
		try {
			const out = await archivesApi.test( row.id );
			if ( out.fingerprint ) {
				setPrint( out.fingerprint );
				setMessage( {
					tone: out.fingerprint.changed ? 'error' : 'warn',
					text: out.message,
				} );
			} else {
				setMessage( { tone: 'ok', text: out.message } );
			}
		} catch ( error ) {
			setMessage( {
				tone: 'error',
				text: errorText( error, __( 'The test failed.', 'blubiq' ) ),
			} );
		} finally {
			setBusy( '' );
		}
	}, [ row ] );

	
	useEffect( () => {
		if ( ! fresh ) {
			return;
		}
		setWarnings( fresh.warnings );
		onFresh();
		if ( fresh.test ) {
			void test();
		}
	}, [ fresh, onFresh, test ] );

	const connect = async ( id: string ) => {
		setBusy( 'connect' );
		try {
			const { url } = await archivesApi.connect( id, from );
			window.location.assign( url );
		} catch ( error ) {
			setMessage( {
				tone: 'error',
				text: errorText(
					error,
					__( 'The connection won’t open.', 'blubiq' )
				),
			} );
			setBusy( '' );
		}
	};

	const save = async ( andConnect: boolean ) => {
		const problem = missing( draft, row );
		if ( problem ) {
			setMessage( { tone: 'error', text: problem } );
			return;
		}
		setBusy( 'save' );
		setMessage( null );
		try {
			const out = await archivesApi.save( payloadOf( draft ) );
			const kind = providerKind( draft.provider );
			const next = out.archives.find( ( item ) => item.id === out.id );
			if ( andConnect ) {
				try {
					const { url } = await archivesApi.connect( out.id, from );
					
					window.location.assign( url );
					return;
				} catch ( error ) {
					
					out.warnings.push(
						errorText(
							error,
							__( 'The connection won’t open.', 'blubiq' )
						)
					);
				}
			}
			setEditing( false );
			setDraft( draftOf( next ?? null ) );
			setBusy( '' );
			onSaved(
				{
					id: out.id,
					warnings: out.warnings,
					
					test:
						! andConnect &&
						kind !== 'oauth' &&
						!! next &&
						( next.ready || !! needsFingerprint( next ) ),
				},
				out.archives
			);
		} catch ( error ) {
			setMessage( {
				tone: 'error',
				text: errorText( error, __( 'Saving failed.', 'blubiq' ) ),
			} );
			setBusy( '' );
		}
	};

	const trust = async () => {
		if ( ! row || ! print ) {
			return;
		}
		if (
			print.changed &&
			! ( await zzConfirm( {
				title: __( 'Accept the new fingerprint?', 'blubiq' ),
				text: __(
					'Do it only if you know the server has changed (new server, SSH reinstalled). Otherwise someone could pose as your server and receive your password and files.',
					'blubiq'
				),
				confirmLabel: __( 'Accept the new fingerprint', 'blubiq' ),
				tone: 'danger',
			} ) )
		) {
			return;
		}
		setBusy( 'trust' );
		try {
			const out = await archivesApi.trust(
				row.id,
				print.value,
				print.keyType
			);
			onArchives( out.archives );
			setPrint( out.fingerprint ?? null );
			setMessage( {
				tone: out.ok ? 'ok' : 'error',
				text: out.ok
					? sprintf(
							/* translators: %s: Test result. */
							__( 'Fingerprint confirmed. %s', 'blubiq' ),
							out.message
						)
					: out.message,
			} );
		} catch ( error ) {
			setMessage( {
				tone: 'error',
				text: errorText(
					error,
					__( 'The fingerprint can’t be saved.', 'blubiq' )
				),
			} );
		} finally {
			setBusy( '' );
		}
	};

	const remove = async () => {
		if ( ! row ) {
			return;
		}
		const sure = await zzConfirm( {
			title: sprintf(
				/* translators: %s: Archive name. */
				__( 'Remove “%s”?', 'blubiq' ),
				row.label
			),
			text: __(
				'Files already sent stay in the storage. With Google Drive and Dropbox, blubiq also revokes the permission; for OneDrive and pCloud, remove it yourself from your account’s connected apps.',
				'blubiq'
			),
			confirmLabel: __( 'Remove the storage', 'blubiq' ),
			tone: 'danger',
		} );
		if ( ! sure ) {
			return;
		}
		setBusy( 'delete' );
		try {
			const out = await archivesApi.remove( row.id );
			onArchives( out.archives );
		} catch ( error ) {
			setMessage( {
				tone: 'error',
				text: errorText(
					error,
					__( 'The storage can’t be removed.', 'blubiq' )
				),
			} );
			setBusy( '' );
		}
	};

	const cancel = () => {
		if ( ! row ) {
			onClose?.();
			return;
		}
		setDraft( draftOf( row ) );
		setEditing( false );
		setMessage( null );
	};

	const pill = row ? status( row, service ) : null;
	const protocol = editing ? protocolOf( draft ) : ( row?.protocol ?? '' );

	return (
		<section
			className={ `zz-arch-card${ editing ? ' is-editing' : '' }` }
			aria-label={ row ? row.label : __( 'New storage', 'blubiq' ) }
		>
			<header className="zz-arch-card__head">
				<Logo service={ service } protocol={ protocol } />
				<div className="zz-arch-card__title">
					<h3>{ row ? row.label : __( 'New storage', 'blubiq' ) }</h3>
					{ row && (
						<p className="zz-arch-muted">
							{ service?.kind === 'ftp' ||
							service?.kind === 'sftp' ||
							service?.kind === 'webdav'
								? row.protocol
								: ( service?.name ?? row.provider ) }
							{ ' · ' }
							<span className="zz-arch-where">{ row.where }</span>
						</p>
					) }
					{ row && !! lockText( row ) && (
						<p className="zz-arch-lock">
							<Glyph svg={ Lock } size={ 13 } />
							{ lockText( row ) }
						</p>
					) }
				</div>
				{ pill && ! editing && (
					<Pill tone={ pill.tone }>{ pill.text }</Pill>
				) }
			</header>
			{ editing ? (
				<ArchiveForm
					draft={ draft }
					row={ row }
					services={ services }
					onChange={ ( changes ) =>
						setDraft( ( current ) => ( {
							...current,
							...changes,
						} ) )
					}
				/>
			) : (
				row && <ArchiveSummary row={ row } service={ service } />
			) }
			{ !! warnings.length && (
				<ul className="zz-arch-warnings">
					{ warnings.map( ( warning ) => (
						<li key={ warning }>
							<Glyph svg={ TriangleAlert } />
							{ warning }
						</li>
					) ) }
				</ul>
			) }
			{ print && row && (
				<FingerprintBox
					print={ print }
					busy={ busy === 'trust' }
					onTrust={ trust }
					onDismiss={ () => setPrint( null ) }
				/>
			) }
			{ message && (
				<p
					className={ `zz-arch-message is-${ message.tone }` }
					role={ message.tone === 'error' ? 'alert' : 'status' }
				>
					{ message.text }
				</p>
			) }
			<div className="zz-arch-actions">
				{ editing ? (
					<>
						{ providerKind( draft.provider ) === 'oauth' &&
							service?.connect && (
								<Button
									variant="primary"
									onClick={ () => void save( true ) }
									isBusy={
										busy === 'save' || busy === 'connect'
									}
									disabled={ !! busy }
								>
									<Glyph svg={ Plug } />
									{ sprintf(
										/* translators: %s: Service (Google Drive, Dropbox…). */
										__( 'Save and connect %s', 'blubiq' ),
										service.name
									) }
								</Button>
							) }
						<Button
							variant={
								providerKind( draft.provider ) === 'oauth' &&
								service?.connect
									? 'secondary'
									: 'primary'
							}
							onClick={ () => void save( false ) }
							isBusy={ busy === 'save' }
							disabled={ !! busy || ! service?.available }
						>
							{ __( 'Save', 'blubiq' ) }
						</Button>
						<Button
							variant="tertiary"
							onClick={ cancel }
							disabled={ !! busy }
						>
							{ __( 'Cancel', 'blubiq' ) }
						</Button>
					</>
				) : (
					row && (
						<>
							{ providerKind( row.provider ) === 'oauth' && (
								<Button
									variant={
										row.token ? 'secondary' : 'primary'
									}
									onClick={ () => void connect( row.id ) }
									isBusy={ busy === 'connect' }
									disabled={ !! busy || ! service?.connect }
								>
									<Glyph svg={ Plug } />
									{ row.token
										? sprintf(
												/* translators: %s: Service (Google Drive, Dropbox…). */
												__(
													'Connect %s again',
													'blubiq'
												),
												service?.name ?? row.provider
											)
										: sprintf(
												/* translators: %s: Service (Google Drive, Dropbox…). */
												__( 'Connect %s', 'blubiq' ),
												service?.name ?? row.provider
											) }
								</Button>
							) }
							{ ( row.ready || needsFingerprint( row ) ) && (
								<Button
									variant="secondary"
									onClick={ () => void test() }
									isBusy={ busy === 'test' }
									disabled={ !! busy }
								>
									<Glyph svg={ RefreshCw } />
									{ needsFingerprint( row )
										? __(
												'Test and show the fingerprint',
												'blubiq'
											)
										: _x(
												'Test the connection',
												'backup and machine views',
												'blubiq'
											) }
								</Button>
							) }
							<Button
								variant="tertiary"
								onClick={ () => {
									setDraft( draftOf( row ) );
									setEditing( true );
									setMessage( null );
									setWarnings( [] );
									setPrint( null );
								} }
								disabled={ !! busy }
							>
								<Glyph svg={ Pencil } />
								{ __( 'Edit', 'blubiq' ) }
							</Button>
							<Button
								variant="tertiary"
								isDestructive
								onClick={ () => void remove() }
								isBusy={ busy === 'delete' }
								disabled={ !! busy }
							>
								<Glyph svg={ Trash2 } />
								{ __( 'Delete', 'blubiq' ) }
							</Button>
						</>
					)
				) }
			</div>
			{ ! editing &&
				row &&
				providerKind( row.provider ) === 'oauth' &&
				! service?.connect && (
					<p className="zz-arch-muted">
						{ sprintf(
							/* translators: %s: Service. */
							__(
								'Coming soon: the connection with %s goes through the Zen0lab service, which doesn’t offer it yet.',
								'blubiq'
							),
							service?.name ?? row.provider
						) }
					</p>
				) }
		</section>
	);
}






function protocolOf( draft: ArchiveDraft ): string {
	if ( draft.provider === 'sftp' ) {
		return 'SFTP';
	}
	if ( draft.provider === 'ftp' ) {
		return draft.tls ? 'FTPS' : 'FTP';
	}
	return draft.provider === 'webdav' ? 'WebDAV' : '';
}






function lockText( row: ArchiveRow ): string {
	const lock = lockOf( row.lock );
	if ( lock === 'off' ) {
		return '';
	}
	const days = parseInt( row.lockDays, 10 ) || LOCK_DAYS;
	return sprintf(
		/* translators: 1: Days, 2: Mode (Governance or Compliance). */
		_n( 'Lock %1$d day, %2$s', 'Lock %1$d days, %2$s', days, 'blubiq' ),
		days,
		lock === 'compliance' ? 'Compliance' : 'Governance'
	);
}








function ArchiveSummary( {
	row,
	service,
}: {
	row: ArchiveRow;
	service: ArchiveService | undefined;
} ) {
	const kind = providerKind( row.provider );
	const items: { label: string; value: string }[] = [];
	if ( kind === 'oauth' ) {
		items.push( {
			label: __( 'Account', 'blubiq' ),
			value: row.token
				? [ row.email, row.connectedText ]
						.filter( Boolean )
						.join( ' · ' ) || __( 'Connected', 'blubiq' )
				: __(
						'To connect: until there is an account, the storage doesn’t appear among the choices.',
						'blubiq'
					),
		} );
	}
	if ( kind === 'webdav' ) {
		items.push( {
			label: __( 'Address', 'blubiq' ),
			value: `${ row.user ? `${ row.user } · ` : '' }${ row.endpoint }`,
		} );
	}
	if ( kind === 'ftp' || kind === 'sftp' ) {
		items.push( {
			label: __( 'Server', 'blubiq' ),
			value: `${ row.user ? `${ row.user }@` : '' }${ row.host }${
				row.port ? `:${ row.port }` : ''
			}`,
		} );
	}
	if ( kind === 'sftp' ) {
		items.push( {
			label: __( 'Login', 'blubiq' ),
			value:
				row.auth === 'key'
					? __( 'Private key', 'blubiq' )
					: __( 'Password', 'blubiq' ),
		} );
		items.push( {
			label: __( 'Server fingerprint', 'blubiq' ),
			value: row.fingerprint
				? `${ row.fingerprint }${
						row.keyType ? ` (${ row.keyType })` : ''
					}`
				: __( 'To be confirmed with the connection test', 'blubiq' ),
		} );
	}
	if ( kind === 'ftp' && row.tls === '0' ) {
		items.push( {
			label: __( 'Encryption', 'blubiq' ),
			value: __(
				'None: password and files travel in the clear',
				'blubiq'
			),
		} );
	}
	return (
		<>
			{ !! items.length && (
				<dl className="zz-arch-summary">
					{ items.map( ( item ) => (
						<div key={ item.label }>
							<dt>{ item.label }</dt>
							<dd>{ item.value }</dd>
						</div>
					) ) }
				</dl>
			) }
			{ kind === 'oauth' && row.error === 'revoked' && (
				<p className="zz-arch-message is-error">
					{ sprintf(
						/* translators: %s: Service. */
						__(
							'%s no longer accepts the connection (consent removed, password changed or account closed): connect it again.',
							'blubiq'
						),
						service?.name ?? row.provider
					) }
				</p>
			) }
			{ service && ! service.available && (
				<p className="zz-arch-message is-error">{ service.reason }</p>
			) }
			{ service?.note && kind !== 'oauth' && (
				<p className="zz-arch-muted">{ service.note }</p>
			) }
		</>
	);
}










function FingerprintBox( {
	print,
	busy,
	onTrust,
	onDismiss,
}: {
	print: ArchiveFingerprint;
	busy: boolean;
	onTrust: () => void;
	onDismiss: () => void;
} ) {
	return (
		<div
			className={ `zz-arch-print${ print.changed ? ' is-changed' : '' }` }
		>
			<div className="zz-arch-print__head">
				<Glyph
					svg={ print.changed ? ShieldAlert : FingerprintPattern }
					size={ 20 }
				/>
				<strong>
					{ print.changed
						? __( 'The server fingerprint has changed', 'blubiq' )
						: __( 'Server fingerprint to confirm', 'blubiq' ) }
				</strong>
			</div>
			{ print.changed && print.known && (
				<p>
					{ __( 'Previously confirmed:', 'blubiq' ) }{ ' ' }
					<code>{ print.known }</code>
				</p>
			) }
			<p>
				{ print.changed
					? __( 'Now:', 'blubiq' )
					: sprintf(
							/* translators: %s: Key type (e.g. ssh-ed25519). */
							__( '%s key:', 'blubiq' ),
							print.keyType || 'SSH'
						) }{ ' ' }
				<code>{ print.value }</code>
			</p>
			<p className="zz-arch-muted">
				{ print.changed
					? __(
							'blubiq doesn’t send passwords, keys or files to this server until you accept the new fingerprint. Do it only if you know the server has changed.',
							'blubiq'
						)
					: __(
							'Compare it with the server’s (ask your host, or on the server: ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub). From now on blubiq only connects to a server with this fingerprint.',
							'blubiq'
						) }
			</p>
			<div className="zz-arch-actions">
				<Button
					variant={ print.changed ? 'secondary' : 'primary' }
					isDestructive={ print.changed }
					onClick={ onTrust }
					isBusy={ busy }
					disabled={ busy }
				>
					{ print.changed
						? __( 'Accept the new fingerprint', 'blubiq' )
						: __( 'I confirm the fingerprint', 'blubiq' ) }
				</Button>
				<Button
					variant="tertiary"
					onClick={ onDismiss }
					disabled={ busy }
				>
					{ __( 'Not now', 'blubiq' ) }
				</Button>
			</div>
		</div>
	);
}










function ArchiveForm( {
	draft,
	row,
	services,
	onChange,
}: {
	draft: ArchiveDraft;
	row: ArchiveRow | null;
	services: ArchiveService[];
	onChange: ( changes: Partial< ArchiveDraft > ) => void;
} ) {
	const kind = providerKind( draft.provider );
	const same = !! row && row.provider === draft.provider;
	const service = services.find( ( item ) => item.id === draft.provider );
	const unavailable = services.filter( ( item ) => ! item.available );
	const [ nasGuide, setNasGuide ] = useState( false );
	const text = (
		key: keyof ArchiveDraft,
		label: string,
		help?: string,
		extra: Partial< React.ComponentProps< typeof InfoTextControl > > = {}
	) => (
		<InfoTextControl
			label={ label }
			info={ help }
			value={ String( draft[ key ] ) }
			autoComplete="off"
			onChange={ ( value ) => onChange( { [ key ]: value } ) }
			{ ...extra }
		/>
	);
	const secret = (
		key: 'secret' | 'password' | 'passphrase',
		label: string,
		saved: boolean,
		fresh: string
	) =>
		text(
			key,
			label,
			saved
				? __(
						'Set and encrypted: enter a new one only to change it.',
						'blubiq'
					)
				: fresh,
			{ type: 'password', autoComplete: 'new-password' }
		);
	const sameServer =
		same &&
		!! row &&
		row.host === draft.host.trim().toLowerCase() &&
		( row.port || '' ) === ( draft.port.trim() || row.port || '' );

	return (
		<div className="zz-arch-form">
			<div className="zz-arch-grid">
				{ text(
					'name',
					__( 'Name', 'blubiq' ),
					__(
						'How you see it in the choices, e.g. “Backup on R2”.',
						'blubiq'
					)
				) }
				<Select
					label={ __( 'Service', 'blubiq' ) }
					value={ draft.provider }
					search="off"
					options={ services.map( ( item ) => ( {
						value: item.id,
						label: item.available
							? item.name
							: sprintf(
									/* translators: %s: Service. */
									__( '%s (not available)', 'blubiq' ),
									item.name
								),
						image: item.logo,
						disabled:
							! item.available && item.id !== draft.provider,
					} ) ) }
					info={ __(
						'Where files go: a cloud to connect (Google Drive, Dropbox, OneDrive, pCloud), an S3-compatible space (AWS, Cloudflare R2, Backblaze, Wasabi…) or your own server via FTP, SFTP or WebDAV.',
						'blubiq'
					) }
					onChange={ ( provider ) => onChange( { provider } ) }
				/>
				{ draft.provider === 'r2' &&
					text(
						'account',
						__( 'Cloudflare Account ID', 'blubiq' ),
						__(
							'32 characters, on the R2 page at the top right.',
							'blubiq'
						)
					) }
				{ kind === 'webdav' &&
					text(
						'endpoint',
						__( 'WebDAV address', 'blubiq' ),
						__(
							'E.g. https://cloud.example.com/remote.php/dav/files/anna (Nextcloud). https only.',
							'blubiq'
						),
						{ type: 'url' }
					) }
				{ kind === 'webdav' &&
					text(
						'user',
						__( 'User', 'blubiq' ),
						__(
							'The name you use to sign in to the WebDAV service (in Nextcloud, your profile’s).',
							'blubiq'
						)
					) }
				{ kind === 'webdav' &&
					secret(
						'password',
						__( 'Password (preferably an app password)', 'blubiq' ),
						same &&
							!! row?.password &&
							row.endpoint ===
								draft.endpoint.trim().replace( /\/+$/, '' ),
						__(
							'It’s saved encrypted and never leaves the server.',
							'blubiq'
						)
					) }
				{ draft.provider === 'other' &&
					text(
						'endpoint',
						__( 'Service address', 'blubiq' ),
						__(
							'E.g. https://s3.eu-central-1.wasabisys.com',
							'blubiq'
						),
						{ type: 'url' }
					) }
				{ ( draft.provider === 'aws' || draft.provider === 'other' ) &&
					text(
						'region',
						__( 'Region', 'blubiq' ),
						__(
							'E.g. eu-south-1 (Milan). For other services, the one they indicate.',
							'blubiq'
						)
					) }
				{ kind === 's3' &&
					text(
						'bucket',
						__( 'Bucket', 'blubiq' ),
						__(
							'The name of the container created in the service, e.g. site-backup.',
							'blubiq'
						)
					) }
				{ kind === 's3' &&
					text(
						'accessKey',
						__( 'Access key ID', 'blubiq' ),
						__(
							'The access key created in the service for this site: preferably one with permission on the bucket only.',
							'blubiq'
						)
					) }
				{ kind === 's3' &&
					secret(
						'secret',
						__( 'Secret access key', 'blubiq' ),
						same && !! row?.secret,
						__(
							'It’s saved encrypted and never leaves the server.',
							'blubiq'
						)
					) }
				{ ( kind === 'ftp' || kind === 'sftp' ) &&
					text(
						'host',
						__( 'Server', 'blubiq' ),
						kind === 'ftp'
							? __(
									'Name or address, e.g. ftp.example.com.',
									'blubiq'
								)
							: __(
									'Name or address, e.g. backup.example.com.',
									'blubiq'
								)
					) }
				{ ( kind === 'ftp' || kind === 'sftp' ) &&
					text(
						'port',
						__( 'Port', 'blubiq' ),
						kind === 'ftp'
							? __( 'Usually 21. Empty: 21.', 'blubiq' )
							: __( 'Usually 22. Empty: 22.', 'blubiq' ),
						{
							type: 'number',
							min: 1,
							max: 65535,
							placeholder: kind === 'ftp' ? '21' : '22',
						}
					) }
				{ ( kind === 'ftp' || kind === 'sftp' ) &&
					text(
						'user',
						__( 'User', 'blubiq' ),
						__(
							'The user for server access, the one your host gave you.',
							'blubiq'
						)
					) }
				{ ( kind === 'ftp' ||
					( kind === 'sftp' && draft.auth === 'password' ) ) &&
					secret(
						'password',
						__( 'Password', 'blubiq' ),
						sameServer && !! row?.password,
						__(
							'It’s saved encrypted and never leaves the server.',
							'blubiq'
						)
					) }
				{ text(
					'folder',
					__( 'Folder', 'blubiq' ),
					kind === 'ftp' || kind === 'sftp' || kind === 'webdav'
						? __(
								'Where this site’s files go, starting from the folder the user lands in. If it doesn’t exist, blubiq creates it.',
								'blubiq'
							)
						: __(
								'Where this site’s files go: in the bucket, or in the connected Drive, Dropbox, OneDrive or pCloud.',
								'blubiq'
							)
				) }
			</div>
			{ kind === 's3' && (
				<LockOptions
					draft={ draft }
					days={ text(
						'lockDays',
						__( 'Lock days', 'blubiq' ),
						sprintf(
							/* translators: %d: Maximum days. */
							__(
								'From 1 to %d. Each file stays locked for this many days from when it arrives in the bucket.',
								'blubiq'
							),
							LOCK_DAYS_MAX
						),
						{ type: 'number', min: 1, max: LOCK_DAYS_MAX }
					) }
					onChange={ onChange }
				/>
			) }
			{ kind === 'ftp' && (
				<div className="zz-arch-options">
					{ !! service?.available && ! service.tls && (
						<p className="zz-arch-message is-warn">
							<Glyph svg={ TriangleAlert } />
							{ service.note }
						</p>
					) }
					<Choice
						label={ __( 'Encryption', 'blubiq' ) }
						variant="segmented"
						allowUnset={ false }
						value={ draft.tls ? 'tls' : 'plain' }
						options={ [
							{
								value: 'tls',
								label: __( 'FTP with TLS (FTPS)', 'blubiq' ),
							},
							{
								value: 'plain',
								label: __( 'FTP without encryption', 'blubiq' ),
							},
						] }
						info={ __(
							'Explicit FTPS (AUTH TLS), usually on port 21. PHP doesn’t support implicit FTPS on port 990.',
							'blubiq'
						) }
						onChange={ ( value ) =>
							onChange( { tls: value !== 'plain' } )
						}
					/>
					{ ! draft.tls && (
						<p className="zz-arch-message is-warn">
							<Glyph svg={ TriangleAlert } />
							{ __(
								'Without encryption, password and files travel in the clear: anyone in between (the host’s network, a Wi-Fi) can read them. Use it only if the server doesn’t support TLS, and if you can, prefer SFTP.',
								'blubiq'
							) }
						</p>
					) }
					<InfoToggle
						label={ __( 'Passive mode', 'blubiq' ) }
						info={ __(
							'The site opens the data connection to the server too: this works almost always, even behind a firewall. Turn it off only if the server asks.',
							'blubiq'
						) }
						checked={ draft.passive }
						onChange={ ( passive ) => onChange( { passive } ) }
					/>
				</div>
			) }
			{ kind === 'sftp' && (
				<div className="zz-arch-options">
					<Choice
						label={ __( 'Login', 'blubiq' ) }
						info={ __(
							'With a password, or with a private key (more secure): the public key must be put on the server.',
							'blubiq'
						) }
						variant="segmented"
						allowUnset={ false }
						value={ draft.auth }
						options={ [
							{
								value: 'password',
								label: __( 'Password', 'blubiq' ),
							},
							{
								value: 'key',
								label: __( 'Private key', 'blubiq' ),
							},
						] }
						onChange={ ( auth ) =>
							onChange( {
								auth: auth === 'key' ? 'key' : 'password',
							} )
						}
					/>
					{ draft.auth === 'key' && (
						<div className="zz-arch-grid">
							<div className="zz-field">
								<FieldLabel
									label={ __( 'Private key', 'blubiq' ) }
									htmlFor="zz-arch-private-key"
									info={
										sameServer && row?.privateKey
											? __(
													'Set and encrypted: paste a new one only to change it.',
													'blubiq'
												)
											: __(
													'Paste the whole key file (e.g. id_ed25519): OpenSSH, PEM or PuTTY. It’s saved encrypted and never leaves the server.',
													'blubiq'
												)
									}
								/>
								<TextareaControl
									__nextHasNoMarginBottom
									id="zz-arch-private-key"
									className="zz-arch-key"
									label={ __( 'Private key', 'blubiq' ) }
									hideLabelFromVision
									rows={ 5 }
									value={ draft.privateKey }
									spellCheck={ false }
									onChange={ ( privateKey ) =>
										onChange( { privateKey } )
									}
								/>
							</div>
							{ secret(
								'passphrase',
								__( 'Key passphrase', 'blubiq' ),
								sameServer && !! row?.passphrase,
								__( 'Only if the key has one.', 'blubiq' )
							) }
						</div>
					) }
					<p className="zz-arch-message is-info">
						<Glyph svg={ FingerprintPattern } />
						<span>
							{ __(
								'After saving, blubiq tests the connection and shows you the server fingerprint to confirm: this way it never sends the password to a server posing as yours.',
								'blubiq'
							) }
						</span>
					</p>
				</div>
			) }
			{ ( kind === 'ftp' || kind === 'sftp' || kind === 'webdav' ) && (
				<p className="zz-arch-message is-info">
					<Glyph svg={ Info } />
					<span>
						{ __(
							'A NAS or a home server (internal network address) must be allowed in wp-config.php with the BLUBIQ_ARCHIVES_PRIVATE_HOSTS constant.',
							'blubiq'
						) }{ ' ' }
						<Button
							variant="link"
							className="zz-arch-inline-link"
							onClick={ () => setNasGuide( true ) }
						>
							{ __( 'Read the guide', 'blubiq' ) }
						</Button>
					</span>
				</p>
			) }
			{ ( kind === 'webdav' || kind === 'oauth' ) && !! service?.note && (
				<p className="zz-arch-message is-info">
					<Glyph svg={ Info } />
					<span>{ service.note }</span>
				</p>
			) }
			{ !! unavailable.length && (
				<ul className="zz-arch-warnings">
					{ unavailable.map( ( item ) => (
						<li key={ item.id }>
							<Glyph svg={ TriangleAlert } />
							<span>
								<strong>{ item.name }:</strong> { item.reason }
							</span>
						</li>
					) ) }
				</ul>
			) }
			{ nasGuide && <NasGuide onClose={ () => setNasGuide( false ) } /> }
		</div>
	);
}











function LockOptions( {
	draft,
	days,
	onChange,
}: {
	draft: ArchiveDraft;
	days: React.ReactNode;
	onChange: ( changes: Partial< ArchiveDraft > ) => void;
} ) {
	if ( ! lockSupported( draft.provider, draft.endpoint ) ) {
		return (
			<div className="zz-arch-options">
				<p className="zz-arch-message is-info">
					<Glyph svg={ Lock } />
					<span>
						{ __(
							'Delete lock: Cloudflare R2 doesn’t lock individual files. To protect backups, use the bucket lock rules (Bucket lock rules) in the Cloudflare dashboard: with an active rule, blubiq can’t delete locked files, and says so.',
							'blubiq'
						) }
					</span>
				</p>
			</div>
		);
	}
	return (
		<div className="zz-arch-options">
			<Choice
				label={ __( 'Delete lock', 'blubiq' ) }
				variant="segmented"
				allowUnset={ false }
				value={ draft.lock }
				options={ [
					{
						value: 'off',
						label: _x( 'Off', 'status, masculine', 'blubiq' ),
					},
					{ value: 'governance', label: 'Governance' },
					{ value: 'compliance', label: 'Compliance' },
				] }
				info={
					draft.lock === 'compliance'
						? __(
								'Compliance: no one removes the lock before it expires, not even you or the service’s support.',
								'blubiq'
							)
						: __(
								'Governance: the lock can only be removed by someone with a special permission in the service account (s3:BypassGovernanceRetention), not by the site’s keys.',
								'blubiq'
							)
				}
				onChange={ ( value ) => onChange( { lock: lockOf( value ) } ) }
			/>
			{ draft.lock !== 'off' && days }
			<p className="zz-arch-message is-info">
				<Glyph svg={ Lock } />
				<span>
					{ __(
						'Protects backups from ransomware and mistakes: an uploaded file can’t be deleted or overwritten until it expires, not even with the site’s keys. The bucket must have Object Lock enabled, which is chosen when the bucket is created (AWS S3, Backblaze B2, Wasabi, MinIO): “Test the connection” checks it. With the lock, bqBackup’s retention doesn’t delete a backup before it expires: it deletes it afterward, and meanwhile the space stays used.',
						'blubiq'
					) }
				</span>
			</p>
			{ draft.lock === 'compliance' && (
				<p className="zz-arch-message is-warn">
					<Glyph svg={ TriangleAlert } />
					{ __(
						'With Compliance, no one can shorten the lock or delete files before it expires: you pay for the space until the end. Try with a few days first.',
						'blubiq'
					) }
				</p>
			) }
		</div>
	);
}









function NasGuide( { onClose }: { onClose: () => void } ) {
	return (
		<Modal
			title={ __( 'Backups to a NAS or a home server', 'blubiq' ) }
			onRequestClose={ onClose }
			className="zz-arch-guide"
			size="medium"
		>
			<div className="zz-arch-guide__body">
				<p>
					{ __(
						'For security, blubiq doesn’t connect to internal network addresses (192.168.x.x, 10.x.x.x, 172.16–31.x.x, localhost, .lan or .local names): this way, whoever manages the site can’t use the server to snoop on the host’s network. Your own NAS (Synology, QNAP, home Nextcloud) or an office server must be allowed by hand.',
						'blubiq'
					) }
				</p>
				<ol>
					<li>
						{ __(
							'Open wp-config.php in the site’s root folder (from the host’s file manager or via FTP).',
							'blubiq'
						) }
					</li>
					<li>
						{ __(
							'Before the “That’s all, stop editing” line, add this line, with the name or address of your NAS:',
							'blubiq'
						) }
						<CopyBlock
							text="define( 'BLUBIQ_ARCHIVES_PRIVATE_HOSTS', 'nas.casa.lan' );"
							label={ __( 'Line for wp-config.php', 'blubiq' ) }
						/>
					</li>
					<li>
						{ __(
							'Several servers: separate them with a comma, e.g. “nas.casa.lan, 192.168.1.20”. With true instead of the name you allow them all (not recommended on shared hosting).',
							'blubiq'
						) }
					</li>
					<li>
						{ __(
							'Save the file and come back here: “Save” tests the connection again.',
							'blubiq'
						) }
					</li>
				</ol>
				<p className="zz-arch-message is-info">
					<Glyph svg={ Info } />
					<span>
						{ __(
							'The site must be able to reach the NAS: if the site is on a host and the NAS is at your home, you need a public address for the NAS (e.g. Synology QuickConnect or a DDNS name) with the port open on the router. In that case the address is public and the constant isn’t needed.',
							'blubiq'
						) }
					</span>
				</p>
			</div>
		</Modal>
	);
}

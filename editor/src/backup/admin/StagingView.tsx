





















import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Button, Modal, Notice, TextControl } from '@wordpress/components';
import { __, _n, sprintf, _x } from '../../i18n';
import { Collapse, Details } from '../../ui/Collapse';
import { radioKeyDown } from '../../ui/controls';
import { Icon } from '../../ui/Icon';
import { InfoToggle } from '../../ui/InfoTip';
import { Select } from '../../ui/Select';
import { TierLock } from '../../ui/TierLock';
import { ProSlot } from '../../proSlots';
import { confirmMessage } from '../../ui/confirm';
import { Card, Pill } from '../../pixels/admin/ui';
import { errorText } from '../../security/admin/api';
import { backupApi } from './api';
import { useBackup } from './context';
import { bytes, dateTime, number, partLabel } from './format';
import { ActionButton, PartsPicker, TierTag, tierOf } from './parts';
import {
	PUBLISH_PARTS,
	SITE_PUBLISH_PARTS,
	stagingApi,
	type PublishTables,
	type StagingCopy,
	type StagingCopySite,
	type StagingStatus,
} from './staging-api';
import { busyReason, useJob } from './useJob';
import {
	moreLine,
	rememberMoreHidden,
	showMoreLock,
	wasMoreHidden,
} from './stagingMore';
import type { Estimate, Part } from './types';
import './staging.css';
import { Skeleton } from '../../ui/Loader';

 
const COPY_PARTS: Part[] = [
	'database',
	'core',
	'plugins',
	'themes',
	'mu-plugins',
	'others',
];

 
const NAME = /^[a-z0-9](?:[a-z0-9-]{0,28}[a-z0-9])?$/;

 
const MAX_DELETE_ROUNDS = 60;

export function StagingView() {
	const control = useJob();
	const { notify } = useBackup();
	const [ data, setData ] = useState< StagingStatus | null >( null );
	const [ error, setError ] = useState( '' );
	
	const [ publishing, setPublishing ] = useState< string | null >( null );
	
	const [ deleting, setDeleting ] = useState< string | null >( null );
	
	const [ adding, setAdding ] = useState( false );
	
	const [ moreHidden, setMoreHidden ] = useState( wasMoreHidden );

	const load = useCallback( async () => {
		try {
			setData( await stagingApi.status() );
			setError( '' );
		} catch ( failure ) {
			setError(
				errorText(
					failure,
					__(
						'The staging copy status can’t be read: try again.',
						'blubiq'
					)
				)
			);
		}
	}, [] );

	useEffect( () => {
		void load();
	}, [ load ] );

	
	const job = control.job;
	const watched =
		job && ( job.type === 'staging' || job.type === 'publish' )
			? `${ job.id }:${ job.status }`
			: '';
	const last = useRef( watched );
	useEffect( () => {
		if ( watched !== last.current ) {
			last.current = watched;
			if ( watched && ! watched.endsWith( ':running' ) ) {
				void load();
			}
		}
	}, [ watched, load ] );

	




	const remove = async ( target: { name: string } | { prefix: string } ) => {
		const key = 'name' in target ? target.name : target.prefix;
		if ( 'name' in target ) {
			const ok = await confirmMessage(
				sprintf(
					/* translators: %s: Copy name. */
					__(
						'Delete the staging copy “%s”? Its folder and its database tables are deleted, along with everything you did in the copy. The live site and the other copies don’t change.',
						'blubiq'
					),
					target.name
				),
				{
					confirmLabel: __( 'Delete the copy', 'blubiq' ),
					tone: 'danger',
				}
			);
			if ( ! ok ) {
				return;
			}
		}
		setDeleting( key );
		try {
			for ( let round = 0; round < MAX_DELETE_ROUNDS; round++ ) {
				const response = await stagingApi.remove( target );
				setData( response.status );
				if ( response.done ) {
					let message: string = __(
						'Remaining tables removed.',
						'blubiq'
					);
					if ( response.kept ) {
						message = sprintf(
							/* translators: %s: Folder. */
							__(
								'Copy deleted, but the %s folder couldn’t be fully deleted: remove it via FTP.',
								'blubiq'
							),
							response.kept
						);
					} else if ( 'name' in target ) {
						message = __( 'Staging copy deleted.', 'blubiq' );
					}
					notify( message, response.kept ? 'error' : 'success' );
					return;
				}
			}
			notify(
				__(
					'The deletion didn’t finish: click “Delete the copy” again.',
					'blubiq'
				),
				'error'
			);
		} catch ( failure ) {
			notify(
				errorText(
					failure,
					_x(
						'Could not delete it: try again.',
						'feminine item, staging view',
						'blubiq'
					)
				),
				'error'
			);
			void load();
		} finally {
			setDeleting( null );
		}
	};

	if ( ! data ) {
		return (
			<Card title={ __( 'Staging copy', 'blubiq' ) }>
				{ error ? (
					<Notice status="error" isDismissible={ false }>
						{ error }
					</Notice>
				) : (
					<Skeleton
						shape="form"
						count={ 3 }
						label={ __( 'Reading the copy status…', 'blubiq' ) }
					/>
				) }
			</Card>
		);
	}

	if ( data.isCopy ) {
		return <InsideCopy data={ data } />;
	}

	const running =
		!! job &&
		job.status === 'running' &&
		( job.type === 'staging' || job.type === 'publish' );
	const copies = data.copies;
	const room = data.limit.used < data.limit.max;
	const chosen = copies.find( ( copy ) => copy.name === publishing );

	return (
		<div className="zz-px-view zz-bk-stg">
			<Intro />
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			{ data.leftovers.map( ( left ) => (
				<Leftovers
					key={ left.prefix }
					prefix={ left.prefix }
					count={ left.tables }
					busy={ deleting === left.prefix }
					onRemove={ () => remove( { prefix: left.prefix } ) }
				/>
			) ) }
			{ copies.map( ( copy ) =>
				copy.status === 'ready' ? (
					<ReadyCard
						key={ copy.name }
						copy={ copy }
						nginx={ data.nginx }
						busy={ deleting === copy.name }
						onPublish={ () => setPublishing( copy.name ) }
						onRemove={ () => remove( { name: copy.name } ) }
					/>
				) : (
					<Unfinished
						key={ copy.name }
						copy={ copy }
						running={ running && job?.id === copy.job?.id }
						busy={ deleting === copy.name }
						onRemove={ () => remove( { name: copy.name } ) }
					/>
				)
			) }
			{ ! copies.length && (
				<CreateCard data={ data } onCreated={ () => void load() } />
			) }
			{ !! copies.length && (
				<Card
					className="zz-bk-stg__more"
					title={ __( 'Another staging copy', 'blubiq' ) }
					sub={ <LimitLine data={ data } hidden={ moreHidden } /> }
					actions={
						room && ! adding ? (
							<ActionButton
								icon="plus"
								reason={ control.running ? busyReason() : '' }
								onClick={ () => setAdding( true ) }
							>
								{ __( 'Create another copy', 'blubiq' ) }
							</ActionButton>
						) : undefined
					}
				>
					<Collapse open={ room && adding }>
						<CreateForm
							data={ data }
							onCreated={ () => {
								setAdding( false );
								void load();
							} }
							onCancel={ () => setAdding( false ) }
						/>
					</Collapse>
					{ data.limit.more && (
						<Collapse
							open={ showMoreLock( data.limit, moreHidden ) }
						>
							<MoreLock
								more={ data.limit.more }
								onHide={ () => {
									setMoreHidden( true );
									rememberMoreHidden();
								} }
							/>
						</Collapse>
					) }
				</Card>
			) }
			{ chosen && chosen.status === 'ready' && (
				<PublishDialog
					data={ data }
					copy={ chosen }
					onClose={ () => setPublishing( null ) }
				/>
			) }
		</div>
	);
}









function LimitLine( {
	data,
	hidden,
}: {
	data: StagingStatus;
	hidden: boolean;
} ) {
	const { max, used } = data.limit;
	const text =
		max > 0
			? sprintf(
					/* translators: 1: Existing copies, 2: Maximum copies. */
					_n(
						'%1$d staging copy out of %2$d.',
						'%1$d staging copies out of %2$d.',
						used,
						'blubiq'
					),
					used,
					max
				)
			: __(
					'The staging copy isn’t available with this level.',
					'blubiq'
				);
	const line = moreLine( data.limit, hidden );
	return (
		<span className="zz-bk-stg__limit">
			{ text }
			{ line && ' ' + line }
		</span>
	);
}










function MoreLock( {
	more,
	onHide,
}: {
	more: NonNullable< StagingStatus[ 'limit' ][ 'more' ] >;
	onHide: () => void;
} ) {
	return (
		<div className="zz-bk-stg__lock">
			<TierLock
				title={ sprintf(
					/* translators: %d: Maximum copies with the level. */
					__( 'Up to %d staging copies', 'blubiq' ),
					more.max
				) }
				level={ more.tier }
				why={ more.message }
				text={ __(
					'Several copies at once, to try different updates or changes without touching the site.',
					'blubiq'
				) }
				url={ more.url }
			/>
			<Button
				variant="link"
				className="zz-bk-stg__lock-hide"
				onClick={ onHide }
			>
				{ __( 'Hide', 'blubiq' ) }
			</Button>
		</div>
	);
}

 
function Intro() {
	return (
		<Card
			className="zz-bk-stg__intro"
			title={ __( 'Staging copy', 'blubiq' ) }
			sub={ __(
				'A copy of the site in a folder on the same hosting, with its database in the same database as the site (other tables). You try an update, a new theme or a change without touching the live site; when it goes well, you publish it to the site.',
				'blubiq'
			) }
		>
			<ul className="zz-bk-stg__how">
				<li>
					<Icon name="lock" size={ 16 } />
					{ __(
						'Only people logged in with their account can see it: visitors get a page saying it’s a copy, and search engines don’t index it.',
						'blubiq'
					) }
				</li>
				<li>
					<Icon name="send" size={ 16 } />
					{ __(
						'No emails are sent from the copy and scheduled backups don’t run.',
						'blubiq'
					) }
				</li>
				<li>
					<Icon name="undo" size={ 16 } />
					{ __(
						'When you publish it, a database restore point is made first, and for 24 hours you can undo from the Overview.',
						'blubiq'
					) }
				</li>
			</ul>
		</Card>
	);
}







function InsideCopy( { data }: { data: StagingStatus } ) {
	return (
		<div className="zz-px-view zz-bk-stg">
			<Card
				className="zz-bk-stg__inside"
				title={ __( 'You are in the staging copy', 'blubiq' ) }
				sub={ __(
					'The changes you make here don’t touch the live site. When everything is fine, bring them to the live site from bqBackup on the live site: Staging copy › Publish to the site.',
					'blubiq'
				) }
			>
				<ul className="zz-bk-stg__how">
					<li>
						<Icon name="send" size={ 16 } />
						{ __(
							'The copy’s emails aren’t sent: you’ll find them in SMTP email › Log as “blocked”.',
							'blubiq'
						) }
					</li>
					<li>
						<Icon name="clock" size={ 16 } />
						{ __(
							'Scheduled backups don’t run here: the live site does them.',
							'blubiq'
						) }
					</li>
				</ul>
				{ data.live && (
					<div className="zz-px-actions">
						<Button
							variant="primary"
							className="zz-bk-btn"
							href={ data.liveAdmin }
						>
							<Icon name="arrow-up-right" size={ 16 } />
							{ __( "Open the live site's bqBackup", 'blubiq' ) }
						</Button>
						<Button
							variant="secondary"
							className="zz-bk-btn"
							href={ data.live }
						>
							{ __( 'Go to the live site', 'blubiq' ) }
						</Button>
					</div>
				) }
			</Card>
		</div>
	);
}










function Leftovers( {
	prefix,
	count,
	busy,
	onRemove,
}: {
	prefix: string;
	count: number;
	busy: boolean;
	onRemove: () => Promise< void >;
} ) {
	return (
		<Notice status="warning" isDismissible={ false }>
			<p>
				{ sprintf(
					/* translators: 1: Number of tables, 2: Prefix (bqs_). */
					__(
						'The database still has %1$d tables from an earlier staging copy (prefix %2$s).',
						'blubiq'
					),
					count,
					prefix
				) }
			</p>
			<ActionButton
				icon="trash"
				danger
				reason={ busy ? __( 'One moment…', 'blubiq' ) : '' }
				onClick={ onRemove }
			>
				{ __( 'Remove the tables', 'blubiq' ) }
			</ActionButton>
		</Notice>
	);
}








function CreateCard( {
	data,
	onCreated,
}: {
	data: StagingStatus;
	onCreated: () => void;
} ) {
	return (
		<Card
			className="zz-bk-stg__create"
			title={ <>{ __( 'Create the staging copy', 'blubiq' ) }</> }
			sub={
				<>
					{ data.network
						? __(
								'The whole network is copied: the database of all sites, WordPress, plugins, themes and, if you want, the media. It runs in short rounds: you can close the page, the work continues on the server.',
								'blubiq'
							)
						: __(
								'The database, WordPress, plugins, themes and, if you want, the media are copied. It runs in short rounds: you can close the page, the work continues on the server.',
								'blubiq'
							) }{ ' ' }
					{   }
					<LimitLine data={ data } hidden />
				</>
			}
		>
			<CreateForm data={ data } onCreated={ onCreated } />
		</Card>
	);
}









function CreateForm( {
	data,
	onCreated,
	onCancel,
}: {
	data: StagingStatus;
	onCreated: () => void;
	onCancel?: () => void;
} ) {
	const control = useJob();
	const { config } = useBackup();
	const [ name, setName ] = useState( data.name );
	const [ uploads, setUploads ] = useState( true );
	
	const [ anonymize, setAnonymize ] = useState( false );
	
	const anonymizeTier = tierOf( config.tiers, 'anonymize' );
	const [ base, setBase ] = useState< Estimate | null >( null );
	const [ media, setMedia ] = useState< Estimate | null >( null );
	const [ error, setError ] = useState( '' );

	
	useEffect( () => {
		let live = true;
		backupApi
			.estimate( COPY_PARTS )
			.then( ( next ) => live && setBase( next ) )
			.catch( () => live && setBase( null ) );
		backupApi
			.estimate( [ 'uploads' ] )
			.then( ( next ) => live && setMedia( next ) )
			.catch( () => live && setMedia( null ) );
		return () => {
			live = false;
		};
	}, [] );

	const clean = name.trim();
	const mediaBytes = uploads ? ( media?.bytes ?? 0 ) : 0;
	const need = ( base?.bytes ?? 0 ) + mediaBytes;
	const free = base?.free ?? null;
	const enough = free === null || free >= need * 1.1;

	const taken = data.copies.some( ( copy ) => copy.name === clean );
	let reason = '';
	if ( control.running ) {
		reason = busyReason();
	} else if ( data.limit.used >= data.limit.max ) {
		reason =
			data.limit.max > 0
				? __(
						'You already have all the staging copies you can have: delete one before creating another.',
						'blubiq'
					)
				: __(
						'The staging copy isn’t available with this level.',
						'blubiq'
					);
	} else if ( data.problem ) {
		reason = data.problem;
	} else if ( ! NAME.test( clean ) ) {
		reason = __(
			'The folder name can only have lowercase letters, numbers and hyphens in the middle (at most 30).',
			'blubiq'
		);
	} else if ( clean.startsWith( 'wp-' ) ) {
		reason = __(
			'WordPress already uses this name: choose another.',
			'blubiq'
		);
	} else if ( taken ) {
		reason = __(
			'A staging copy with this name already exists: choose another.',
			'blubiq'
		);
	} else if ( base && ! enough ) {
		reason = __( 'There isn’t enough space on the server.', 'blubiq' );
	}

	const create = async () => {
		setError( '' );
		try {
			const job = await stagingApi.create( clean, uploads, anonymize );
			control.start( job );
			onCreated();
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
					__( 'The copy didn’t start: try again.', 'blubiq' )
				)
			);
		}
	};

	return (
		<div className="zz-bk-stg__form">
			{ data.problem && (
				<Notice status="error" isDismissible={ false }>
					{ data.problem }
				</Notice>
			) }
			<div className="zz-px-fields zz-bk-fields">
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Folder name', 'blubiq' ) }
					value={ name }
					maxLength={ 30 }
					autoComplete="off"
					spellCheck={ false }
					disabled={ control.running }
					help={
						data.network
							? sprintf(
									/* translators: 1: Copy address, 2: Address of a network site in the copy. */
									__(
										'The copy will be at %1$s, and the network sites at %2$s',
										'blubiq'
									),
									`${ data.base }/${ clean || '…' }/`,
									`${ data.base }/${ clean || '…' }/<sito>/`
								)
							: sprintf(
									/* translators: %s: Copy address. */
									__( 'The copy will be at %s', 'blubiq' ),
									`${ data.base }/${ clean || '…' }/`
								)
					}
					onChange={ ( value ) => setName( value.toLowerCase() ) }
				/>
			</div>
			<InfoToggle
				label={
					media
						? sprintf(
								/* translators: %s: Media size. */
								__( 'Also copy the media (%s)', 'blubiq' ),
								bytes( media.bytes )
							)
						: __( 'Also copy the media', 'blubiq' )
				}
				info={ __(
					'Without the media the copy is lighter: images still show, because they are taken from the live site. The ones you upload in the copy stay in the copy.',
					'blubiq'
				) }
				checked={ uploads }
				disabled={ control.running }
				onChange={ setUploads }
			/>
			<InfoToggle
				label={ __( 'Anonymize personal data', 'blubiq' ) }
				info={ __(
					'Only in the copy: users’ emails, names and passwords (except yours), comment authors and IPs, WooCommerce order names, addresses and phone numbers, and form submissions become fake. Useful to let a collaborator try the site. A copy like this doesn’t publish the whole database to the live site.',
					'blubiq'
				) }
				extra={ <TierTag feature="anonymize" /> }
				checked={ anonymize }
				disabled={
					control.running || ( ! anonymizeTier.open && ! anonymize )
				}
				onChange={ setAnonymize }
			/>
			<div className="zz-bk-estimate" aria-live="polite">
				{ ! base && (
					<Skeleton
						shape="lines"
						count={ 1 }
						label={ __( 'Calculating the size…', 'blubiq' ) }
					/>
				) }
				{ base && (
					<>
						<span>
							{ __( 'Space needed', 'blubiq' ) }{ ' ' }
							<strong>{ bytes( need ) }</strong>
						</span>
						{ free !== null && (
							<span>
								{ __( 'Free space on the server', 'blubiq' ) }{ ' ' }
								<strong>{ bytes( free ) }</strong>
							</span>
						) }
					</>
				) }
			</div>
			{ base && ! enough && (
				<Notice status="warning" isDismissible={ false }>
					{ sprintf(
						/* translators: 1: Space required, 2: Free space. */
						__(
							'There isn’t enough space on the server: about %1$s needed, %2$s free. Try without the media, delete old backups or ask your hosting for more space.',
							'blubiq'
						),
						bytes( need * 1.1 ),
						bytes( free ?? 0 )
					) }
				</Notice>
			) }
			{ data.nginx && <NginxHelp rules={ data.nginxRules } /> }
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			<div className="zz-bk-now__actions">
				<ActionButton
					variant="primary"
					icon="copy"
					big
					reason={ reason }
					onClick={ create }
				>
					{ __( 'Create the staging copy', 'blubiq' ) }
				</ActionButton>
				{ onCancel && (
					<Button variant="tertiary" onClick={ onCancel }>
						{ __( 'Cancel', 'blubiq' ) }
					</Button>
				) }
				{ reason && ! control.running && (
					<span className="zz-px-muted">{ reason }</span>
				) }
			</div>
		</div>
	);
}







function NginxHelp( { rules }: { rules: string } ) {
	return (
		<Details
			className="zz-bk-help zz-bk-stg__nginx"
			defaultOpen={ false }
			summary={
				<>
					<Icon name="info" size={ 16 } />
					{ __(
						'The server is nginx: the copy’s permalinks',
						'blubiq'
					) }
				</>
			}
		>
			<p className="zz-px-muted">
				{ __(
					'On nginx the .htaccess rules don’t apply: without this block in the site configuration, only the home page opens in the copy and the other pages give an error. Ask your hosting (it goes before the “location /” block).',
					'blubiq'
				) }
			</p>
			<pre className="zz-bk-code">
				<code>{ rules }</code>
			</pre>
		</Details>
	);
}










function Unfinished( {
	copy,
	running,
	busy,
	onRemove,
}: {
	copy: StagingCopy;
	running: boolean;
	busy: boolean;
	onRemove: () => Promise< void >;
} ) {
	const deleting = copy.status === 'deleting';
	let text: string = __(
		'Creating the copy stopped. Resume it from the panel above, or delete what was copied.',
		'blubiq'
	);
	if ( running ) {
		text = __(
			'The copy is being created: progress is in the panel above. It can’t be opened until it’s ready.',
			'blubiq'
		);
	} else if ( deleting ) {
		text = __(
			'Deleting the copy stopped halfway: click “Delete the copy” to finish it.',
			'blubiq'
		);
	}
	return (
		<Card
			className="zz-bk-stg__card"
			title={ copyTitle( copy ) }
			status={ running ? 'off' : 'error' }
			actions={
				<Pill tone={ running ? 'warn' : 'error' }>
					{ running
						? __( 'Being created', 'blubiq' )
						: __( 'Halfway', 'blubiq' ) }
				</Pill>
			}
		>
			<p className="zz-px-muted">{ text }</p>
			<Facts copy={ copy } />
			{ ! running && (
				<div className="zz-px-actions">
					<ActionButton
						icon="trash"
						danger
						reason={ busy ? __( 'One moment…', 'blubiq' ) : '' }
						onClick={ onRemove }
					>
						{ __( 'Delete the copy', 'blubiq' ) }
					</ActionButton>
				</div>
			) }
		</Card>
	);
}







function Facts( { copy: data }: { copy: StagingCopy } ) {
	const { config } = useBackup();
	return (
		<dl className="zz-bk-facts zz-bk-stg__facts">
			<div>
				<dt>{ __( 'Address', 'blubiq' ) }</dt>
				<dd>
					{ data.status === 'ready' ? (
						<a
							href={ `${ data.url }/` }
							target="_blank"
							rel="noreferrer"
						>
							{ data.url }
						</a>
					) : (
						<code className="zz-bk-path">{ data.url }</code>
					) }
				</dd>
			</div>
			<div>
				<dt>{ __( 'Folder', 'blubiq' ) }</dt>
				<dd>
					<code className="zz-bk-path">{ data.dir }</code>
				</dd>
			</div>
			{ data.created > 0 && (
				<div>
					<dt>{ __( 'Created', 'blubiq' ) }</dt>
					<dd>{ dateTime( data.created, config.timezone ) }</dd>
				</div>
			) }
			{ data.status === 'ready' && (
				<div>
					<dt>{ __( 'Size', 'blubiq' ) }</dt>
					<dd>
						{ sprintf(
							/* translators: 1: Files size, 2: Database size. */
							__( '%1$s of files, %2$s of database', 'blubiq' ),
							bytes( data.bytes ),
							bytes( data.dbBytes )
						) }
					</dd>
				</div>
			) }
			{ data.network && (
				<div>
					<dt>{ __( 'Network', 'blubiq' ) }</dt>
					<dd>
						{ data.sites.length
							? sprintf(
									/* translators: %d: Number of sites. */
									_n(
										'Whole network: %d site',
										'Whole network: %d sites',
										data.sites.length,
										'blubiq'
									),
									data.sites.length
								)
							: __( 'Whole network', 'blubiq' ) }
					</dd>
				</div>
			) }
			<div>
				<dt>{ __( 'Tables', 'blubiq' ) }</dt>
				<dd>
					<code className="zz-bk-path">{ `${ data.prefix }…` }</code>
				</dd>
			</div>
			<div>
				<dt>{ __( 'Media', 'blubiq' ) }</dt>
				<dd>
					{ data.uploads
						? __( 'Included in the copy', 'blubiq' )
						: __(
								'Not included: images come from the live site',
								'blubiq'
							) }
				</dd>
			</div>
			{ !! data.anonymized && (
				<div>
					<dt>{ __( 'Personal data', 'blubiq' ) }</dt>
					<dd>
						{ sprintf(
							/* translators: 1: Users, 2: Comments. */
							__(
								'Anonymized: %1$s users, %2$s comments, orders and forms',
								'blubiq'
							),
							number( data.anonymized.users ),
							number( data.anonymized.comments )
						) }
					</dd>
				</div>
			) }
			{ data.published > 0 && (
				<div>
					<dt>{ __( 'Published', 'blubiq' ) }</dt>
					<dd>{ dateTime( data.published, config.timezone ) }</dd>
				</div>
			) }
		</dl>
	);
}











function ReadyCard( {
	copy: data,
	nginx,
	busy,
	onPublish,
	onRemove,
}: {
	copy: StagingCopy;
	nginx: boolean;
	busy: boolean;
	onPublish: () => void;
	onRemove: () => Promise< void >;
} ) {
	const control = useJob();
	const { go } = useBackup();
	const job = control.job;
	const published =
		!! job &&
		job.type === 'publish' &&
		job.status === 'done' &&
		job.id === data.job?.id;
	const notes = published ? ( job.result?.notes ?? [] ) : [];
	const reason = control.running ? busyReason() : '';
	
	let removeReason = reason;
	if ( ! removeReason && busy ) {
		removeReason = __( 'One moment…', 'blubiq' );
	}
	return (
		<Card
			className="zz-bk-stg__card"
			title={ copyTitle( data ) }
			status="ok"
			actions={
				<Pill tone="ok">{ _x( 'Ready', 'feminine', 'blubiq' ) }</Pill>
			}
		>
			<Facts copy={ data } />
			{ nginx && <NginxHelp rules={ data.nginxRules } /> }
			{ published && (
				<div className="zz-bk-summary zz-bk-stg__done">
					<p>
						<Icon name="check" size={ 16 } />
						{ __(
							'The copy was published to the site.',
							'blubiq'
						) }
					</p>
					{ !! notes.length && (
						<ul className="zz-bk-summary__notes">
							{ notes.map( ( note ) => (
								<li key={ note }>{ note }</li>
							) ) }
						</ul>
					) }
					<Button variant="link" onClick={ () => go( 'overview' ) }>
						{ __( 'Go to the Overview', 'blubiq' ) }
					</Button>
				</div>
			) }
			<div className="zz-px-actions zz-bk-stg__actions">
				<Button
					variant="secondary"
					className="zz-bk-btn"
					href={ `${ data.url }/` }
					target="_blank"
					rel="noreferrer"
				>
					<Icon name="arrow-up-right" size={ 16 } />
					{ __( 'Open the copy', 'blubiq' ) }
				</Button>
				<ProSlot
					name="backup.stagingPublish"
					reason={ reason }
					onPublish={ onPublish }
					fallback={
						<span className="zz-bk-stg__locked">
							{ __( 'Publish to the site', 'blubiq' ) }
							<TierTag feature="staging_publish" />
						</span>
					}
				/>
				<ActionButton
					icon="trash"
					danger
					reason={ removeReason }
					onClick={ onRemove }
				>
					{ __( 'Delete the copy', 'blubiq' ) }
				</ActionButton>
			</div>
		</Card>
	);
}






const copyTitle = ( copy: StagingCopy ): string =>
	sprintf(
		/* translators: %s: Copy name (the folder). */
		__( 'Staging copy “%s”', 'blubiq' ),
		copy.name
	);

type PublishStep = 'scope' | 'parts' | 'database' | 'confirm';






const publishStepLabel = ( step: PublishStep ): string =>
	( {
		scope: __( 'Network', 'blubiq' ),
		parts: __( 'What to publish', 'blubiq' ),
		database: __( 'Database', 'blubiq' ),
		confirm: __( 'Confirm', 'blubiq' ),
	} )[ step ];










function PublishDialog( {
	data: page,
	copy: data,
	onClose,
}: {
	data: StagingStatus;
	copy: StagingCopy;
	onClose: () => void;
} ) {
	const control = useJob();
	const { settings } = useBackup();
	const [ step, setStep ] = useState< PublishStep >(
		data.network ? 'scope' : 'parts'
	);
	
	const [ site, setSite ] = useState( 0 );
	
	const anon = data.anonymized ?? null;
	const noDatabase = !! anon && anon.postmeta > 0;
	const [ parts, setParts ] = useState< Part[] >(
		noDatabase
			? [ 'plugins', 'themes' ]
			: [ 'database', 'plugins', 'themes' ]
	);
	const [ tables, setTables ] = useState< PublishTables >( 'content' );
	const [ restorePoint, setRestorePoint ] = useState( settings.restorePoint );
	const [ typed, setTyped ] = useState( '' );
	const [ error, setError ] = useState( '' );

	const one = data.sites.find( ( item ) => item.id === site ) ?? null;
	const database = parts.includes( 'database' );
	const steps: PublishStep[] = [
		...( data.network ? [ 'scope' as const ] : [] ),
		'parts',
		...( database ? [ 'database' as const ] : [] ),
		'confirm',
	];
	const index = Math.max( 0, steps.indexOf( step ) );
	const sizes: Partial< Record< Part, number > > = {
		...data.parts,
		database: data.dbBytes,
	};
	const siteName = one ? one.name : page.siteName;
	const nameOk =
		typed.trim() !== '' &&
		typed.trim().toLowerCase() === siteName.trim().toLowerCase();

	
	const chooseSite = ( next: number ) => {
		setSite( next );
		setTyped( '' );
		if ( next ) {
			setParts( ( current ) => {
				const kept = current.filter( ( part ) =>
					SITE_PUBLISH_PARTS.includes( part )
				);
				if ( kept.length ) {
					return kept;
				}
				return noDatabase ? [ 'uploads' ] : [ 'database' ];
			} );
		}
	};

	const publish = async () => {
		setError( '' );
		try {
			const job = await stagingApi.publish( {
				name: data.name,
				parts,
				tables,
				confirm: typed.trim(),
				restorePoint: database && restorePoint,
				site,
			} );
			control.start( job );
			onClose();
		} catch ( failure ) {
			setError(
				errorText(
					failure,
					__( 'The publication didn’t start: try again.', 'blubiq' )
				)
			);
		}
	};

	let reason = '';
	if ( step === 'parts' && ! parts.length ) {
		reason = __( 'Choose at least one part.', 'blubiq' );
	} else if ( step === 'database' && anon && tables === 'all' ) {
		reason = __(
			'With anonymized data the whole database isn’t published.',
			'blubiq'
		);
	} else if ( step === 'confirm' ) {
		if ( control.running ) {
			reason = busyReason();
		} else if ( ! nameOk ) {
			reason = __( 'Enter the site name to confirm.', 'blubiq' );
		}
	}

	return (
		<Modal
			title={ sprintf(
				/* translators: %s: Copy name. */
				__( 'Publish the copy “%s” to the site', 'blubiq' ),
				data.name
			) }
			className="zz-modal zz-bk-modal zz-bk-stg-modal"
			onRequestClose={ onClose }
		>
			<ol className="zz-bk-stg-steps">
				{ steps.map( ( item, i ) => (
					<li
						key={ item }
						className={ [
							i === index && 'is-current',
							i < index && 'is-done',
						]
							.filter( Boolean )
							.join( ' ' ) }
						aria-current={ i === index ? 'step' : undefined }
					>
						<span className="zz-bk-stg-steps__n">
							{ i < index ? (
								<Icon name="check" size={ 12 } />
							) : (
								i + 1
							) }
						</span>
						{ publishStepLabel( item ) }
					</li>
				) ) }
			</ol>

			{ step === 'scope' && (
				<SiteScope
					sites={ data.sites }
					value={ site }
					onChange={ chooseSite }
				/>
			) }

			{ step === 'parts' && (
				<>
					<p className="zz-px-muted">
						{ __(
							'Choose what to bring from the copy to the live site. Whatever you don’t choose stays as it is on the site.',
							'blubiq'
						) }
					</p>
					<PartsPicker
						legend={ __( 'Parts to publish', 'blubiq' ) }
						parts={ site ? SITE_PUBLISH_PARTS : PUBLISH_PARTS }
						value={ parts }
						onChange={ setParts }
						sizes={ sizes }
						off={
							noDatabase
								? {
										database: __(
											'The copy anonymized the orders saved among the posts: the database isn’t published.',
											'blubiq'
										),
									}
								: {}
						}
					/>
					<ul className="zz-bk-stg__notes">
						<li>
							{ __(
								'Plugins, themes and must-use plugins: each replaces the one on the site with the same name; those that exist only on the site stay. blubiq stays at the version installed here.',
								'blubiq'
							) }
						</li>
						<li>
							{ data.uploads
								? __(
										'Media and other files: they are added to those of the site, file by file; media uploaded to the site after the copy stay.',
										'blubiq'
									)
								: __(
										'The copy doesn’t have the site’s media: with “Media” only those uploaded in the copy are published.',
										'blubiq'
									) }
						</li>
					</ul>
				</>
			) }

			{ step === 'database' && (
				<>
					<fieldset className="zz-bk-parts zz-bk-stg__choice">
						<legend className="zz-field__label">
							{ __( 'Which part of the database?', 'blubiq' ) }
						</legend>
						<div className="zz-bk-stg__options">
							<Choice
								checked={ tables === 'content' }
								icon="layers"
								title={ __(
									'Content and settings only (recommended)',
									'blubiq'
								) }
								text={ __(
									'Pages, posts, menus, categories, settings and blubiq content. Users, comments and orders stay those of the live site.',
									'blubiq'
								) }
								onChange={ () => setTables( 'content' ) }
							/>
							<Choice
								checked={ tables === 'all' }
								icon="database"
								title={ __( 'The whole database', 'blubiq' ) }
								text={ __(
									'All the tables of the copy, including users, comments, orders and those of plugins.',
									'blubiq'
								) }
								onChange={ () => setTables( 'all' ) }
							/>
						</div>
					</fieldset>
					{ !! anon && (
						<Notice status="warning" isDismissible={ false }>
							{ __(
								'This copy has anonymized personal data: only content and settings are published, never fake users, comments and orders.',
								'blubiq'
							) }
						</Notice>
					) }
					{ tables === 'all' && (
						<Notice status="warning" isDismissible={ false }>
							{ __(
								'With “The whole database” you lose what changed on the live site after the copy: orders, comments, new users, form submissions. Use it only if the live site has stayed still.',
								'blubiq'
							) }
						</Notice>
					) }
					{ tables === 'content' && page.legacyOrders && (
						<Notice status="warning" isDismissible={ false }>
							{ __(
								'WooCommerce here saves orders among the posts (not with HPOS tables): even with “Content and settings only” the orders become those of the copy. Turn on HPOS storage in WooCommerce before publishing.',
								'blubiq'
							) }
						</Notice>
					) }
					<InfoToggle
						label={ __(
							'First make a database restore point',
							'blubiq'
						) }
						info={ __(
							'A quick backup of the current database, before replacing it. If you don’t like the result, you restore it and go back to how things were.',
							'blubiq'
						) }
						checked={ restorePoint }
						onChange={ setRestorePoint }
					/>
				</>
			) }

			{ step === 'confirm' && (
				<>
					<div className="zz-bk-danger" role="note">
						<p className="zz-bk-danger__title">
							<Icon name="triangle-alert" size={ 18 } />
							{ __(
								'You are about to change the live site',
								'blubiq'
							) }
						</p>
						<ul>
							<li>
								{ sprintf(
									/* translators: %s: Parts (e.g. "Database, Plugins"). */
									__(
										'From the copy to the site: %s.',
										'blubiq'
									),
									parts.map( partLabel ).join( ', ' )
								) }
							</li>
							{ one && (
								<li>
									{ sprintf(
										/* translators: %s: Name of the network site. */
										__(
											'Only the site %s: the other sites in the network, users, plugins and themes stay as they are.',
											'blubiq'
										),
										one.name
									) }
								</li>
							) }
							{ database && (
								<li>
									{ tables === 'all'
										? __(
												'The site’s whole database becomes that of the copy.',
												'blubiq'
											)
										: __(
												'Content and settings become those of the copy; users, comments and orders stay.',
												'blubiq'
											) }
								</li>
							) }
							<li>
								{ __(
									'The site goes into maintenance mode for visitors while files and tables take their place.',
									'blubiq'
								) }
							</li>
							{ database && (
								<li>
									{ __(
										'For 24 hours you can undo the database publication from the Overview (“Undo the restore”). Files can’t be undone.',
										'blubiq'
									) }
								</li>
							) }
							<li>
								{ __(
									'The copy stays as it is: you can keep using it or delete it afterwards.',
									'blubiq'
								) }
							</li>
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
							siteName
						) }
						value={ typed }
						autoComplete="off"
						onChange={ setTyped }
					/>
				</>
			) }

			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			<div className="zz-bk-modal__actions">
				{ index > 0 ? (
					<Button
						variant="tertiary"
						className="zz-bk-btn"
						onClick={ () => setStep( steps[ index - 1 ] ) }
					>
						<Icon name="arrow-left" size={ 16 } />
						{ __( 'Back', 'blubiq' ) }
					</Button>
				) : (
					<Button variant="tertiary" onClick={ onClose }>
						{ __( 'Cancel', 'blubiq' ) }
					</Button>
				) }
				{ step !== 'confirm' ? (
					<ActionButton
						variant="primary"
						reason={ reason }
						onClick={ () => setStep( steps[ index + 1 ] ) }
					>
						{ __( 'Continue', 'blubiq' ) }
						<Icon name="arrow-right" size={ 16 } />
					</ActionButton>
				) : (
					<ActionButton
						variant="primary"
						danger
						icon="upload"
						reason={ reason }
						onClick={ publish }
					>
						{ __( 'Publish to the site', 'blubiq' ) }
					</ActionButton>
				) }
			</div>
		</Modal>
	);
}










function SiteScope( {
	sites,
	value,
	onChange,
}: {
	sites: StagingCopySite[];
	value: number;
	onChange: ( site: number ) => void;
} ) {
	const available = sites.filter( ( item ) => item.exists );
	const one = value > 0;
	const options = [
		{
			one: false,
			icon: 'layers',
			label: __( 'Whole network', 'blubiq' ),
			help: __(
				'All sites together, with the parts you choose next (including plugins and themes).',
				'blubiq'
			),
		},
		{
			one: true,
			icon: 'globe',
			label: __( 'A single site', 'blubiq' ),
			help: __(
				'Its pages, settings and media: the other sites don’t change.',
				'blubiq'
			),
		},
	];
	const choose = ( wantOne: boolean ) =>
		onChange( wantOne ? value || available[ 0 ]?.id || 0 : 0 );
	return (
		<div className="zz-bk-site-scope">
			<div
				className="zz-bk-sources"
				role="radiogroup"
				aria-label={ __(
					'What to publish from the network',
					'blubiq'
				) }
			>
				{ options.map( ( option, index ) => {
					const checked = option.one === one;
					const disabled = option.one && ! available.length;
					return (
						<button
							key={ option.label }
							type="button"
							role="radio"
							aria-checked={ checked }
							aria-disabled={ disabled }
							tabIndex={ checked ? 0 : -1 }
							className={ `zz-bk-source${
								checked ? ' is-checked' : ''
							}` }
							onClick={ () => {
								if ( ! disabled ) {
									choose( option.one );
								}
							} }
							onKeyDown={ ( event ) =>
								radioKeyDown(
									event,
									index,
									options.length,
									( next ) => {
										if (
											! options[ next ].one ||
											available.length
										) {
											choose( options[ next ].one );
										}
									}
								)
							}
						>
							<span
								className="zz-bk-source__icon"
								aria-hidden="true"
							>
								<Icon name={ option.icon } size={ 20 } />
							</span>
							<strong>{ option.label }</strong>
							<small>
								{ disabled
									? __(
											'None of the copy’s sites is also on the live site.',
											'blubiq'
										)
									: option.help }
							</small>
						</button>
					);
				} ) }
			</div>
			<Collapse open={ one }>
				<Select
					label={ __( 'Site to publish', 'blubiq' ) }
					value={ String( value ) }
					options={ sites.map( ( item ) => ( {
						value: String( item.id ),
						label: item.exists
							? `${ item.name } — ${ item.liveUrl.replace(
									/^https?:\/\//,
									''
								) }`
							: sprintf(
									/* translators: %s: Site address in the copy. */
									__( '%s (only in the copy)', 'blubiq' ),
									item.url.replace( /^https?:\/\//, '' )
								),
						disabled: ! item.exists,
					} ) ) }
					onChange={ ( next ) => onChange( Number( next ) ) }
				/>
				<p className="zz-px-muted zz-bk-note-line">
					<Icon name="info" size={ 15 } />
					{ __(
						'Only the site’s database and media are published. Users and roles, plugins, themes and the other sites stay as they are now; the site stays at its address.',
						'blubiq'
					) }
				</p>
			</Collapse>
		</div>
	);
}











function Choice( {
	checked,
	icon,
	title,
	text,
	onChange,
}: {
	checked: boolean;
	icon: string;
	title: string;
	text: string;
	onChange: () => void;
} ) {
	const id = useId();
	return (
		<label
			className={ `zz-bk-part${ checked ? ' is-checked' : '' }` }
			htmlFor={ id }
		>
			<input
				type="radio"
				id={ id }
				name="zz-bk-stg-tables"
				checked={ checked }
				onChange={ onChange }
			/>
			<span className="zz-bk-part__icon" aria-hidden="true">
				<Icon name={ icon } size={ 18 } />
			</span>
			<span className="zz-bk-part__text">
				<strong>{ title }</strong>
				<small>{ text }</small>
			</span>
		</label>
	);
}

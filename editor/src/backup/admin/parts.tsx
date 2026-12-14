




import { useEffect, useId, useRef, useState } from 'react';
import { Button, Modal } from '@wordpress/components';
import { __, _n, sprintf } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { InfoTip, InfoToggle } from '../../ui/InfoTip';
import { confirmMessage } from '../../ui/confirm';
import { useCountUp } from '../../ui/motion';
import { TierLock } from '../../ui/TierLock';
import { Tooltip } from '../../ui/Tooltip';
import { Details } from '../../ui/Collapse';
import { Pill } from '../../pixels/admin/ui';
import { useBackup } from './context';
import {
	bytes,
	jobStatusInfo,
	jobTypeLabel,
	loginUrl,
	logUrl,
	number,
	partHelp,
	partIcon,
	partLabel,
	providerLabel,
} from './format';
import { useJob } from './useJob';
import type {
	ArchiveChoice,
	BackupJob,
	BackupSet,
	Part,
	BackupTiers,
	TierFeature,
	TierInfo,
} from './types';

 















export function ActionButton( {
	onClick,
	variant = 'secondary',
	icon,
	reason = '',
	danger = false,
	big = false,
	children,
}: {
	onClick: () => Promise< unknown > | void;
	variant?: 'primary' | 'secondary' | 'tertiary' | 'link';
	icon?: string;
	reason?: string;
	danger?: boolean;
	big?: boolean;
	children: React.ReactNode;
} ) {
	const [ busy, setBusy ] = useState( false );
	const alive = useRef( true );
	useEffect(
		() => () => {
			alive.current = false;
		},
		[]
	);
	const run = async () => {
		if ( busy || reason ) {
			return;
		}
		setBusy( true );
		try {
			await onClick();
		} finally {
			if ( alive.current ) {
				setBusy( false );
			}
		}
	};
	const button = (
		<Button
			variant={ variant }
			isBusy={ busy }
			isDestructive={ danger }
			
			accessibleWhenDisabled
			disabled={ busy || !! reason }
			aria-busy={ busy || undefined }
			className={ `zz-bk-btn${ big ? ' is-big' : '' }` }
			onClick={ () => void run() }
		>
			{ ! busy && icon && <Icon name={ icon } size={ 16 } /> }
			{ children }
		</Button>
	);
	
	return reason ? (
		<Tooltip text={ reason } wrap>
			{ button }
		</Tooltip>
	) : (
		button
	);
}

 










export function ProgressRing( {
	percent,
	tone = 'running',
	label,
	small = false,
}: {
	percent: number;
	tone?: BackupJob[ 'status' ];
	label: string;
	small?: boolean;
} ) {
	const value = Math.max( 0, Math.min( 100, Math.round( percent ) ) );
	
	
	const shown = useCountUp( value, 1600 );
	return (
		<div
			className={ `zz-bk-ring is-${ tone }${ small ? ' is-small' : '' }` }
			style={ { '--zz-bk-p': `${ shown }%` } as React.CSSProperties }
			role="progressbar"
			aria-valuemin={ 0 }
			aria-valuemax={ 100 }
			aria-valuenow={ value }
			aria-label={ label }
		>
			<strong>
				{ tone === 'done' ? (
					<Icon name="check" size={ small ? 18 : 26 } />
				) : (
					`${ Math.round( shown ) }%`
				) }
			</strong>
		</div>
	);
}








export function RestoreSummary( { job }: { job: BackupJob } ) {
	const result = job.result ?? {};
	return (
		<div className="zz-bk-summary">
			{ typeof result.replaced === 'number' && (
				<p>
					<Icon name="check" size={ 16 } />
					{ result.replaced > 0
						? sprintf(
								/* translators: %s: Changed database rows. */
								_n(
									'Address fixed in %s database row.',
									'Address fixed in %s database rows.',
									result.replaced,
									'blubiq'
								),
								number( result.replaced )
							)
						: __(
								'The site address was already correct: no rows to change.',
								'blubiq'
							) }
				</p>
			) }
			{ !! result.reconnect?.length && (
				<div className="zz-bk-summary__reconnect">
					<p>
						<Icon name="link" size={ 16 } />
						{ __(
							'These keys were encrypted with the previous site’s key and can’t be read here: reconnect them.',
							'blubiq'
						) }
					</p>
					<ul>
						{ result.reconnect.map( ( item ) => (
							<li key={ item }>{ item }</li>
						) ) }
					</ul>
				</div>
			) }
			{ !! result.notes?.length && (
				<ul className="zz-bk-summary__notes">
					{ result.notes.map( ( note ) => (
						<li key={ note }>{ note }</li>
					) ) }
				</ul>
			) }
			{ result.loginAgain && (
				<p className="zz-bk-summary__login">
					<Icon name="log-in" size={ 16 } />
					<span>
						{ __(
							'The users are now those from the backup: sign in again with the username and password that applied on the backup’s site.',
							'blubiq'
						) }
					</span>
				</p>
			) }
		</div>
	);
}










export function JobPanel( {
	types,
	flat = false,
}: {
	types?: BackupJob[ 'type' ][];
	flat?: boolean;
} ) {
	const { config } = useBackup();
	const control = useJob();
	const { job, running, trouble, loggedOut } = control;
	if ( ! job || ! control.visible ) {
		return null;
	}
	if ( types && ! types.includes( job.type ) ) {
		return null;
	}
	const info = jobStatusInfo( job.status );
	const percent = job.status === 'done' ? 100 : job.percent;
	const stop = async () => {
		if (
			job.type === 'restore' &&
			! ( await confirmMessage(
				__(
					'Stop the restore halfway? With “Resume” it restarts from where it was. Until it finishes, the site stays in maintenance mode for visitors.',
					'blubiq'
				),
				{ confirmLabel: __( 'Stop', 'blubiq' ), tone: 'warning' }
			) )
		) {
			return;
		}
		await control.stop();
	};
	return (
		<section
			className={ `zz-bk-job is-${ job.status }${
				flat ? ' is-flat' : ' zz-px-card'
			}` }
			aria-label={ jobTypeLabel( job.type ) }
		>
			<ProgressRing
				percent={ percent }
				tone={ job.status }
				label={ sprintf(
					/* translators: 1: Job type, 2: Percentage. */
					__( '%1$s: %2$d%%', 'blubiq' ),
					jobTypeLabel( job.type ),
					Math.round( percent )
				) }
			/>
			<div className="zz-bk-job__text">
				{   }
				<p className="zz-bk-job__title" aria-live="polite">
					<strong>{ jobTypeLabel( job.type ) }</strong>
					<Pill tone={ info.tone }>{ info.label }</Pill>
				</p>
				{ running && job.stepLabel && (
					<p className="zz-bk-job__step" aria-live="polite">
						{ job.stepLabel }
					</p>
				) }
				{ job.message && (
					<p className="zz-px-muted zz-bk-job__message">
						{ job.message }
					</p>
				) }
				{ job.status === 'error' && job.error && (
					<p className="zz-bk-job__error" role="alert">
						<Icon name="triangle-alert" size={ 16 } />
						{ job.error }
					</p>
				) }
				{ running && ! loggedOut && (
					<p className="zz-px-muted zz-bk-job__hint">
						{ __(
							'You can leave the page open or close it: the job continues on the server.',
							'blubiq'
						) }
					</p>
				) }
				{ trouble && (
					<p className="zz-bk-job__trouble">
						<Icon name="clock" size={ 16 } />
						{ trouble }
					</p>
				) }
				{ loggedOut && (
					<p className="zz-bk-job__trouble">
						<Icon name="log-in" size={ 16 } />
						<span>
							{ job.type === 'restore'
								? __(
										'The database is now the backup’s, with its users: your session has ended. The server finishes the job on its own and you can see how it goes here. Then sign in again with the username and password that applied on the backup’s site.',
										'blubiq'
									)
								: __(
										'The session has expired. The job continues on the server: sign in again to see it.',
										'blubiq'
									) }
						</span>
					</p>
				) }
				{ job.status === 'done' && job.type === 'restore' && (
					<RestoreSummary job={ job } />
				) }
				{ job.status === 'done' &&
					Array.isArray( job.result?.lines ) &&
					!! ( job.result.lines as string[] ).length && (
						<ul className="zz-bk-job__lines">
							{ ( job.result.lines as string[] ).map(
								( line ) => (
									<li key={ line }>{ line }</li>
								)
							) }
						</ul>
					) }
				<div className="zz-bk-job__actions">
					{ ( loggedOut ||
						( job.status === 'done' && job.result?.loginAgain ) ) &&
						( ! running || job.type !== 'restore' ) && (
							<Button
								variant="primary"
								className="zz-bk-btn"
								href={ loginUrl( config.loginUrl ) }
							>
								<Icon name="log-in" size={ 16 } />
								{ __( 'Sign in again', 'blubiq' ) }
							</Button>
						) }
					{ job.status === 'done' &&
						job.type === 'pick' &&
						!! job.result?.download && (
							<Button
								variant="primary"
								className="zz-bk-btn"
								href={ `${ config.downloadUrl }&pick=${ encodeURIComponent(
									job.id
								) }` }
							>
								<Icon name="download" size={ 16 } />
								{ __( 'Download files', 'blubiq' ) }
							</Button>
						) }
					{ running && ! loggedOut && (
						<ActionButton icon="x" onClick={ stop }>
							{ __( 'Stop', 'blubiq' ) }
						</ActionButton>
					) }
					{ ! running && ! loggedOut && job.canResume && (
						<ActionButton
							variant="primary"
							icon="refresh"
							onClick={ () => control.resume() }
						>
							{ __( 'Resume', 'blubiq' ) }
						</ActionButton>
					) }
					{ ! loggedOut &&
						( job.status === 'error' ||
							job.status === 'stopped' ) && (
							<Button
								variant="secondary"
								className="zz-bk-btn"
								href={ logUrl( config.downloadUrl, job.id ) }
							>
								<Icon name="download" size={ 16 } />
								{ __( 'Download the log', 'blubiq' ) }
							</Button>
						) }
					{ ! running && (
						<Button
							variant="tertiary"
							className="zz-bk-btn"
							onClick={ control.dismiss }
						>
							{ __( 'Close', 'blubiq' ) }
						</Button>
					) }
				</div>
			</div>
		</section>
	);
}

 














export function PartsPicker( {
	legend,
	parts,
	value,
	onChange,
	sizes,
	off = {},
	disabled = false,
}: {
	legend: string;
	parts: Part[];
	value: Part[];
	onChange: ( parts: Part[] ) => void;
	sizes?: Partial< Record< Part, number > >;
	off?: Partial< Record< Part, string > >;
	disabled?: boolean;
} ) {
	const id = useId();
	const toggle = ( part: Part, checked: boolean ) =>
		onChange(
			checked
				? parts.filter(
						( item ) => item === part || value.includes( item )
					)
				: value.filter( ( item ) => item !== part )
		);
	return (
		<fieldset className="zz-bk-parts" disabled={ disabled }>
			<legend className="zz-field__label">{ legend }</legend>
			<div className="zz-bk-parts__grid">
				{ parts.map( ( part ) => {
					const reason = off[ part ] ?? '';
					const checked = value.includes( part ) && ! reason;
					const size = sizes?.[ part ];
					return (
						<label
							key={ part }
							className={ `zz-bk-part${ checked ? ' is-checked' : '' }${
								reason ? ' is-off' : ''
							}` }
							htmlFor={ `${ id }-${ part }` }
						>
							<input
								type="checkbox"
								id={ `${ id }-${ part }` }
								checked={ checked }
								disabled={ !! reason }
								aria-describedby={
									reason
										? `${ id }-${ part }-help`
										: undefined
								}
								onChange={ ( event ) =>
									toggle( part, event.target.checked )
								}
							/>
							<span
								className="zz-bk-part__icon"
								aria-hidden="true"
							>
								<Icon name={ partIcon( part ) } size={ 18 } />
							</span>
							<span className="zz-bk-part__text">
								<strong>
									<span className="zz-bk-part__name">
										{ partLabel( part ) }
										{   }
										<InfoTip
											text={ partHelp( part ) }
											label={ sprintf(
												/* translators: %s: Backup part, e.g. Database. */
												__(
													'What’s in “%s”',
													'blubiq'
												),
												partLabel( part )
											) }
										/>
									</span>
									{ typeof size === 'number' && (
										<span className="zz-bk-part__size">
											{ bytes( size ) }
										</span>
									) }
								</strong>
								{ reason && (
									<small id={ `${ id }-${ part }-help` }>
										{ reason }
									</small>
								) }
							</span>
						</label>
					);
				} ) }
			</div>
		</fieldset>
	);
}







export function PartBadges( { parts }: { parts: Part[] } ) {
	return (
		<span className="zz-bk-badges">
			{ parts.map( ( part ) => (
				<span
					key={ part }
					className="zz-bk-badge"
					title={ partHelp( part ) }
				>
					<Icon name={ partIcon( part ) } size={ 12 } />
					{ partLabel( part ) }
				</span>
			) ) }
		</span>
	);
}

 













export function DestinationsPicker( {
	archives,
	value,
	onChange,
	onlyRemote,
	onOnlyRemote,
	disabled = false,
}: {
	archives: ArchiveChoice[];
	value: string[];
	onChange: ( value: string[] ) => void;
	onlyRemote: boolean;
	onOnlyRemote: ( value: boolean ) => void;
	disabled?: boolean;
} ) {
	const id = useId();
	const { go } = useBackup();
	const remote = value.length > 0;
	return (
		<fieldset className="zz-bk-dest" disabled={ disabled }>
			<legend className="zz-field__label">
				{ __( 'Where to save it', 'blubiq' ) }
			</legend>
			<div className="zz-bk-dest__list">
				<label
					className="zz-bk-dest__item is-fixed"
					htmlFor={ `${ id }-server` }
				>
					<input
						type="checkbox"
						id={ `${ id }-server` }
						checked={ ! ( remote && onlyRemote ) }
						disabled
						readOnly
					/>
					<Icon name="monitor" size={ 16 } />
					<span>
						<strong>{ __( 'On the server', 'blubiq' ) }</strong>
						<small>
							{ remote && onlyRemote
								? __(
										'Only until it reaches the storage locations, then it’s deleted.',
										'blubiq'
									)
								: __(
										'In the site’s backup folder.',
										'blubiq'
									) }
						</small>
					</span>
				</label>
				{ archives.map( ( archive ) => (
					<label
						key={ archive.id }
						className="zz-bk-dest__item"
						htmlFor={ `${ id }-${ archive.id }` }
					>
						<input
							type="checkbox"
							id={ `${ id }-${ archive.id }` }
							checked={ value.includes( archive.id ) }
							onChange={ ( event ) =>
								onChange(
									event.target.checked
										? [ ...value, archive.id ]
										: value.filter(
												( item ) => item !== archive.id
											)
								)
							}
						/>
						<ArchiveLogo logo={ archive.logo } />
						<span>
							<strong>{ archive.label }</strong>
							<small>
								{ providerLabel( archive.provider ) }
								{ archive.where ? ` · ${ archive.where }` : '' }
							</small>
						</span>
					</label>
				) ) }
			</div>
			{ ! archives.length && (
				<p className="zz-px-muted zz-bk-dest__empty">
					{ __(
						'No external storage connected: the backup stays only on the server. If the server breaks, the backup is lost too.',
						'blubiq'
					) }{ ' ' }
					<Button
						variant="link"
						onClick={ () => go( 'destinations' ) }
					>
						{ __( 'Connect a storage', 'blubiq' ) }
					</Button>
				</p>
			) }
			{ archives.length > 0 && (
				<InfoToggle
					label={ __( 'Only in the destination', 'blubiq' ) }
					info={ __(
						'After a successful send, the parts on the server are deleted: you save space, but to restore the backup it must first be downloaded from the storage (the procedure does it on its own).',
						'blubiq'
					) }
					checked={ remote && onlyRemote }
					disabled={ ! remote }
					onChange={ onOnlyRemote }
				/>
			) }
		</fieldset>
	);
}








export function ArchiveLogo( {
	logo,
	size = 16,
}: {
	logo?: string;
	size?: number;
} ) {
	return logo && logo.startsWith( 'data:image/' ) ? (
		<img
			className="zz-bk-logo"
			src={ logo }
			alt=""
			width={ size }
			height={ size }
		/>
	) : (
		<Icon name="globe" size={ size } />
	);
}







export function WhereList( { set }: { set: BackupSet } ) {
	return (
		<span className="zz-bk-where">
			{ set.local && (
				<span
					className="zz-bk-where__item"
					title={ __( 'On the server', 'blubiq' ) }
				>
					<Icon name="monitor" size={ 13 } />
					{ __( 'Server', 'blubiq' ) }
				</span>
			) }
			{ set.remotes.map( ( remote ) => (
				<span
					key={ remote.archive }
					className="zz-bk-where__item is-remote"
					title={ `${ providerLabel( remote.provider ) } · ${ remote.label }` }
				>
					<ArchiveLogo logo={ remote.logo } size={ 13 } />
					{ remote.label || providerLabel( remote.provider ) }
				</span>
			) ) }
			{ ! set.local && ! set.remotes.length && (
				<span className="zz-px-muted">—</span>
			) }
		</span>
	);
}

 

 
export interface MenuItem {
	key: string;
	label: string;
	help?: string;
	icon?: string;
	 
	reason?: string;
	 
	tier?: string;
	danger?: boolean;
	 
	href?: string;
	onSelect?: () => void;
}











export function ActionMenu( {
	label,
	icon,
	items,
	iconOnly = false,
}: {
	label: string;
	icon?: string;
	items: MenuItem[];
	iconOnly?: boolean;
} ) {
	const [ open, setOpen ] = useState( false );
	const box = useRef< HTMLDivElement >( null );
	const trigger = useRef< HTMLButtonElement >( null );
	const id = useId();

	useEffect( () => {
		if ( ! open ) {
			return undefined;
		}
		const onDown = ( event: MouseEvent ) => {
			if ( ! box.current?.contains( event.target as Node ) ) {
				setOpen( false );
			}
		};
		document.addEventListener( 'mousedown', onDown );
		
		box.current
			?.querySelector< HTMLElement >(
				'[role="menuitem"]:not([aria-disabled="true"])'
			)
			?.focus();
		return () => document.removeEventListener( 'mousedown', onDown );
	}, [ open ] );

	const close = () => {
		setOpen( false );
		trigger.current?.focus();
	};

	const onKey = ( event: React.KeyboardEvent ) => {
		if ( event.key === 'Escape' ) {
			event.preventDefault();
			close();
			return;
		}
		if ( event.key === 'Tab' ) {
			setOpen( false );
			return;
		}
		const delta = (
			{ ArrowDown: 1, ArrowUp: -1 } as Record< string, number >
		 )[ event.key ];
		if ( ! delta ) {
			return;
		}
		event.preventDefault();
		const list = Array.from(
			box.current?.querySelectorAll< HTMLElement >(
				'[role="menuitem"]'
			) ?? []
		);
		const index = list.indexOf(
			box.current?.ownerDocument.activeElement as HTMLElement
		);
		list[ ( index + delta + list.length ) % list.length ]?.focus();
	};

	return (
		// eslint-disable-next-line jsx-a11y/no-static-element-interactions
		<div className="zz-bk-menu" ref={ box } onKeyDown={ onKey }>
			<button
				ref={ trigger }
				type="button"
				className={ `zz-bk-menu__trigger${ iconOnly ? ' is-icon' : '' }` }
				aria-haspopup="menu"
				aria-expanded={ open }
				aria-controls={ open ? `${ id }-menu` : undefined }
				aria-label={ iconOnly ? label : undefined }
				title={ iconOnly ? label : undefined }
				onClick={ () => setOpen( ! open ) }
			>
				{ icon && <Icon name={ icon } size={ 16 } /> }
				{ ! iconOnly && <span>{ label }</span> }
				{ ! iconOnly && <Icon name="chevron-down" size={ 14 } /> }
			</button>
			{ open && (
				<div
					className="zz-bk-menu__list"
					id={ `${ id }-menu` }
					role="menu"
				>
					{ items.map( ( item ) => {
						const content = (
							<>
								{ item.icon && (
									<Icon name={ item.icon } size={ 15 } />
								) }
								<span>
									<strong>
										{ item.label }
										{ item.tier && (
											<span className="zz-bk-tier__tag">
												{ item.tier }
											</span>
										) }
									</strong>
									{ ( item.reason || item.help ) && (
										<small>
											{ item.reason || item.help }
										</small>
									) }
								</span>
							</>
						);
						const className = `zz-bk-menu__item${
							item.danger ? ' is-danger' : ''
						}`;
						if ( item.href && ! item.reason ) {
							return (
								<a
									key={ item.key }
									role="menuitem"
									className={ className }
									href={ item.href }
									tabIndex={ -1 }
									onClick={ () => setOpen( false ) }
								>
									{ content }
								</a>
							);
						}
						return (
							<button
								key={ item.key }
								type="button"
								role="menuitem"
								className={ className }
								tabIndex={ -1 }
								aria-disabled={ item.reason ? true : undefined }
								onClick={ () => {
									if ( item.reason ) {
										return;
									}
									close();
									item.onSelect?.();
								} }
							>
								{ content }
							</button>
						);
					} ) }
				</div>
			) }
		</div>
	);
}

 








export function CronHelp( { open = false }: { open?: boolean } ) {
	const { status, config } = useBackup();
	const home = status.site.home.replace( /\/+$/, '' );
	const command = `*/15 * * * * wget -q -O /dev/null "${ home }/wp-cron.php?doing_wp_cron"`;
	const constant = "define( 'DISABLE_WP_CRON', true );";
	return (
		<Details
			className="zz-bk-help"
			defaultOpen={ open }
			summary={
				<>
					<Icon name="clock" size={ 16 } />
					{ __(
						'How to run backups even when the site has no visits',
						'blubiq'
					) }
				</>
			}
		>
			<div className="zz-bk-help__body">
				<p>
					{ __(
						'WordPress checks scheduled jobs (WP-Cron) only when someone opens a page of the site: with few visits a backup can start late. The host’s real cron calls the site at fixed times, even at night.',
						'blubiq'
					) }
				</p>
				<ol>
					<li>
						{ __(
							'In the host’s panel, look for “Cron” or “Scheduled tasks” and add a command every 15 minutes:',
							'blubiq'
						) }
						<pre className="zz-bk-code">
							<code>{ command }</code>
						</pre>
					</li>
					<li>
						{ __(
							'Then, in wp-config.php, turn off the check on every visit (before the “That’s all, stop editing” line):',
							'blubiq'
						) }
						<pre className="zz-bk-code">
							<code>{ constant }</code>
						</pre>
					</li>
				</ol>
				{ status.cli && (
					<p className="zz-px-muted">
						{ __(
							'For very large sites there’s also WP-CLI, with no time limits:',
							'blubiq'
						) }{ ' ' }
						<code>{ status.cli }</code>
					</p>
				) }
				{ config.guideUrl && (
					<p>
						<a
							href={ config.guideUrl }
							target="_blank"
							rel="noreferrer"
						>
							{ __( 'Read the bqBackup guide', 'blubiq' ) }
						</a>
					</p>
				) }
			</div>
		</Details>
	);
}









export function Empty( {
	icon,
	title,
	children,
}: {
	icon: string;
	title: string;
	children?: React.ReactNode;
} ) {
	return (
		<div className="zz-bk-empty">
			<span className="zz-bk-empty__icon" aria-hidden="true">
				<Icon name={ icon } size={ 26 } />
			</span>
			<strong>{ title }</strong>
			{ children }
		</div>
	);
}

 
const FREE_TIER: TierInfo = {
	tier: 'free',
	needed: '',
	open: true,
	owned: true,
};










export const tierOf = (
	tiers: BackupTiers | undefined,
	feature: TierFeature
): TierInfo => tiers?.features[ feature ] ?? FREE_TIER;







export const tierMessage = ( tier: TierInfo ): string =>
	tier.message ||
	sprintf(
		/* translators: %s: Level (BackupPro). */
		__( 'Available with %s.', 'blubiq' ),
		tier.needed
	);










export function TierTag( { feature }: { feature: TierFeature } ) {
	const { config } = useBackup();
	const tier = tierOf( config.tiers, feature );
	if ( tier.owned || ! tier.needed ) {
		return null;
	}
	const text = tier.open
		? sprintf(
				/* translators: %s: Level (BackupPro). */
				__(
					'%s feature: on this site you can use it even without the license.',
					'blubiq'
				),
				tier.needed
			)
		: tierMessage( tier );
	return (
		<Tooltip text={ text } side="top" className="zz-bk-tier">
			<span
				className={ `zz-bk-tier__tag is-${ tier.tier }` }
				tabIndex={ 0 }
			>
				{ tier.open ? null : <Icon name="lock" size={ 12 } /> }
				{ tier.needed }
			</span>
		</Tooltip>
	);
}








export const tierItem = (
	tier: TierInfo,
	reason?: string
): Pick< MenuItem, 'tier' | 'reason' > => ( {
	tier: tier.owned ? undefined : tier.needed,
	reason: reason || ( tier.open ? undefined : tierMessage( tier ) ),
} );











export function BackupLock( {
	feature,
	title,
	text,
}: {
	feature: TierFeature;
	title: string;
	text?: string;
} ) {
	const { config } = useBackup();
	const tier = tierOf( config.tiers, feature );
	return (
		<TierLock
			title={ title }
			level={ tier.needed }
			why={ tierMessage( tier ) }
			text={ text }
			url={ config.upgradeUrl }
		/>
	);
}










export function LockDialog( {
	feature,
	title,
	onClose,
}: {
	feature: TierFeature;
	title: string;
	onClose: () => void;
} ) {
	return (
		<Modal title={ title } onRequestClose={ onClose } size="medium">
			<BackupLock feature={ feature } title={ title } />
			<div className="zz-px-actions">
				<Button variant="secondary" onClick={ onClose }>
					{ __( 'Close', 'blubiq' ) }
				</Button>
			</div>
		</Modal>
	);
}

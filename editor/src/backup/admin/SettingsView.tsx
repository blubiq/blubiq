







import { useEffect, useMemo, useState } from 'react';
import { Button, Notice, TextControl } from '@wordpress/components';
import { __, sprintf } from '../../i18n';
import { Choice } from '../../ui/controls';
import { Details } from '../../ui/Collapse';
import { Icon } from '../../ui/Icon';
import { InfoToggle } from '../../ui/InfoTip';
import { Select } from '../../ui/Select';
import { FloatingSaveBar, type SaveBarResult } from '../../ui/SaveBar';
import { TagField } from '../../ui/TagField';
import { RecipientsField } from '../../ui/RecipientsField';
import { Tooltip } from '../../ui/Tooltip';
import { Card, Pill } from '../../pixels/admin/ui';
import { errorText } from '../../security/admin/api';
import { backupApi } from './api';
import { useBackup } from './context';
import { dateTime } from './format';
import { ActionButton, BackupLock, TierTag, tierOf } from './parts';
import { ProSlot } from '../../proSlots';
import { RemoteAccessLock } from './RemoteAccessLock';
import { RealtimeLock } from './RealtimeLock';
import type {
	BackupSettings,
	ReportDraft,
	SiteReportState,
	WebhookPlatform,
} from './types';

 
const NO_WEBHOOK: NonNullable< BackupSettings[ 'webhook' ] > = {
	enabled: false,
	platform: '',
	hasUrl: false,
	hint: '',
};

 
const webhookPlatforms = (): {
	value: WebhookPlatform | '';
	label: string;
}[] => [
	{ value: '', label: __( 'Recognize by address', 'blubiq' ) },
	{ value: 'slack', label: 'Slack' },
	{ value: 'discord', label: 'Discord' },
	{ value: 'googlechat', label: 'Google Chat' },
	{ value: 'teams', label: 'Microsoft Teams' },
	{ value: 'mattermost', label: 'Mattermost' },
	{ value: 'rocketchat', label: 'Rocket.Chat' },
	{ value: 'ntfy', label: 'ntfy' },
	{ value: 'generic', label: __( 'Other webhook (JSON)', 'blubiq' ) },
];

 
type Draft = Omit< BackupSettings, 'schedules' >;






const ownOf = ( settings: BackupSettings ): Draft => {
	const { schedules, ...rest } = settings;
	void schedules;
	return rest;
};








const whole = ( raw: string, min: number, max: number ): number =>
	Math.max( min, Math.min( max, parseInt( raw, 10 ) || 0 ) );






const folderOf = ( value: string ): string =>
	value
		.trim()
		.replace( /\\/g, '/' )
		.replace( /^\/*(wp-content\/)?/, '' )
		.replace( /\/+$/, '' );

export function SettingsView( {
	onDirty,
}: {
	onDirty: ( dirty: boolean ) => void;
} ) {
	const { settings, status, config, onSettings, notify: toast } = useBackup();
	
	const alerts = tierOf( config.tiers, 'alerts' );
	const encryptionTier = tierOf( config.tiers, 'encryption' );
	const saved = useMemo( () => ownOf( settings ), [ settings ] );
	const [ draft, setDraft ] = useState< Draft >( saved );
	const [ phrase, setPhrase ] = useState( '' );
	
	const [ hookUrl, setHookUrl ] = useState( '' );
	const [ busy, setBusy ] = useState( false );
	const [ result, setResult ] = useState< SaveBarResult | null >( null );
	
	const [ report, setReport ] = useState< SiteReportState | null >( null );
	const [ reportDraft, setReportDraft ] = useState< ReportDraft | null >(
		null
	);
	useEffect( () => {
		let alive = true;
		backupApi
			.report()
			.then( ( state ) => {
				if ( alive ) {
					setReport( state );
					setReportDraft( {
						enabled: state.enabled,
						to: state.chosen,
					} );
				}
			} )
			.catch( () => undefined );
		return () => {
			alive = false;
		};
	}, [] );
	const reportDirty =
		null !== report &&
		null !== reportDraft &&
		JSON.stringify( reportDraft ) !==
			JSON.stringify( { enabled: report.enabled, to: report.chosen } );
	const dirty =
		JSON.stringify( draft ) !== JSON.stringify( saved ) ||
		phrase !== '' ||
		hookUrl.trim() !== '' ||
		reportDirty;
	const hook = draft.webhook ?? NO_WEBHOOK;
	
	const [ tableNames, setTableNames ] = useState< string[] >( [] );
	useEffect( () => {
		let alive = true;
		backupApi
			.replaceInfo()
			.then( ( info ) => {
				if ( alive ) {
					setTableNames( info.tables.map( ( table ) => table.name ) );
				}
			} )
			.catch( () => undefined );
		return () => {
			alive = false;
		};
	}, [] );

	useEffect( () => {
		onDirty( dirty );
	}, [ dirty, onDirty ] );

	const set = ( changes: Partial< Draft > ) =>
		setDraft( { ...draft, ...changes } );
	const exclude = ( changes: Partial< Draft[ 'exclude' ] > ) =>
		set( { exclude: { ...draft.exclude, ...changes } } );
	const encryption = ( changes: Partial< Draft[ 'encryption' ] > ) =>
		set( { encryption: { ...draft.encryption, ...changes } } );
	const webhook = ( changes: Partial< typeof hook > ) =>
		set( { webhook: { ...hook, ...changes } } );

	
	const testNotify = async () => {
		try {
			const sent = await backupApi.notifyTest();
			const parts: string[] = [
				sent.email
					? sprintf(
							/* translators: %s: Email address. */
							__( 'Email sent to %s.', 'blubiq' ),
							sent.to
						)
					: __(
							'The email wasn’t sent: check SMTP email.',
							'blubiq'
						),
			];
			if ( draft.telegram ) {
				parts.push(
					sent.telegram
						? __( 'Message sent on Telegram.', 'blubiq' )
						: __(
								'It didn’t arrive on Telegram: check the bot in blubiq › MCP and bots.',
								'blubiq'
							)
				);
			}
			if ( sent.webhook !== null ) {
				parts.push(
					sent.webhook
						? __( 'Message sent to the webhook.', 'blubiq' )
						: sprintf(
								/* translators: %s: Reason. */
								__(
									'The webhook didn’t receive it: %s',
									'blubiq'
								),
								sent.webhookError
							)
				);
			}
			toast(
				parts.join( ' ' ),
				sent.email && sent.webhook !== false ? 'success' : 'error'
			);
		} catch ( error ) {
			toast(
				errorText(
					error,
					__( 'It didn’t start: try again.', 'blubiq' )
				),
				'error'
			);
		}
	};

	const save = async () => {
		setBusy( true );
		setResult( null );
		try {
			const response = await backupApi.saveSettings(
				{ ...draft, schedules: settings.schedules },
				phrase || undefined,
				hookUrl.trim() || undefined
			);
			onSettings( response.settings );
			setDraft( ownOf( response.settings ) );
			setPhrase( '' );
			setHookUrl( '' );
			const warnings = [ ...response.warnings ];
			if ( reportDirty && reportDraft ) {
				const next = await backupApi.saveReport( reportDraft );
				setReport( next );
				setReportDraft( { enabled: next.enabled, to: next.chosen } );
				warnings.push( ...next.warnings );
			}
			setResult( {
				status: warnings.length ? 'warning' : 'success',
				messages: [
					__( 'bqBackup settings saved.', 'blubiq' ),
					...warnings,
				],
			} );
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

	const scheduledOn =
		settings.schedules.files.frequency !== 'off' ||
		settings.schedules.database.frequency !== 'off';

	return (
		<div className="zz-px-view zz-bk-settings">
			<Card
				title={ __( 'What to leave out of the backup', 'blubiq' ) }
				sub={ __(
					'For lighter backups: videos already stored elsewhere, test folders, huge log tables. Type an entry and press Enter.',
					'blubiq'
				) }
			>
				<TagField
					label={ __( 'Folders', 'blubiq' ) }
					help={ __(
						'Inside wp-content, for example uploads/2019 or plugins/heavy-plugin.',
						'blubiq'
					) }
					values={ draft.exclude.folders }
					onChange={ ( folders ) => exclude( { folders } ) }
					normalize={ folderOf }
					validate={ ( value ) =>
						! value || value.split( '/' ).includes( '..' )
							? __(
									'Enter a folder inside wp-content.',
									'blubiq'
								)
							: null
					}
					placeholder="uploads/2019"
				/>
				<TagField
					label={ __( 'Extensions', 'blubiq' ) }
					help={ __(
						'Without the dot, for example mp4 or psd.',
						'blubiq'
					) }
					values={ draft.exclude.extensions }
					onChange={ ( extensions ) => exclude( { extensions } ) }
					normalize={ ( value ) =>
						value
							.trim()
							.replace( /^\*?\./, '' )
							.toLowerCase()
					}
					validate={ ( value ) =>
						/^[a-z0-9]{1,12}$/.test( value )
							? null
							: __(
									'Letters and numbers only, for example mp4.',
									'blubiq'
								)
					}
					placeholder="mp4"
				/>
				<TagField
					label={ __( 'Database tables', 'blubiq' ) }
					info={ __(
						'Choose the tables from the select next to it (type to filter them), or type the full name, for example wp_actionscheduler_logs.',
						'blubiq'
					) }
					suggestions={ tableNames }
					suggestionsLabel={ __( 'Search a table…', 'blubiq' ) }
					values={ draft.exclude.tables }
					onChange={ ( tables ) => exclude( { tables } ) }
					normalize={ ( value ) => value.trim() }
					validate={ ( value ) =>
						/^[A-Za-z0-9_$]+$/.test( value )
							? null
							: __(
									'Letters, numbers and underscores.',
									'blubiq'
								)
					}
				/>
				<div className="zz-px-fields zz-bk-fields">
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						type="number"
						min={ 0 }
						max={ 100000 }
						label={ __(
							'Leave out files larger than (MB)',
							'blubiq'
						) }
						help={ __( '0: no limit.', 'blubiq' ) }
						value={ String( draft.exclude.maxFileMb ) }
						onChange={ ( raw ) =>
							exclude( { maxFileMb: whole( raw, 0, 100000 ) } )
						}
					/>
				</div>
				<InfoToggle
					label={ __(
						'Also tables without the site prefix',
						'blubiq'
					) }
					info={ __(
						'Usually the database contains only the site, with tables that start with its prefix. Turn it on only if the same database has other tables this site needs.',
						'blubiq'
					) }
					checked={ draft.otherTables }
					onChange={ ( otherTables ) => set( { otherTables } ) }
				/>
				<InfoToggle
					label={ __( 'bqChat conversation attachments', 'blubiq' ) }
					info={ __(
						'The files sent in the site chat (uploads/blubiq-chat folder). Turn it off for lighter backups: the conversations stay, the attachments don’t.',
						'blubiq'
					) }
					checked={ draft.chatFiles !== false }
					onChange={ ( chatFiles ) => set( { chatFiles } ) }
				/>
				<Details
					className="zz-bk-help"
					defaultOpen={ false }
					summary={
						<>
							<Icon name="info" size={ 16 } />
							{ __( 'What is always left out', 'blubiq' ) }
						</>
					}
				>
					<div className="zz-bk-help__body">
						<ul>
							<li>
								{ __(
									'The backup folders, including those of other plugins (blubiq-backups, updraft, ai1wm-backups…).',
									'blubiq'
								) }
							</li>
							<li>
								{ __(
									'Caches and the temporary folders of updates.',
									'blubiq'
								) }
							</li>
							<li>
								{ __(
									'The .log, .git and node_modules files.',
									'blubiq'
								) }
							</li>
							<li>
								{ __(
									'wp-config.php: it contains the database password, and the site receiving the backup keeps its own.',
									'blubiq'
								) }
							</li>
						</ul>
					</div>
				</Details>
			</Card>

			<Card
				title={ __( 'File parts', 'blubiq' ) }
				sub={ __(
					'Media, plugins and themes are saved in .zip files of at most this size: smaller parts travel better to storage and can be resumed midway.',
					'blubiq'
				) }
			>
				<div className="zz-px-fields zz-bk-fields">
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						type="number"
						min={ 50 }
						max={ 1000 }
						step={ 50 }
						label={ __( 'Part size (MB)', 'blubiq' ) }
						help={ __(
							'From 50 to 1000. 200 is fine almost always; drop to 50 or 100 on hosting with little memory.',
							'blubiq'
						) }
						value={ String( draft.partMb ) }
						onChange={ ( raw ) =>
							set( {
								partMb: Math.min(
									1000,
									parseInt( raw, 10 ) || 0
								),
							} )
						}
					/>
				</div>
			</Card>

			<Card
				title={ __( 'Alerts', 'blubiq' ) }
				status={ draft.notify === 'never' ? 'off' : 'ok' }
			>
				<Choice
					label={ __( 'Send an email', 'blubiq' ) }
					variant="segmented"
					allowUnset={ false }
					value={ draft.notify }
					options={ [
						{
							value: 'failure',
							label: __( 'Only if it fails', 'blubiq' ),
						},
						{
							value: 'always',
							label: __( 'At every backup', 'blubiq' ),
						},
						{ value: 'never', label: __( 'Never', 'blubiq' ) },
					] }
					onChange={ ( notify ) =>
						set( { notify: notify as Draft[ 'notify' ] } )
					}
				/>
				{ draft.notify !== 'never' && (
					<fieldset className="zz-bk-recipients">
						<legend className="zz-field__label">
							{ __( 'To whom', 'blubiq' ) }
						</legend>
						<RecipientsField
							admins={ config.admins ?? [] }
							adminIds={ draft.admins ?? [] }
							siteEmail={ config.adminEmail }
							onAdmins={ ( admins ) => set( { admins } ) }
							emails={ draft.email }
							onEmails={ ( email ) => set( { email } ) }
						/>
					</fieldset>
				) }
				<div className="zz-bk-smtp">
					<p className="zz-px-muted">
						{ config.emailUrl
							? __(
									'For emails to actually arrive (and not land in spam), the site must send them with a real service.',
									'blubiq'
								)
							: __(
									'Notices are sent with WordPress emails: without an SMTP service they may end up in spam. To make sure they arrive, use bqSend.',
									'blubiq'
								) }
					</p>
					{   }
					{ config.emailUrl ? (
						<Button
							variant="secondary"
							href={ config.emailUrl }
							className="zz-bk-btn"
						>
							<Icon name="mail" size={ 16 } />
							{ __( 'Open SMTP email', 'blubiq' ) }
						</Button>
					) : (
						<Button
							variant="secondary"
							href={ config.bqsendUrl }
							target="_blank"
							rel="noopener noreferrer"
							className="zz-bk-btn"
						>
							<Icon name="external" size={ 16 } />
							{ __( 'Discover bqSend', 'blubiq' ) }
						</Button>
					) }
				</div>
				{ draft.notify !== 'never' && (
					<Locked
						reason={
							status.telegram
								? ''
								: __(
										'It can’t be turned on yet: the Telegram bot is missing. Connect it in blubiq › MCP and bots › Telegram, with blubiq Pro (create the bot with @BotFather and paste the token), then come back here and turn on the alerts.',
										'blubiq'
									)
						}
					>
						<InfoToggle
							label={ __( 'Notices on Telegram too', 'blubiq' ) }
							info={ __(
								'The same notice arrives in the chats connected to the blubiq bot of whoever manages the site.',
								'blubiq'
							) }
							extra={ <TierTag feature="alerts" /> }
							disabled={
								( ! status.telegram || ! alerts.open ) &&
								! draft.telegram
							}
							checked={ !! draft.telegram }
							onChange={ ( telegram ) => set( { telegram } ) }
						/>
					</Locked>
				) }
				{ draft.notify !== 'never' && (
					<Locked
						reason={
							hook.hasUrl || hook.enabled
								? ''
								: __(
										'To turn it on you need the webhook address of the channel: in Slack the Incoming Webhooks app, in Discord Channel integrations › Webhooks, in Teams Workflows. Turn it on, choose the platform, paste the address and save.',
										'blubiq'
									)
						}
						soft
					>
						<InfoToggle
							label={ __(
								'Notices on Slack, Discord, Google Chat, Teams or a webhook too',
								'blubiq'
							) }
							info={ __(
								'The same notice arrives in the webhook channel. The address contains a key: it is saved encrypted and never shown again on this page. Email addresses in the text are not sent out.',
								'blubiq'
							) }
							extra={ <TierTag feature="alerts" /> }
							disabled={ ! alerts.open && ! hook.enabled }
							checked={ hook.enabled }
							onChange={ ( enabled ) => webhook( { enabled } ) }
						/>
					</Locked>
				) }
				{ draft.notify !== 'never' && hook.enabled && (
					<div className="zz-px-fields zz-bk-fields">
						<Select
							label={ __( 'Platform', 'blubiq' ) }
							value={ hook.platform }
							search="off"
							options={ webhookPlatforms() }
							onChange={ ( platform ) =>
								webhook( {
									platform: platform as WebhookPlatform | '',
								} )
							}
						/>
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							type="password"
							autoComplete="new-password"
							label={ __( 'Webhook address', 'blubiq' ) }
							placeholder="https://hooks.slack.com/services/…"
							help={
								hook.hasUrl
									? sprintf(
											/* translators: %s: Masked address. */
											__(
												'Saved: %s. Paste just one to change it.',
												'blubiq'
											),
											hook.hint
										)
									: __(
											'https only. In Slack: Incoming Webhooks app; in Discord: Channel integrations › Webhooks; in Teams: Workflows.',
											'blubiq'
										)
							}
							value={ hookUrl }
							onChange={ setHookUrl }
						/>
						{ hook.hasUrl && (
							<div className="zz-px-actions">
								<Button
									variant="tertiary"
									isDestructive
									onClick={ () => {
										setHookUrl( '' );
										webhook( { hasUrl: false, hint: '' } );
									} }
								>
									{ __( 'Remove the address', 'blubiq' ) }
								</Button>
							</div>
						) }
					</div>
				) }
				{ draft.notify !== 'never' && (
					<div className="zz-px-actions">
						<ActionButton
							icon="send"
							reason={
								dirty
									? __( 'Save the settings first.', 'blubiq' )
									: ''
							}
							onClick={ testNotify }
						>
							{ __( 'Send a test notice', 'blubiq' ) }
						</ActionButton>
					</div>
				) }
			</Card>

			{   }
			<ProSlot
				name="backup.remoteRestore"
				fallback={ <RemoteAccessLock /> }
			/>
			<ProSlot name="backup.realtime" fallback={ <RealtimeLock /> } />

			{ report && reportDraft && (
				<ProSlot
					name="backup.report"
					state={ report }
					draft={ reportDraft }
					dirty={ reportDirty }
					onChange={ setReportDraft }
					fallback={
						<Card title={ __( 'Monthly site report', 'blubiq' ) }>
							<BackupLock
								feature="report"
								title={ __( 'Monthly site report', 'blubiq' ) }
								text={ __(
									'Every month, a summary of the backups sent to the client: how many succeeded, how big they are and where they are.',
									'blubiq'
								) }
							/>
						</Card>
					}
				/>
			) }

			<Card title={ __( 'Restore safety', 'blubiq' ) }>
				<InfoToggle
					label={ __(
						'Restore point before every restore',
						'blubiq'
					) }
					info={ __(
						'Before replacing the database, a quick backup of the current one. If you don’t like the result, restore the restore point and go back to how things were. It can also be turned off in the procedure, one time at a time.',
						'blubiq'
					) }
					checked={ draft.restorePoint }
					onChange={ ( restorePoint ) => set( { restorePoint } ) }
				/>
				<InfoToggle
					label={ __( 'Backup before updates', 'blubiq' ) }
					info={ __(
						'Before updating plugins, themes or WordPress from the dashboard, and before automatic updates, a backup of the database and the parts that change. If an update breaks the site, you go back in a minute.',
						'blubiq'
					) }
					checked={ draft.beforeUpdates }
					onChange={ ( beforeUpdates ) => set( { beforeUpdates } ) }
				/>
				<ProSlot
					name="backup.safeUpdates"
					check={ draft.checkUpdates !== false }
					rollback={ !! draft.rollbackUpdates }
					shots={ !! draft.shotsUpdates }
					beforeUpdates={ draft.beforeUpdates }
					onChange={ ( changes: Partial< Draft > ) => set( changes ) }
					fallback={
						<BackupLock
							feature="safe_updates"
							title={ __( 'Site check after updates', 'blubiq' ) }
							text={ __(
								'After every update bqBackup opens the site and, if it broke, notifies you or rolls back on its own.',
								'blubiq'
							) }
						/>
					}
				/>
				<InfoToggle
					label={ __( 'Before AI changes', 'blubiq' ) }
					extra={ <TierTag feature="before_ai" /> }
					info={ __(
						'Before the AI connected through MCP (or the Telegram bot) changes the design system, pages, menus or products, a quick database backup: at most one per hour, 5 are kept. If the AI makes a mistake, you go back from the backup list.',
						'blubiq'
					) }
					checked={ draft.beforeAi !== false }
					onChange={ ( beforeAi ) => set( { beforeAi } ) }
				/>
			</Card>

			<Card
				title={
					<>
						{ __( 'Automatic restore test', 'blubiq' ) }
						<TierTag feature="verify" />
					</>
				}
				status={
					( draft.verify?.frequency ?? 'weekly' ) === 'off'
						? 'off'
						: 'ok'
				}
				sub={ __(
					'Every so often bqBackup tests the latest backup as if it had to restore it: it checks every file, reads the zips in full and imports the database into test tables, without touching the site. If something is wrong, you get a notice.',
					'blubiq'
				) }
			>
				<Choice
					label={ __( 'When', 'blubiq' ) }
					variant="segmented"
					allowUnset={ false }
					value={ draft.verify?.frequency ?? 'weekly' }
					options={ [
						{
							value: 'weekly',
							label: __( 'Every week', 'blubiq' ),
						},
						{
							value: 'monthly',
							label: __( 'Every month', 'blubiq' ),
						},
						{ value: 'off', label: __( 'Never', 'blubiq' ) },
					] }
					onChange={ ( frequency ) =>
						set( {
							verify: {
								frequency: frequency as
									'off' | 'weekly' | 'monthly',
							},
						} )
					}
				/>
				{ status.verified && (
					<p
						className={ `zz-bk-note-line${
							status.verified.ok ? '' : ' is-error'
						}` }
					>
						<Icon
							name={
								status.verified.ok ? 'check' : 'triangle-alert'
							}
							size={ 15 }
						/>
						{ status.verified.ok
							? sprintf(
									/* translators: %s: Date. */
									__(
										'Last test succeeded on %s.',
										'blubiq'
									),
									dateTime(
										status.verified.time,
										config.timezone
									)
								)
							: sprintf(
									/* translators: 1: Date, 2: Reason. */
									__(
										'Last test failed on %1$s: %2$s',
										'blubiq'
									),
									dateTime(
										status.verified.time,
										config.timezone
									),
									status.verified.message
								) }
					</p>
				) }
			</Card>

			<Card
				title={
					<>
						{ __( 'Encryption', 'blubiq' ) }
						<TierTag feature="encryption" />
					</>
				}
				status={ draft.encryption.enabled ? 'ok' : 'off' }
				sub={ __(
					'With encryption nobody can open the backup without the passphrase: not even someone who finds it in external storage or on the server.',
					'blubiq'
				) }
			>
				<InfoToggle
					label={ __(
						'Encrypt backups with a passphrase',
						'blubiq'
					) }
					info={ __(
						'Every manual backup asks for the passphrase. Without the passphrase the backup can no longer be opened, not even by you: write it down in a safe place. It also encrypts the keys saved by blubiq (SMTP, storage, payments), so on the new site they don’t need to be reconnected.',
						'blubiq'
					) }
					checked={ draft.encryption.enabled }
					disabled={
						! encryptionTier.open && ! draft.encryption.enabled
					}
					onChange={ ( enabled ) => encryption( { enabled } ) }
				/>
				{ draft.encryption.enabled && (
					<div className="zz-bk-phrase">
						<p className="zz-bk-phrase__note">
							<Icon name="lock" size={ 16 } />
							<span>
								{ __(
									'Scheduled backups start on their own, with nobody typing the passphrase: to encrypt them the passphrase must be saved on the site, encrypted with the site key. Anyone getting into the server with that key could read it: that is the price of automatic encrypted backups.',
									'blubiq'
								) }
							</span>
						</p>
						<div className="zz-bk-phrase__state">
							{ draft.encryption.hasPhrase ? (
								<Pill tone="ok">
									{ __(
										'Passphrase saved for scheduled backups',
										'blubiq'
									) }
								</Pill>
							) : (
								<Pill tone={ scheduledOn ? 'warn' : 'off' }>
									{ __( 'No passphrase saved', 'blubiq' ) }
								</Pill>
							) }
							{ draft.encryption.hasPhrase && (
								<Button
									variant="link"
									onClick={ () =>
										encryption( { hasPhrase: false } )
									}
								>
									{ __(
										'Remove the saved passphrase',
										'blubiq'
									) }
								</Button>
							) }
						</div>
						<div className="zz-px-fields zz-bk-fields">
							<TextControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								type="password"
								autoComplete="new-password"
								label={
									draft.encryption.hasPhrase
										? __(
												'Change the saved passphrase',
												'blubiq'
											)
										: __(
												'Passphrase for scheduled backups',
												'blubiq'
											)
								}
								help={ __(
									'You type it, it isn’t read back: after saving, the page doesn’t show it again.',
									'blubiq'
								) }
								value={ phrase }
								onChange={ setPhrase }
							/>
						</div>
						{ scheduledOn &&
							! draft.encryption.hasPhrase &&
							! phrase && (
								<Notice
									status="warning"
									isDismissible={ false }
								>
									{ __(
										'There are scheduled backups but no saved passphrase: without it, they can’t be encrypted.',
										'blubiq'
									) }
								</Notice>
							) }
					</div>
				) }
			</Card>

			<Card title={ __( 'Where the backups are', 'blubiq' ) }>
				<p>
					{ __( 'On the server, in the folder:', 'blubiq' ) }{ ' ' }
					<code className="zz-bk-path">{ status.dir }</code>
				</p>
				<p className="zz-px-muted">
					{ __(
						'The folder is closed to the browser and has a hard-to-guess name. If you uninstall blubiq the backups stay there: delete them from Backups if you no longer need them.',
						'blubiq'
					) }
				</p>
			</Card>

			<FloatingSaveBar
				dirty={ dirty }
				busy={ busy }
				result={ result }
				label={ __( 'Save settings', 'blubiq' ) }
				text={ __( 'You changed the bqBackup settings.', 'blubiq' ) }
				onSave={ () => void save() }
				onReset={ () => {
					setDraft( saved );
					setPhrase( '' );
					if ( report ) {
						setReportDraft( {
							enabled: report.enabled,
							to: report.chosen,
						} );
					}
				} }
			/>
		</div>
	);
}











function Locked( {
	reason,
	soft = false,
	children,
}: {
	reason: string;
	soft?: boolean;
	children: React.ReactNode;
} ) {
	if ( ! reason ) {
		return <>{ children }</>;
	}
	return (
		<Tooltip text={ reason } wrap side="top" className="zz-bk-locked">
			<div className={ soft ? undefined : 'is-locked' }>{ children }</div>
		</Tooltip>
	);
}

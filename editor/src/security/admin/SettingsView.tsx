








import { Button, Notice, TextControl } from '@wordpress/components';
import { __, sprintf, _x } from '../../i18n';
import { Choice } from '../../ui/controls';
import { InfoToggle } from '../../ui/InfoTip';
import { Select } from '../../ui/Select';
import { DataTable } from '../../ui/DataTable';
import { TagField } from '../../ui/TagField';
import { Card, Pill } from '../../pixels/admin/ui';
import { duration, sourceLabel } from './format';
import { ProtectionCards } from './ProtectionCards';
import { RecoveryEmailCard } from './recovery/RecoveryEmailCard';
import { int, useSettingsDraft } from './useSettingsDraft';
import { ProSlot, applyProFilter } from '../../proSlots';
import { SecurityLock, securityLockText } from './SecurityLock';
import type {
	IpSource,
	Notify,
	SecuritySettings,
	SettingsState,
} from './types';

const SOURCES: IpSource[] = [ 'remote', 'cf', 'xff', 'xreal', 'true-client' ];

 
const networkProblem = ( value: string ): string | null =>
	/^[0-9a-f:.]+(\/\d{1,3})?$/i.test( value )
		? null
		: __( 'Enter an IP or a network, for example 10.0.0.0/8.', 'blubiq' );

export function SettingsView( {
	state,
	onState,
	onDirty,
	notify,
}: {
	state: SettingsState;
	onState: ( state: SettingsState ) => void;
	onDirty: ( dirty: boolean ) => void;
	notify: Notify;
} ) {
	const { draft, set, saveBar } = useSettingsDraft( {
		state,
		onState,
		onDirty,
		label: __( 'Save settings', 'blubiq' ),
		text: __( 'You changed the security settings.', 'blubiq' ),
	} );

	const { login, ip, log } = draft;
	
	const logDays = applyProFilter< { max: number; help?: string } >(
		'security.logDays',
		{
			max: Math.max( 30, state.settings.log.days ),
			help: securityLockText( 'pro' ),
		}
	);
	const logMax = logDays.max;
	const suggest = state.ip.suggest;
	const preview = state.ip.preview.find(
		( item ) => item.source === ip.source
	);
	const snippet = `define( '${ state.ip.constant }', true );`;

	return (
		<div className="zz-px-view zz-sec-settings">
			<Card
				id="zz-sec-login"
				title={ __( 'Login protection', 'blubiq' ) }
				status={ login.enabled ? 'ok' : 'off' }
				sub={ __(
					'It applies to the login page, shop login, XML-RPC and application passwords.',
					'blubiq'
				) }
			>
				<InfoToggle
					label={ __(
						'Block people who fail too many times',
						'blubiq'
					) }
					info={ __(
						'Counts failed attempts per connection (IP, or /64 network for IPv6) and per account. At the limit the IP can’t try again for a while; allowed IPs are never blocked.',
						'blubiq'
					) }
					checked={ login.enabled }
					onChange={ ( enabled ) => set( 'login', { enabled } ) }
				/>
				<div className="zz-px-fields zz-sec-fields">
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						type="number"
						min={ 2 }
						max={ 50 }
						label={ __( 'Failed attempts', 'blubiq' ) }
						value={ String( login.maxFailures ) }
						disabled={ ! login.enabled }
						onChange={ ( value ) =>
							set( 'login', { maxFailures: int( value, 50 ) } )
						}
					/>
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						type="number"
						min={ 1 }
						max={ 1440 }
						label={ __( 'In how many minutes', 'blubiq' ) }
						value={ String( login.window ) }
						disabled={ ! login.enabled }
						onChange={ ( value ) =>
							set( 'login', { window: int( value, 1440 ) } )
						}
					/>
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						type="number"
						min={ 1 }
						max={ 10080 }
						label={ __( 'Block (minutes)', 'blubiq' ) }
						value={ String( login.lockout ) }
						disabled={ ! login.enabled }
						onChange={ ( value ) =>
							set( 'login', { lockout: int( value, 10080 ) } )
						}
					/>
				</div>
				<InfoToggle
					label={ __(
						'Longer blocks for repeat offenders',
						'blubiq'
					) }
					info={ __(
						'Each new block within 24 hours lasts twice as long as the previous one, up to the maximum chosen below.',
						'blubiq'
					) }
					checked={ login.progressive }
					disabled={ ! login.enabled }
					onChange={ ( progressive ) =>
						set( 'login', { progressive } )
					}
				/>
				{ login.progressive && (
					<div className="zz-px-fields zz-sec-fields">
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							type="number"
							min={ login.lockout }
							max={ 43200 }
							label={ __( 'Longest block (minutes)', 'blubiq' ) }
							help={ duration( login.maxLockout ) }
							value={ String( login.maxLockout ) }
							disabled={ ! login.enabled }
							onChange={ ( value ) =>
								set( 'login', {
									maxLockout: int( value, 43200 ),
								} )
							}
						/>
					</div>
				) }
				<div className="zz-px-fields zz-sec-fields">
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						type="number"
						min={ 0 }
						max={ 500 }
						label={ __( 'Attempts on the same account', 'blubiq' ) }
						help={ __(
							'From different connections, in the same window. At the limit the account opens only from devices already used and from allowed IPs. 0 to not count them.',
							'blubiq'
						) }
						value={ String( login.userFailures ) }
						disabled={ ! login.enabled }
						onChange={ ( value ) =>
							set( 'login', { userFailures: int( value, 500 ) } )
						}
					/>
				</div>
				<InfoToggle
					label={ __(
						'Same message for wrong name and password',
						'blubiq'
					) }
					info={ __(
						'WordPress says whether the username exists: this way attackers know which accounts to try. With this option the message is always “incorrect username, email or password”, also for “Lost password” and for the APIs.',
						'blubiq'
					) }
					checked={ login.genericErrors }
					onChange={ ( genericErrors ) =>
						set( 'login', { genericErrors } )
					}
				/>
				<InfoToggle
					label={ __(
						'Immediately block anyone using a username that doesn’t exist',
						'blubiq'
					) }
					info={ __(
						'Anyone trying “admin”, “test” or an invented name stays out on the first try. Warning: it also applies to people who mistype their own name.',
						'blubiq'
					) }
					checked={ login.unknownUsers }
					disabled={ ! login.enabled }
					onChange={ ( unknownUsers ) =>
						set( 'login', { unknownUsers } )
					}
				/>
				<InfoToggle
					label={ __(
						'Unblock link by email for administrators',
						'blubiq'
					) }
					info={ __(
						'An administrator who gets locked out can have an unblock link sent to their account email. The form appears only to the connection that just got an administrator’s password wrong, on the block page in place of the login; the email must belong to an administrator, otherwise nothing is sent. At most 3 requests per hour. Turn it off if you prefer not to have the form: the other ways below remain.',
						'blubiq'
					) }
					checked={ login.unlockEmail }
					disabled={ ! login.enabled }
					onChange={ ( unlockEmail ) =>
						set( 'login', { unlockEmail } )
					}
				/>
				{   }
				<ProSlot
					name="security.captcha"
					state={ state }
					checked={ login.captcha }
					onChange={ ( captcha: boolean ) =>
						set( 'login', { captcha } )
					}
					fallback={
						<SecurityLock
							title={ __( 'Login captcha', 'blubiq' ) }
							text={ __(
								'The form captcha under the fields of the login, registration and lost password pages: it stops bots before attempts even count.',
								'blubiq'
							) }
						/>
					}
				/>
			</Card>

			{   }
			<ProSlot
				name="security.countries"
				value={ draft.countries }
				geo={ state.geo }
				onChange={ (
					changes: Partial< SecuritySettings[ 'countries' ] >
				) => set( 'countries', changes ) }
				fallback={
					<Card title={ __( 'Country blocking', 'blubiq' ) }>
						<SecurityLock
							title={ __( 'Country blocking', 'blubiq' ) }
							text={ __(
								'Blocks, or only allows in, visitors from certain countries, across the whole site or only at login.',
								'blubiq'
							) }
						/>
					</Card>
				}
			/>

			<Card
				title={ __( 'Visitor IPs', 'blubiq' ) }
				sub={ __(
					'Behind Cloudflare, another CDN or a proxy, the connection’s IP is the proxy’s: all visitors would look like the same person. Choose where to read the real IP from. It applies to all of blubiq (including the form limit and comments).',
					'blubiq'
				) }
			>
				{ suggest.source !== ip.source &&
					suggest.source !== 'remote' && (
						<Notice status="info" isDismissible={ false }>
							<p>
								{ suggest.provider
									? sprintf(
											/* translators: 1: CDN detected, 2: Recommended choice. */
											__(
												'The site goes through %1$s: we recommend “%2$s”.',
												'blubiq'
											),
											suggest.provider,
											sourceLabel( suggest.source )
										)
									: sprintf(
											/* translators: %s: Recommended choice. */
											__(
												'Requests come from a proxy: we recommend “%s”.',
												'blubiq'
											),
											sourceLabel( suggest.source )
										) }
							</p>
							<Button
								variant="secondary"
								onClick={ () =>
									set( 'ip', { source: suggest.source } )
								}
							>
								{ __( 'Use this', 'blubiq' ) }
							</Button>
						</Notice>
					) }
				<Select
					label={ __( 'Read the IP from', 'blubiq' ) }
					value={ ip.source }
					options={ SOURCES.map( ( source ) => ( {
						value: source,
						label: sourceLabel( source ),
					} ) ) }
					onChange={ ( source ) =>
						set( 'ip', { source: source as IpSource } )
					}
				/>
				<DataTable
					className="zz-sec-table"
					label={ __(
						'IP of your request for each choice',
						'blubiq'
					) }
					id="security-ip-preview"
					select={ false }
					perPage={ false }
					rows={ state.ip.preview }
					rowKey={ ( item ) => item.source }
					
					sortBy="order"
					rowClass={ ( item ) =>
						item.source === ip.source ? 'is-current' : ''
					}
					columns={ [
						{
							key: 'header',
							label: __( 'From where', 'blubiq' ),
							value: ( item ) => item.header,
							render: ( item ) => <code>{ item.header }</code>,
						},
						{
							key: 'present',
							label: __( 'In your request', 'blubiq' ),
							sortable: false,
							value: ( item ) =>
								item.present
									? __( 'Present', 'blubiq' )
									: __( 'Missing', 'blubiq' ),
							render: ( item ) => (
								<>
									{ item.present ? (
										<Pill tone="ok">
											{ __( 'Present', 'blubiq' ) }
										</Pill>
									) : (
										<Pill tone="off">
											{ __( 'Missing', 'blubiq' ) }
										</Pill>
									) }
									{ item.present && ! item.trusted && (
										<Pill tone="warn">
											{ __(
												'Untrusted proxy',
												'blubiq'
											) }
										</Pill>
									) }
								</>
							),
						},
						{
							key: 'ip',
							label: __( 'Your IP would be', 'blubiq' ),
							sortable: false,
							value: ( item ) => item.ip || '—',
							render: ( item ) => <code>{ item.ip || '—' }</code>,
						},
					] }
				/>
				{ preview && ip.source !== 'remote' && ! preview.present && (
					<p className="zz-px-error">
						{ __(
							'Your request doesn’t have this header: check that you chose the right one, or the IP will stay the connection’s.',
							'blubiq'
						) }
					</p>
				) }
				<TagField
					label={ __( 'Trusted proxies (optional)', 'blubiq' ) }
					help={ __(
						'IPs or networks of your proxies. If the list isn’t empty, the header is trusted only for requests coming from here (or from a private network). For Cloudflare its networks are enough, already known to blubiq.',
						'blubiq'
					) }
					values={ ip.proxies }
					validate={ networkProblem }
					normalize={ ( value ) => value.trim().toLowerCase() }
					max={ 50 }
					placeholder="10.0.0.0/8"
					onChange={ ( proxies ) => set( 'ip', { proxies } ) }
				/>
			</Card>

			<ProtectionCards
				draft={ draft }
				set={ set }
				int={ int }
				shared={ state.shared }
			/>

			<Card
				title={ __( 'Log', 'blubiq' ) }
				sub={ __(
					'Logins, failed attempts, blocks and alerts. Only administrators can see it; older rows are deleted every day.',
					'blubiq'
				) }
			>
				<Choice
					label={ __( 'IPs in the log', 'blubiq' ) }
					variant="segmented"
					allowUnset={ false }
					value={ log.ip }
					options={ [
						{
							value: 'truncated',
							label: __( 'Truncated', 'blubiq' ),
						},
						{
							value: 'full',
							label: _x(
								'Full',
								'settings view, whole',
								'blubiq'
							),
						},
						{
							value: 'none',
							label: __( 'Don’t save it', 'blubiq' ),
						},
					] }
					onChange={ ( value ) =>
						set( 'log', {
							ip: value as SecuritySettings[ 'log' ][ 'ip' ],
						} )
					}
				/>
				<p className="zz-px-muted">
					{ __(
						'Truncated (recommended for privacy): the last part becomes 0, for example 203.0.113.0. Active blocks still use the full IP while they last.',
						'blubiq'
					) }
				</p>
				<div className="zz-px-fields zz-sec-fields">
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						type="number"
						min={ 1 }
						max={ logMax }
						label={ _x(
							'Days to keep',
							'settings view, retention period',
							'blubiq'
						) }
						help={ logDays.help }
						value={ String( log.days ) }
						onChange={ ( value ) =>
							set( 'log', { days: int( value, logMax ) } )
						}
					/>
				</div>
				<InfoToggle
					label={ __( 'Also log successful logins', 'blubiq' ) }
					checked={ log.success }
					onChange={ ( success ) => set( 'log', { success } ) }
				/>
				<InfoToggle
					label={ __( 'Site activity log', 'blubiq' ) }
					info={ __(
						'Records who, and from which IP (as chosen above), installs, activates, deactivates, updates or deletes a plugin, changes the theme, updates WordPress, creates or deletes a user, changes their role or changes sensitive options (site address, administrator email, open registration, default role).',
						'blubiq'
					) }
					checked={ log.activity }
					onChange={ ( activity ) => set( 'log', { activity } ) }
				/>
			</Card>

			{   }
			<ProSlot
				name="security.cleanupPermissions"
				value={ draft.cleanup }
				onChange={ (
					changes: Partial< SecuritySettings[ 'cleanup' ] >
				) => set( 'cleanup', changes ) }
				fallback={
					<Card title={ __( 'Automatic cleanup', 'blubiq' ) }>
						<SecurityLock
							title={ __(
								'Quarantine and automatic cleanup',
								'blubiq'
							) }
							text={ __(
								'After a scan with serious problems, blubiq quarantines the files, puts the originals back and, if you allow it, updates plugins and WordPress and changes the keys and passwords.',
								'blubiq'
							) }
						/>
					</Card>
				}
			/>

			{   }
			<RecoveryEmailCard notify={ notify } />

			<Card
				title={ __( 'If you lock yourself out', 'blubiq' ) }
				sub={ __(
					'Add your IP to the allowed IPs (Logins tab) and you avoid it. If it happens anyway and you are an administrator: on the block page enter your account email and you receive an unblock link (valid for 30 minutes, if the option above is on); or wait for the block to end, log in from another connection (for example your phone without Wi-Fi) or ask another administrator to unblock you. If you can’t in any way and you have access to the site files (FTP or hosting panel), add this line to wp-config.php, before “That’s all, stop editing!”: it turns off every block until you remove it. It is not a secret: without access to the files it is useless to anyone.',
					'blubiq'
				) }
				status={ state.emergency ? 'error' : undefined }
			>
				<pre className="zz-sec-code">
					<code>{ snippet }</code>
				</pre>
				{ state.emergency && (
					<Notice status="error" isDismissible={ false }>
						{ __(
							'It is on now: no block works. Remove it as soon as you can.',
							'blubiq'
						) }
					</Notice>
				) }
			</Card>

			{ saveBar }
		</div>
	);
}

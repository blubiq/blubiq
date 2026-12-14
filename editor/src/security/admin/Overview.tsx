






import { useEffect } from 'react';
import { Button, Notice } from '@wordpress/components';
import { __, _n, sprintf, _x } from '../../i18n';
import { Card, Pill, type DotTone } from '../../pixels/admin/ui';
import { DataTable } from '../../ui/DataTable';
import { errorText, securityApi } from './api';
import { dateTime, duration, eventInfo, number, sourceLabel } from './format';
import { ActionButton, DaysChart, Kpi, logColumns } from './parts';
import { UltraCards } from './UltraCards';
import type {
	ListsState,
	Notify,
	SecurityAdminConfig,
	SecurityState,
	SettingsState,
	View,
} from './types';

export function Overview( {
	state,
	lists,
	config,
	security,
	onState,
	onLists,
	go,
	notify,
}: {
	state: SecurityState;
	lists: ListsState;
	config: SecurityAdminConfig;
	 
	security: SettingsState;
	onState: ( state: SecurityState ) => void;
	onLists: ( lists: ListsState ) => void;
	 
	go: ( view: View, anchor?: string ) => void;
	notify: Notify;
} ) {
	
	useEffect( () => {
		let live = true;
		securityApi
			.state()
			.then( ( next ) => live && onState( next ) )
			.catch( () => undefined );
		return () => {
			live = false;
		};
	}, [ onState ] );

	const { protection, counts } = state;
	const settings = security.settings;
	const mine = protection.ip;
	const allowlisted =
		protection.allowlisted ||
		lists.allow.some( ( item ) => item.value === mine );

	const allowMe = async () => {
		try {
			onLists(
				await securityApi.allow(
					mine,
					sprintf(
						/* translators: %s: User name. */
						__( 'IP of %s', 'blubiq' ),
						config.user.login
					)
				)
			);
			onState( {
				...state,
				protection: { ...protection, allowlisted: true },
			} );
			notify( __( 'Your IP is among the allowed ones.', 'blubiq' ) );
		} catch ( error ) {
			notify(
				errorText( error, __( 'It could not be added.', 'blubiq' ) ),
				'error'
			);
		}
	};

	let protectionTone: DotTone = 'ok';
	if ( protection.emergency ) {
		protectionTone = 'error';
	} else if ( ! protection.enabled ) {
		protectionTone = 'off';
	}
	const failedTone: DotTone = counts.failed.day > 0 ? 'error' : 'ok';
	const scan = state.scan;
	let scanTone: DotTone = 'off';
	if ( scan && scan.last ) {
		scanTone = scan.critical > 0 ? 'error' : 'ok';
	}
	const hardening = state.hardening;
	const twoFactor = state.twoFactor;
	let twoTone: DotTone = 'off';
	if ( twoFactor.enabled ) {
		twoTone = twoFactor.protected > 0 ? 'ok' : 'error';
	}

	return (
		<div className="zz-px-view zz-sec-overview">
			{ protection.emergency && (
				<Notice status="error" isDismissible={ false }>
					{ sprintf(
						/* translators: %s: Constant name. */
						__(
							'The %s constant in wp-config.php turns off every block: the log continues, but nobody is stopped. Remove it as soon as you have fixed your access.',
							'blubiq'
						),
						security.ip.constant
					) }
				</Notice>
			) }

			<div className="zz-sec-kpis">
				<Kpi
					icon="triangle-alert"
					tone="warn"
					label={ __( 'Failed attempts in 24 hours', 'blubiq' ) }
					value={ counts.failed.day }
					note={ sprintf(
						/* translators: 1: Attempts in 7 days, 2: In 30 days. */
						__( '%1$s in 7 days · %2$s in 30', 'blubiq' ),
						number( counts.failed.week ),
						number( counts.failed.month )
					) }
				/>
				<Kpi
					icon="lock"
					tone="error"
					label={ __( 'Active blocks', 'blubiq' ) }
					value={ state.active }
					note={ sprintf(
						/* translators: %s: Blocks in 7 days. */
						__( '%s blocks in 7 days', 'blubiq' ),
						number( counts.lockouts.week )
					) }
				/>
				<Kpi
					icon="devices"
					tone="warn"
					label={ _x(
						'Logins from new devices',
						'security overview, alternate word order',
						'blubiq'
					) }
					value={ counts.suspicious.month }
					note={ __( 'In the last 30 days', 'blubiq' ) }
				/>
				<Kpi
					icon="log-in"
					label={ __( 'Successful logins in 24 hours', 'blubiq' ) }
					value={ counts.logins.day }
					note={ sprintf(
						/* translators: %s: Logins in 7 days. */
						__( '%s in 7 days', 'blubiq' ),
						number( counts.logins.week )
					) }
				/>
			</div>

			<div className="zz-px-grid zz-sec-grid zz-sec-grid--3">
				<Card
					title={ __( 'Login protection', 'blubiq' ) }
					status={ protectionTone }
					actions={
						<Button
							variant="secondary"
							onClick={ () => go( 'settings', 'login' ) }
						>
							{ __( 'Settings', 'blubiq' ) }
						</Button>
					}
				>
					{ protection.enabled && ! protection.emergency ? (
						<p className="zz-px-muted">
							{ sprintf(
								/* translators: 1: Attempts, 2: Minutes, 3: Block duration. */
								__(
									'After %1$d failed attempts in %2$d minutes the IP stays out for %3$s, longer if it tries again.',
									'blubiq'
								),
								settings.login.maxFailures,
								settings.login.window,
								duration( settings.login.lockout )
							) }
						</p>
					) : (
						<p className="zz-px-muted">
							{ __(
								'Failed attempts are logged but nobody is blocked.',
								'blubiq'
							) }
						</p>
					) }
					<div className="zz-sec-facts">
						<span>
							<span className="zz-px-muted">
								{ __( 'Your IP', 'blubiq' ) }
							</span>
							<code>{ mine || '—' }</code>
							{ allowlisted && (
								<Pill tone="ok">
									{ _x(
										'Allowed',
										'overview, permitted status',
										'blubiq'
									) }
								</Pill>
							) }
						</span>
						<span>
							<span className="zz-px-muted">
								{ __( 'IP read from', 'blubiq' ) }
							</span>
							{ sourceLabel( protection.source ) }
						</span>
					</div>
					{ ! allowlisted && mine && (
						<div className="zz-px-actions">
							<ActionButton icon="plus" onClick={ allowMe }>
								{ __(
									'Add my IP to the allowed ones',
									'blubiq'
								) }
							</ActionButton>
						</div>
					) }
				</Card>

				<Card
					title={ __( 'Email alerts', 'blubiq' ) }
					status={ protection.alerts ? 'ok' : 'off' }
					actions={
						<Button
							variant="secondary"
							onClick={ () => go( 'reports', 'alerts' ) }
						>
							{ __( 'Change', 'blubiq' ) }
						</Button>
					}
				>
					<p className="zz-px-muted">
						{ protection.alerts
							? __(
									'You get an email for logins from new devices, blocks and mass attempts.',
									'blubiq'
								)
							: __( 'Alerts are off.', 'blubiq' ) }
					</p>
					{ protection.alerts && (
						<p>
							{ protection.recipients.length
								? protection.recipients.join( ', ' )
								: __( 'No valid address', 'blubiq' ) }
						</p>
					) }
					<p className="zz-px-muted">
						{ sprintf(
							/* translators: %s: Alerts in 30 days. */
							_n(
								'%s alert in the last 30 days.',
								'%s alerts in the last 30 days.',
								counts.alerts.month,
								'blubiq'
							),
							number( counts.alerts.month )
						) }
					</p>
				</Card>

				<Card
					title={ __( 'Two-step verification', 'blubiq' ) }
					status={ twoTone }
					actions={
						<Button
							variant="secondary"
							onClick={ () =>
								go(
									'twofactor',
									twoFactor.enabled && ! twoFactor.mine
										? 'mine'
										: 'rules'
								)
							}
						>
							{ twoFactor.enabled && ! twoFactor.mine
								? __( 'Turn it on for yourself', 'blubiq' )
								: __( 'Change', 'blubiq' ) }
						</Button>
					}
				>
					{ twoFactor.enabled ? (
						<>
							<p className="zz-sec-bignum">
								{ sprintf(
									/* translators: 1: Administrators with verification, 2: Administrators. */
									_x(
										'%1$s of %2$s',
										'overview progress count',
										'blubiq'
									),
									number( twoFactor.protected ),
									number( twoFactor.admins )
								) }
							</p>
							<p className="zz-px-muted">
								{ __(
									'administrators have it on. Three ways for the second step: passkey, authenticator app and code by email.',
									'blubiq'
								) }
							</p>
							<p className="zz-px-muted">
								{ twoFactor.required.length
									? __(
											'It is mandatory for some roles.',
											'blubiq'
										)
									: __(
											'It is optional: you can make it mandatory for the roles you want in 2FA check.',
											'blubiq'
										) }
							</p>
						</>
					) : (
						<p className="zz-px-muted">
							{ __( 'Two-step verification is off.', 'blubiq' ) }
						</p>
					) }
				</Card>
			</div>

			{   }
			<div className="zz-px-grid zz-sec-grid zz-sec-grid--3">
				<Card
					title={ __( 'Request firewall', 'blubiq' ) }
					status={ state.firewall.mode === 'block' ? 'ok' : 'off' }
					actions={
						<Button
							variant="secondary"
							onClick={ () => go( 'settings', 'firewall' ) }
						>
							{ __( 'Change', 'blubiq' ) }
						</Button>
					}
				>
					<p>
						{ state.firewall.mode === 'block' &&
							__( 'Blocks attack requests.', 'blubiq' ) }
						{ state.firewall.mode === 'log' &&
							__(
								'Log only: flags attack requests without blocking them.',
								'blubiq'
							) }
						{ state.firewall.mode === 'off' &&
							__( 'The firewall is off.', 'blubiq' ) }
					</p>
					<p className="zz-px-muted">
						{ sprintf(
							/* translators: 1: Requests in 24 hours, 2: In 7 days. */
							__(
								'%1$s requests intercepted in 24 hours · %2$s in 7 days',
								'blubiq'
							),
							number( counts.firewall.day ),
							number( counts.firewall.week )
						) }
					</p>
					<p className="zz-px-muted">
						{ sprintf(
							/* translators: %s: IPs currently blocked by the firewall. */
							_n(
								'%s IP blocked by the firewall right now.',
								'%s IPs blocked by the firewall right now.',
								state.firewall.active,
								'blubiq'
							),
							number( state.firewall.active )
						) }
					</p>
				</Card>
				<Card
					title={ __( 'Site scan', 'blubiq' ) }
					status={ scanTone }
					actions={
						<Button
							variant="secondary"
							onClick={ () => go( 'scan' ) }
						>
							{ __( 'Open the scan', 'blubiq' ) }
						</Button>
					}
				>
					{ scan && scan.last ? (
						<>
							<div className="zz-sec-facts">
								{ scan.score !== null && (
									<span>
										<span className="zz-px-muted">
											{ __( 'Score', 'blubiq' ) }
										</span>
										<strong>{ scan.score }/100</strong>
									</span>
								) }
								<span>
									<Pill
										tone={ scan.critical ? 'error' : 'ok' }
									>
										{ sprintf(
											/* translators: %d: Serious issues. */
											_n(
												'%d serious problem',
												'%d serious problems',
												scan.critical,
												'blubiq'
											),
											scan.critical
										) }
									</Pill>
									<Pill
										tone={ scan.warnings ? 'warn' : 'ok' }
									>
										{ sprintf(
											/* translators: %d: Notices. */
											_n(
												'%d notice',
												'%d notices',
												scan.warnings,
												'blubiq'
											),
											scan.warnings
										) }
									</Pill>
								</span>
							</div>
							<p className="zz-px-muted">
								{ sprintf(
									/* translators: %s: Date of the last scan. */
									__( 'Last scan: %s', 'blubiq' ),
									dateTime( scan.last, config.timezone )
								) }
							</p>
						</>
					) : (
						<p className="zz-px-muted">
							{ __(
								'Checks the site’s files, plugins, users and settings for security problems.',
								'blubiq'
							) }
						</p>
					) }
				</Card>

				<Card
					title={ __( 'Server protections', 'blubiq' ) }
					status={ hardening && hardening.active > 0 ? 'ok' : 'off' }
					actions={
						<Button
							variant="secondary"
							onClick={ () => go( 'hardening' ) }
						>
							{ __( 'Open protections', 'blubiq' ) }
						</Button>
					}
				>
					{ hardening ? (
						<p>
							{ sprintf(
								/* translators: 1: Protections enabled, 2: Protections available. */
								__( '%1$d of %2$d protections on.', 'blubiq' ),
								hardening.active,
								hardening.available
							) }
							{ hardening.server && (
								<span className="zz-px-muted">
									{ ' ' }
									{ sprintf(
										/* translators: %s: Server (Apache, Nginx…). */
										__( 'Server: %s.', 'blubiq' ),
										hardening.server
									) }
								</span>
							) }
						</p>
					) : (
						<p className="zz-px-muted">
							{ __(
								'Rules in the .htaccess file and WordPress filters that close the doors attacks use most.',
								'blubiq'
							) }
						</p>
					) }
				</Card>
			</div>

			{   }
			<UltraCards
				state={ state }
				timezone={ config.timezone }
				onState={ onState }
				go={ go }
				notify={ notify }
			/>

			<Card
				title={ __( 'Failed attempts, last 30 days', 'blubiq' ) }
				status={ failedTone }
				sub={ __(
					'Each column is a day: logins with a wrong name or password from the login page, the shop, XML-RPC and application passwords.',
					'blubiq'
				) }
				actions={
					<Button
						variant="secondary"
						onClick={ () => go( 'access' ) }
					>
						{ __( 'Open the log', 'blubiq' ) }
					</Button>
				}
			>
				<DaysChart
					points={ state.days.map( ( day ) => ( {
						day: day.day,
						value: day.login_failed,
					} ) ) }
					unit={ ( value ) =>
						sprintf(
							/* translators: %s: Number of attempts. */
							_n(
								'%s failed attempt',
								'%s failed attempts',
								value,
								'blubiq'
							),
							number( value )
						)
					}
				/>
			</Card>

			<Card
				title={ __( 'Latest suspicious logins and blocks', 'blubiq' ) }
				status={ state.recent.length ? 'error' : 'ok' }
			>
				{ state.recent.length ? (
					
					<DataTable
						label={ __(
							'Latest suspicious logins and blocks',
							'blubiq'
						) }
						id="security-recent"
						className="zz-sec-table"
						columns={ logColumns( config.timezone ) }
						rows={ state.recent }
						rowKey={ ( row ) => row.id }
						
						sortBy="order"
						rowLabel={ ( row ) =>
							`${ eventInfo( row.event ).label } ${ dateTime(
								row.time,
								config.timezone
							) }`
						}
					/>
				) : (
					<p className="zz-px-muted">
						{ __(
							'No blocks and no logins from new devices. Good.',
							'blubiq'
						) }
					</p>
				) }
			</Card>
		</div>
	);
}

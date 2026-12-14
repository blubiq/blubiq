





import { TextControl } from '@wordpress/components';
import { __, sprintf, _x } from '../../i18n';
import { Choice } from '../../ui/controls';
import { InfoToggle } from '../../ui/InfoTip';
import { Card } from '../../pixels/admin/ui';
import { ExtendedFirewallCard } from './extended/ExtendedFirewallCard';
import { duration, planNeeded } from './format';
import type { FirewallMode, SecuritySettings, SharedListsInfo } from './types';

type Section = keyof SecuritySettings;

export interface ProtectionCardsProps {
	draft: SecuritySettings;
	 
	set: < K extends Section >(
		section: K,
		changes: Partial< SecuritySettings[ K ] >
	) => void;
	 
	int: ( raw: string, max: number ) => number;
	 
	shared?: SharedListsInfo;
}

export function ProtectionCards( {
	draft,
	set,
	int,
	shared,
}: ProtectionCardsProps ) {
	const { firewall, vulnerabilities, passwords } = draft;
	const blocking = firewall.mode !== 'off';

	return (
		<>
			<Card
				id="zz-sec-firewall"
				title={ __( 'Request firewall', 'blubiq' ) }
				status={ firewall.mode === 'block' ? 'ok' : 'off' }
				sub={ __(
					'Checks the path, address, cookies and submitted data of people who don’t manage the content, before WordPress starts: SQL injection, scripts in requests, paths like ../../etc/passwd, null bytes and the best-known attack tools (sqlmap, nikto…). Allowed IPs and anyone logged in as editor or administrator are never checked.',
					'blubiq'
				) }
			>
				<Choice
					label={ __( 'What it does', 'blubiq' ) }
					variant="segmented"
					allowUnset={ false }
					value={ firewall.mode }
					options={ [
						{ value: 'block', label: __( 'Lock', 'blubiq' ) },
						{
							value: 'log',
							label: __( 'Log only', 'blubiq' ),
						},
						{
							value: 'off',
							label: _x( 'Off', 'status, masculine', 'blubiq' ),
						},
					] }
					onChange={ ( mode ) =>
						set( 'firewall', { mode: mode as FirewallMode } )
					}
				/>
				<p className="zz-px-muted">
					{ __(
						'“Log only” blocks nothing: it writes to the log (Logins tab) what it would have blocked. Use it for a while if you worry about false positives, for example with forms that receive code or technical text.',
						'blubiq'
					) }
				</p>
				<div className="zz-px-fields zz-sec-fields">
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						type="number"
						min={ 2 }
						max={ 100 }
						label={ __( 'Blocked requests', 'blubiq' ) }
						help={ __(
							'After these, the IP stays out of the whole site.',
							'blubiq'
						) }
						value={ String( firewall.maxBlocked ) }
						disabled={ firewall.mode !== 'block' }
						onChange={ ( value ) =>
							set( 'firewall', { maxBlocked: int( value, 100 ) } )
						}
					/>
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						type="number"
						min={ 1 }
						max={ 1440 }
						label={ __( 'In how many minutes', 'blubiq' ) }
						value={ String( firewall.window ) }
						disabled={ firewall.mode !== 'block' }
						onChange={ ( value ) =>
							set( 'firewall', { window: int( value, 1440 ) } )
						}
					/>
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						type="number"
						min={ 1 }
						max={ 10080 }
						label={ __( 'Block (minutes)', 'blubiq' ) }
						help={ duration( firewall.blockMinutes ) }
						value={ String( firewall.blockMinutes ) }
						disabled={ firewall.mode !== 'block' }
						onChange={ ( value ) =>
							set( 'firewall', {
								blockMinutes: int( value, 10080 ),
							} )
						}
					/>
				</div>
				<InfoToggle
					label={ __(
						'Block people who look for pages that don’t exist',
						'blubiq'
					) }
					info={ __(
						'Counts not-found pages (404) per IP: normal ones count 1, requests to bait files like .env, .git/config, wp-config.php.bak, phpmyadmin, .sql or backup.zip count 5. Over the limit the IP stays out for a while. It doesn’t apply to logged-in users, allowed IPs and the real Googlebot and Bingbot (verified with reverse and forward DNS).',
						'blubiq'
					) }
					checked={ firewall.scanners }
					disabled={ ! blocking }
					onChange={ ( scanners ) => set( 'firewall', { scanners } ) }
				/>
				{ firewall.scanners && blocking && (
					<div className="zz-px-fields zz-sec-fields zz-sec-indent">
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							type="number"
							min={ 5 }
							max={ 1000 }
							label={ __( '404 points allowed', 'blubiq' ) }
							value={ String( firewall.max404 ) }
							onChange={ ( value ) =>
								set( 'firewall', {
									max404: int( value, 1000 ),
								} )
							}
						/>
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							type="number"
							min={ 1 }
							max={ 1440 }
							label={ __( 'In how many minutes', 'blubiq' ) }
							value={ String( firewall.window404 ) }
							onChange={ ( value ) =>
								set( 'firewall', {
									window404: int( value, 1440 ),
								} )
							}
						/>
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							type="number"
							min={ 1 }
							max={ 10080 }
							label={ __( 'Block (minutes)', 'blubiq' ) }
							help={ duration( firewall.block404 ) }
							value={ String( firewall.block404 ) }
							onChange={ ( value ) =>
								set( 'firewall', {
									block404: int( value, 10080 ),
								} )
							}
						/>
					</div>
				) }
				<InfoToggle
					label={ __( 'blubiq security lists', 'blubiq' ) }
					info={ __(
						'Every day the site downloads from blubiq updated firewall rules and malicious file signatures, plus the IPs that attacked several sites in recent days: these can’t log in, submit forms or use XML-RPC, but they read pages like everyone else. In return the site reports the unreadable fingerprint of the IPs it blocks, never other data. The privacy policy says so by itself. The site must be connected to blubiq.',
						'blubiq'
					) }
					note={ sharedNote( firewall.shared, shared ) }
					checked={ firewall.shared }
					onChange={ ( on ) => set( 'firewall', { shared: on } ) }
				/>
				{ firewall.shared && (
					<div className="zz-sec-indent">
						<InfoToggle
							label={ __(
								'Also stop the Tor network on login and submissions',
								'blubiq'
							) }
							info={ __(
								'People using Tor can read pages but can’t log in, submit forms or use XML-RPC. Useful if you receive many attacks from Tor; leave it off if the people writing to you may need to stay anonymous.',
								'blubiq'
							) }
							checked={ firewall.tor }
							onChange={ ( tor ) => set( 'firewall', { tor } ) }
						/>
					</div>
				) }
			</Card>

			{   }
			<ExtendedFirewallCard />

			<Card
				title={ __( 'Known vulnerabilities', 'blubiq' ) }
				status={ vulnerabilities.enabled ? 'ok' : 'off' }
				sub={ __(
					'In the site scan, WordPress, plugins and themes installed are compared with the wpvulnerability.net database of known vulnerabilities.',
					'blubiq'
				) }
			>
				<InfoToggle
					label={ __(
						'Look for known vulnerabilities in the scan',
						'blubiq'
					) }
					info={ __(
						'Only the technical name (slug) and version of each plugin and theme and the WordPress version leave for the service, nothing else: no data about the site, users or visitors, and not even the site address. Responses are kept for 12 hours. If the service doesn’t respond, the scan flags it as “not checked”, without errors.',
						'blubiq'
					) }
					checked={ vulnerabilities.enabled }
					onChange={ ( enabled ) =>
						set( 'vulnerabilities', { enabled } )
					}
				/>
			</Card>

			<Card
				title={ __( 'Password', 'blubiq' ) }
				status={ passwords.breached || passwords.strong ? 'ok' : 'off' }
				sub={ __(
					'Leaked passwords and strong passwords for people who manage the content or the site.',
					'blubiq'
				) }
			>
				<InfoToggle
					label={ __( 'Reject leaked passwords', 'blubiq' ) }
					info={ __(
						'Checks with Have I Been Pwned whether the new password has appeared in data breaches. Only the start (5 characters) of the password’s SHA-1 fingerprint leaves the site, never the password: the comparison with the rest happens here. It applies to the profile, password reset and user creation. When editors and administrators log in, login goes through, but a dashboard notice remains until they change the password. If the service doesn’t respond, the password passes.',
						'blubiq'
					) }
					checked={ passwords.breached }
					onChange={ ( breached ) =>
						set( 'passwords', { breached } )
					}
				/>
				<InfoToggle
					label={ __(
						'Strong passwords for editors and administrators',
						'blubiq'
					) }
					info={ __(
						'At least 12 characters, without the username or the part before the @ of the email, and at least 3 of 4 character types (lowercase, uppercase, numbers, symbols) or at least 16 characters, for example a phrase. It applies to roles that edit other people’s content or manage the site.',
						'blubiq'
					) }
					checked={ passwords.strong }
					onChange={ ( strong ) => set( 'passwords', { strong } ) }
				/>
			</Card>
		</>
	);
}







function sharedNote( on: boolean, shared?: SharedListsInfo ) {
	if ( ! on || ! shared ) {
		return undefined;
	}
	if ( ! shared.linked ) {
		return (
			<>
				{ __(
					'The site is not connected to blubiq: the lists stay off until you connect it.',
					'blubiq'
				) }{ ' ' }
				<a href={ shared.accountUrl }>
					{ __( 'Connect the site', 'blubiq' ) }
				</a>
			</>
		);
	}
	if ( shared.error ) {
		return shared.error;
	}
	if ( ! shared.downloaded ) {
		return __(
			'The lists arrive within a few minutes of saving.',
			'blubiq'
		);
	}
	const counts = sprintf(
		/* translators: 1: Rules, 2: Signatures, 3: IPs. */
		__(
			'Updated every day: %1$d rules, %2$d signatures, %3$d IPs attacking multiple sites.',
			'blubiq'
		),
		shared.rules,
		shared.signatures,
		shared.ips
	);
	
	return shared.delay
		? `${ counts } ${ sprintf(
				/* translators: 1: Days, 2: Required level (SecurityPro). */
				__(
					'With the free version, new rules and signatures arrive after %1$d days and the IPs that attack only with %2$s, which gets them right away.',
					'blubiq'
				),
				shared.delay,
				planNeeded( 'pro' )
			) }`
		: counts;
}

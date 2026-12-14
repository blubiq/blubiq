


import { __, _n, sprintf, _x } from '../../i18n';
import type { IpSource, LogEvent, LogRow } from './types';
import { uiLocale } from '../../ui/locale';

 
export type Tone = 'ok' | 'warn' | 'error' | 'off';

 
export const eventInfo = ( event: LogEvent ): { label: string; tone: Tone } =>
	( {
		login_ok: { label: __( 'Login', 'blubiq' ), tone: 'ok' as Tone },
		login_failed: {
			label: __( 'Failed attempt', 'blubiq' ),
			tone: 'warn' as Tone,
		},
		lockout: { label: __( 'Block', 'blubiq' ), tone: 'error' as Tone },
		unlock: { label: __( 'Unblock', 'blubiq' ), tone: 'off' as Tone },
		blocked_request: {
			label: __( 'Request blocked', 'blubiq' ),
			tone: 'error' as Tone,
		},
		suspicious_login: {
			label: __( 'New device', 'blubiq' ),
			tone: 'warn' as Tone,
		},
		settings_changed: {
			label: __( 'Settings', 'blubiq' ),
			tone: 'off' as Tone,
		},
		list_changed: {
			label: __( 'IP list', 'blubiq' ),
			tone: 'off' as Tone,
		},
		alert_sent: {
			label: __( 'Alert sent', 'blubiq' ),
			tone: 'off' as Tone,
		},
		twofactor_on: {
			label: __( 'Verification turned on', 'blubiq' ),
			tone: 'ok' as Tone,
		},
		twofactor_off: {
			label: __( 'Verification turned off', 'blubiq' ),
			tone: 'warn' as Tone,
		},
		twofactor_failed: {
			label: __( 'Wrong code', 'blubiq' ),
			tone: 'warn' as Tone,
		},
		twofactor_recovery: {
			label: __( 'Recovery code used', 'blubiq' ),
			tone: 'warn' as Tone,
		},
		firewall_blocked: {
			label: __( 'Firewall', 'blubiq' ),
			tone: 'error' as Tone,
		},
		password_breached: {
			label: __( 'Leaked password', 'blubiq' ),
			tone: 'warn' as Tone,
		},
		plugin_installed: {
			label: __( 'Plugin installed', 'blubiq' ),
			tone: 'off' as Tone,
		},
		plugin_activated: {
			label: __( 'Plugin activated', 'blubiq' ),
			tone: 'off' as Tone,
		},
		plugin_deactivated: {
			label: __( 'Plugin deactivated', 'blubiq' ),
			tone: 'off' as Tone,
		},
		plugin_deleted: {
			label: __( 'Plugin deleted', 'blubiq' ),
			tone: 'warn' as Tone,
		},
		plugin_updated: {
			label: __( 'Plugin updated', 'blubiq' ),
			tone: 'off' as Tone,
		},
		theme_switched: {
			label: __( 'Theme changed', 'blubiq' ),
			tone: 'off' as Tone,
		},
		core_updated: {
			label: __( 'WordPress updated', 'blubiq' ),
			tone: 'off' as Tone,
		},
		user_created: {
			label: __( 'User created', 'blubiq' ),
			tone: 'off' as Tone,
		},
		user_deleted: {
			label: __( 'Deleted user', 'blubiq' ),
			tone: 'warn' as Tone,
		},
		user_role_changed: {
			label: __( 'Role changed', 'blubiq' ),
			tone: 'warn' as Tone,
		},
		option_changed: {
			label: __( 'Option changed', 'blubiq' ),
			tone: 'warn' as Tone,
		},
		quarantine_added: {
			label: __( 'Quarantined', 'blubiq' ),
			tone: 'warn' as Tone,
		},
		quarantine_restored: {
			label: __( 'Restored from quarantine', 'blubiq' ),
			tone: 'warn' as Tone,
		},
		quarantine_deleted: {
			label: __( 'Deleted from quarantine', 'blubiq' ),
			tone: 'off' as Tone,
		},
		session_ended: {
			label: __( 'Sessions closed', 'blubiq' ),
			tone: 'warn' as Tone,
		},
		recovery_code: {
			label: __( 'Recovery email code', 'blubiq' ),
			tone: 'off' as Tone,
		},
		recovery_set: {
			label: __( 'Recovery email set', 'blubiq' ),
			tone: 'ok' as Tone,
		},
		recovery_changed: {
			label: __( 'Recovery email changed', 'blubiq' ),
			tone: 'warn' as Tone,
		},
		recovery_removed: {
			label: __( 'Recovery email removed', 'blubiq' ),
			tone: 'warn' as Tone,
		},
		recovery_failed: {
			label: __( 'Wrong recovery code', 'blubiq' ),
			tone: 'error' as Tone,
		},
		recovery_sent: {
			label: __( 'Recovery email used', 'blubiq' ),
			tone: 'off' as Tone,
		},
		cleanup_started: {
			label: __( 'Cleanup started', 'blubiq' ),
			tone: 'warn' as Tone,
		},
		cleanup_action: {
			label: __( 'Cleanup: file', 'blubiq' ),
			tone: 'warn' as Tone,
		},
		cleanup_update: {
			label: __( 'Cleanup: update', 'blubiq' ),
			tone: 'warn' as Tone,
		},
		cleanup_salts: {
			label: __( 'Secret keys regenerated', 'blubiq' ),
			tone: 'warn' as Tone,
		},
		cleanup_passwords: {
			label: __( 'Administrator passwords changed', 'blubiq' ),
			tone: 'warn' as Tone,
		},
		cleanup_finished: {
			label: __( 'Cleanup finished', 'blubiq' ),
			tone: 'ok' as Tone,
		},
		cleanup_failed: {
			label: __( 'Cleanup failed', 'blubiq' ),
			tone: 'error' as Tone,
		},
	} )[ event ] ?? { label: event, tone: 'off' as Tone };

 
export const ACTIVITY_EVENTS: LogEvent[] = [
	'plugin_installed',
	'plugin_activated',
	'plugin_deactivated',
	'plugin_deleted',
	'plugin_updated',
	'theme_switched',
	'core_updated',
	'user_created',
	'user_deleted',
	'user_role_changed',
	'option_changed',
];

 
export const eventFilters = (): { value: string; label: string }[] => [
	{ value: '', label: __( 'All events', 'blubiq' ) },
	{
		value: 'problems',
		label: __( 'Only to check', 'blubiq' ),
	},
	{
		value: 'activity',
		label: __( 'Site activity (plugins, themes, users)', 'blubiq' ),
	},
	...(
		[
			'login_ok',
			'login_failed',
			'lockout',
			'blocked_request',
			'suspicious_login',
			'unlock',
			'list_changed',
			'settings_changed',
			'alert_sent',
			'firewall_blocked',
			'twofactor_on',
			'twofactor_off',
			'twofactor_failed',
			'twofactor_recovery',
			'password_breached',
			'quarantine_added',
			'quarantine_restored',
			'quarantine_deleted',
			'session_ended',
			'recovery_code',
			'recovery_set',
			'recovery_changed',
			'recovery_removed',
			'recovery_failed',
			'recovery_sent',
			'cleanup_started',
			'cleanup_action',
			'cleanup_update',
			'cleanup_salts',
			'cleanup_passwords',
			'cleanup_finished',
			'cleanup_failed',
			...ACTIVITY_EVENTS,
		] as LogEvent[]
	 ).map( ( event ) => ( {
		value: event,
		label: eventInfo( event ).label,
	} ) ),
];

 
export const viaLabel = ( via: string ): string =>
	( {
		login: __( 'Login page', 'blubiq' ),
		xmlrpc: 'XML-RPC',
		rest: __( 'REST API', 'blubiq' ),
		shop: __( 'Shop login', 'blubiq' ),
		lostpw: __( 'Lost password', 'blubiq' ),
		site: __( 'Site', 'blubiq' ),
		admin: __( 'Dashboard', 'blubiq' ),
		cli: 'WP-CLI',
		cron: __( 'Scheduled task', 'blubiq' ),
		account: __( 'blubiq private area', 'blubiq' ),
	} )[ via ] ?? via;

 
export const sourceLabel = ( source: IpSource ): string =>
	( {
		remote: __( 'Direct connection (REMOTE_ADDR)', 'blubiq' ),
		cf: __( 'Cloudflare (CF-Connecting-IP)', 'blubiq' ),
		xff: __( 'Proxy or load balancer (X-Forwarded-For)', 'blubiq' ),
		xreal: __( 'Nginx in front of the site (X-Real-IP)', 'blubiq' ),
		'true-client': __(
			'Akamai or Cloudflare Enterprise (True-Client-IP)',
			'blubiq'
		),
	} )[ source ];






export function parseDetail(
	detail: string
): Record< string, unknown > | null {
	if ( ! detail.startsWith( '{' ) ) {
		return null;
	}
	try {
		const value: unknown = JSON.parse( detail );
		return value && typeof value === 'object'
			? ( value as Record< string, unknown > )
			: null;
	} catch {
		return null;
	}
}






export function duration( minutes: number ): string {
	if ( minutes > 0 && minutes % 1440 === 0 ) {
		const days = minutes / 1440;
		/* translators: %d: Number of days. */
		return sprintf( _n( '%d day', '%d days', days, 'blubiq' ), days );
	}
	if ( minutes >= 60 && minutes % 60 === 0 ) {
		const hours = minutes / 60;
		/* translators: %d: Hours. */
		return sprintf( _n( '%d hour', '%d hours', hours, 'blubiq' ), hours );
	}
	return sprintf(
		/* translators: %d: Minutes. */
		_n( '%d minute', '%d minutes', minutes, 'blubiq' ),
		minutes
	);
}







export function timeLeft( until: number, now = Date.now() ): string {
	const minutes = Math.ceil( ( until * 1000 - now ) / 60000 );
	if ( minutes <= 0 ) {
		return _x( 'expired', 'masculine, generic', 'blubiq' );
	}
	if ( minutes < 60 ) {
		return sprintf(
			/* translators: %d: Minutes. */
			_n( '%d minute', '%d minutes', minutes, 'blubiq' ),
			minutes
		);
	}
	const hours = Math.round( minutes / 60 );
	if ( hours < 48 ) {
		/* translators: %d: Hours. */
		return sprintf( _n( '%d hour', '%d hours', hours, 'blubiq' ), hours );
	}
	const days = Math.round( hours / 24 );
	/* translators: %d: Number of days. */
	return sprintf( _n( '%d day', '%d days', days, 'blubiq' ), days );
}

 
const locale = (): string => uiLocale();







export function dateTime( time: number, timezone: string ): string {
	if ( ! time ) {
		return '—';
	}
	const options: Intl.DateTimeFormatOptions = {
		day: 'numeric',
		month: 'short',
		hour: '2-digit',
		minute: '2-digit',
	};
	try {
		return new Intl.DateTimeFormat( locale(), {
			...options,
			timeZone: timezone || undefined,
		} ).format( new Date( time * 1000 ) );
	} catch {
		return new Intl.DateTimeFormat( locale(), options ).format(
			new Date( time * 1000 )
		);
	}
}







export function dayLabel( day: string, long = false ): string {
	const date = new Date( `${ day }T12:00:00Z` );
	return new Intl.DateTimeFormat( locale(), {
		day: 'numeric',
		month: long ? 'long' : 'short',
		weekday: long ? 'long' : undefined,
		timeZone: 'UTC',
	} ).format( date );
}






export const number = ( value: number ): string =>
	new Intl.NumberFormat( locale() ).format( value );






export function ruleLabel( rule: string ): string {
	if ( rule.startsWith( 'sqli' ) ) {
		return __( 'SQL injection', 'blubiq' );
	}
	if ( rule.startsWith( 'xss' ) ) {
		return __( 'XSS (scripts in requests)', 'blubiq' );
	}
	if ( [ 'traversal', 'lfi_files', 'wrappers' ].includes( rule ) ) {
		return __( 'Paths or file inclusion', 'blubiq' );
	}
	return (
		{
			null_byte: __( 'Null byte', 'blubiq' ),
			scanner_agent: __( 'Attack tool', 'blubiq' ),
			scanner_404: __(
				'Scanner (too many pages that don’t exist)',
				'blubiq'
			),
		}[ rule ] ?? rule
	);
}








export const planNeeded = ( tier: 'pro' | 'ultra' ): string =>
	window.blubiqSecurityAdmin?.needs?.[ tier ] ??
	( tier === 'ultra' ? 'SecurityULTRA' : 'SecurityPro' );






export const twoFactorMethod = ( method: unknown ): string =>
	( {
		totp: __( 'Authenticator app', 'blubiq' ),
		email: __( 'Email code', 'blubiq' ),
		passkey: __( 'Passkey', 'blubiq' ),
	} )[ String( method ) ] ?? '';






export function describe( row: LogRow ): string {
	
	if ( row.via === 'account' ) {
		if ( row.event === 'login_ok' ) {
			return __( 'Signed in from the blubiq private area', 'blubiq' );
		}
		if ( row.event === 'login_failed' ) {
			return sprintf(
				/* translators: %s: Short reason (code). */
				__( 'Invalid private area link (%s)', 'blubiq' ),
				String( parseDetail( row.detail )?.reason ?? '' )
			);
		}
	}
	if ( row.event === 'login_failed' ) {
		return row.detail === 'unknown_user'
			? __( 'Username that doesn’t exist', 'blubiq' )
			: __( 'Wrong password', 'blubiq' );
	}
	const detail = parseDetail( row.detail );
	switch ( row.event ) {
		case 'lockout': {
			const minutes = Number( detail?.minutes ?? 0 );
			const target = String( detail?.target ?? '' );
			const what =
				detail?.kind === 'user'
					? sprintf(
							/* translators: %s: User name. */
							__( 'Account %s', 'blubiq' ),
							target
						)
					: sprintf(
							/* translators: %s: IP. */
							__( 'IP %s', 'blubiq' ),
							target
						);
			return (
				sprintf(
					/* translators: 1: IP or account, 2: Duration. */
					__( '%1$s for %2$s', 'blubiq' ),
					what,
					duration( minutes )
				) +
				( detail?.reason === 'unknown_user'
					? ` · ${ __( 'name that doesn’t exist', 'blubiq' ) }`
					: '' ) +
				( detail?.reason === 'firewall'
					? ` · ${ __( 'firewall', 'blubiq' ) }`
					: '' ) +
				( detail?.reason === 'scanner'
					? ` · ${ __( 'scanner', 'blubiq' ) }`
					: '' )
			);
		}
		case 'firewall_blocked':
			return (
				ruleLabel( String( detail?.rule ?? '' ) ) +
				( detail?.mode === 'log'
					? ` · ${ __( 'logged only', 'blubiq' ) }`
					: '' ) +
				( detail?.path ? ` · ${ String( detail.path ) }` : '' )
			);
		case 'twofactor_on':
			return [
				twoFactorMethod( detail?.method ),
				detail?.by && detail.by !== row.username
					? sprintf(
							/* translators: %s: Who turned it on. */
							__( 'Turned on by %s', 'blubiq' ),
							String( detail.by )
						)
					: __( 'Turned on by the user', 'blubiq' ),
			]
				.filter( Boolean )
				.join( ' · ' );
		case 'twofactor_off':
			return [
				twoFactorMethod( detail?.method ),
				detail?.by && detail.by !== row.username
					? sprintf(
							/* translators: %s: Who turned it off. */
							__( 'Turned off by %s', 'blubiq' ),
							String( detail.by )
						)
					: __( 'Turned off by the user', 'blubiq' ),
			]
				.filter( Boolean )
				.join( ' · ' );
		case 'twofactor_failed':
			return [
				detail?.method === 'passkey'
					? __( 'Passkey rejected at the second step', 'blubiq' )
					: __( 'Wrong code at the second step', 'blubiq' ),
				detail?.reason === 'blubiq_passkey_counter'
					? __( 'possible passkey copy', 'blubiq' )
					: twoFactorMethod( detail?.method ),
			]
				.filter( Boolean )
				.join( ' · ' );
		case 'twofactor_recovery':
			return sprintf(
				/* translators: %d: Recovery codes left. */
				__( 'Recovery codes left: %d', 'blubiq' ),
				Number( detail?.left ?? 0 )
			);
		case 'password_breached':
			return detail?.action === 'rejected'
				? __( 'Leaked password rejected', 'blubiq' )
				: __( 'Login with a leaked password', 'blubiq' );
		case 'plugin_installed':
		case 'plugin_activated':
		case 'plugin_deactivated':
		case 'plugin_deleted':
		case 'plugin_updated':
			return [
				String( detail?.name ?? '' ),
				detail?.from
					? `${ String( detail.from ) } → ${ String( detail?.version ?? '' ) }`
					: String( detail?.version ?? '' ),
			]
				.filter( Boolean )
				.join( ' · ' );
		case 'theme_switched':
		case 'core_updated':
			return `${ String( detail?.from ?? '' ) } → ${ String( detail?.to ?? '' ) }`;
		case 'user_created':
		case 'user_deleted':
			return [
				String( detail?.role ?? '' ),
				detail?.by
					? sprintf(
							/* translators: %s: Who did it. */
							__( 'from %s', 'blubiq' ),
							String( detail.by )
						)
					: '',
			]
				.filter( Boolean )
				.join( ' · ' );
		case 'user_role_changed':
			return `${ String( detail?.from ?? '' ) } → ${ String( detail?.to ?? '' ) }${
				detail?.by ? ` · ${ String( detail.by ) }` : ''
			}`;
		case 'option_changed':
			return `${ String( detail?.option ?? '' ) }: ${ String(
				detail?.from ?? ''
			) } → ${ String( detail?.to ?? '' ) }`;
		case 'quarantine_added':
		case 'quarantine_restored':
		case 'quarantine_deleted':
			return [
				String( detail?.path ?? '' ),
				{
					manual: __( 'manual', 'blubiq' ),
					scan: __( 'from the scan', 'blubiq' ),
					cleanup: __( 'from the guided cleanup', 'blubiq' ),
				}[ String( detail?.source ?? '' ) ] ?? '',
			]
				.filter( Boolean )
				.join( ' · ' );
		case 'session_ended':
			return [
				String( detail?.scope ) === 'all'
					? __( 'All sessions', 'blubiq' )
					: __( 'One session', 'blubiq' ),
				detail?.by ? String( detail.by ) : '',
			]
				.filter( Boolean )
				.join( ' · ' );
		case 'recovery_code':
			return [
				{
					set: _x(
						'Set the recovery email',
						'infinitive, format',
						'blubiq'
					),
					change: __( 'Change the recovery email', 'blubiq' ),
					remove: __( 'Remove the recovery email', 'blubiq' ),
				}[ String( detail?.action ?? '' ) ] ?? '',
				detail?.step === 'new'
					? __( 'code to the new address', 'blubiq' )
					: __( 'code to the current address', 'blubiq' ),
				detail?.ok === false ? __( 'email not sent', 'blubiq' ) : '',
			]
				.filter( Boolean )
				.join( ' · ' );
		case 'recovery_failed':
			return detail?.locked
				? __( 'Too many attempts: a new code is needed', 'blubiq' )
				: __( 'Wrong code', 'blubiq' );
		case 'recovery_sent':
			return detail?.ok === false
				? __( 'Email not sent', 'blubiq' )
				: __( 'Email sent', 'blubiq' );
		case 'cleanup_started':
			return [
				'auto' === detail?.trigger
					? _x( 'Automatic', 'feminine', 'blubiq' )
					: __( 'From the page', 'blubiq' ),
				sprintf(
					/* translators: %d: Number of actions. */
					__( '%d actions', 'blubiq' ),
					Number( detail?.actions ?? 0 )
				),
				detail?.backup ? __( 'with full backup', 'blubiq' ) : '',
			]
				.filter( Boolean )
				.join( ' · ' );
		case 'cleanup_action':
			return [
				{
					quarantine: __( 'Quarantined', 'blubiq' ),
					replace: __( 'Original restored', 'blubiq' ),
					restore: __( 'Original downloaded', 'blubiq' ),
				}[ String( detail?.type ?? '' ) ] ?? '',
				String( detail?.path ?? '' ),
				{
					done: __( 'done', 'blubiq' ),
					skipped: __( 'already fine', 'blubiq' ),
					review: __( 'to review by hand', 'blubiq' ),
					failed: __( 'failed', 'blubiq' ),
				}[ String( detail?.status ?? '' ) ] ?? '',
			]
				.filter( Boolean )
				.join( ' · ' );
		case 'cleanup_update':
			return [
				String( detail?.name ?? '' ),
				detail?.from || detail?.to
					? `${ String( detail?.from ?? '' ) } → ${ String(
							detail?.to ?? ''
						) }`
					: '',
				detail?.ok ? '' : __( 'failed', 'blubiq' ),
			]
				.filter( Boolean )
				.join( ' · ' );
		case 'cleanup_salts':
			return detail?.ok
				? __(
						'The 8 keys are new and the sessions are closed',
						'blubiq'
					)
				: __( 'Not regenerated: wp-config.php is as it was', 'blubiq' );
		case 'cleanup_passwords':
			return sprintf(
				/* translators: 1: Administrators with the new password, 2: Without. */
				__( '%1$d administrators, %2$d failed', 'blubiq' ),
				Number( detail?.users ?? 0 ),
				Number( detail?.failed ?? 0 )
			);
		case 'cleanup_finished':
			return sprintf(
				/* translators: 1: Actions done, 2: Failed or to review. */
				__( '%1$d done, %2$d to check', 'blubiq' ),
				Number( detail?.done ?? 0 ),
				Number( detail?.failed ?? 0 )
			);
		case 'cleanup_failed':
			return __( 'The backup failed: no files touched', 'blubiq' );
		case 'unlock':
			return sprintf(
				/* translators: %s: Unblocked IP or account. */
				__( 'Unblocked: %s', 'blubiq' ),
				String( detail?.target ?? '' )
			);
		case 'blocked_request':
			return (
				{
					manual: __( 'IP in the blocked list', 'blubiq' ),
					lockout: __( 'IP blocked for attempts', 'blubiq' ),
					account: __( 'Account blocked', 'blubiq' ),
					country: __( 'Country blocked', 'blubiq' ),
				}[ row.detail ] ?? row.detail
			);
		case 'suspicious_login':
			return __( 'Login from a new device or network', 'blubiq' );
		case 'list_changed': {
			const list =
				detail?.list === 'allow'
					? __( 'Allowed IPs', 'blubiq' )
					: __( 'Blocked IPs', 'blubiq' );
			return sprintf(
				/* translators: 1: Added or removed, 2: IP, 3: List. */
				__( '%1$s %2$s · %3$s', 'blubiq' ),
				detail?.action === 'remove'
					? _x( 'Removed', 'masculine singular, format', 'blubiq' )
					: _x( 'Added', 'masculine singular, format', 'blubiq' ),
				String( detail?.value ?? '' ),
				list
			);
		}
		case 'settings_changed':
			return __( 'Settings saved', 'blubiq' );
		case 'alert_sent': {
			const type =
				{
					new_device: __( 'new device', 'blubiq' ),
					lockout: __( 'block', 'blubiq' ),
					brute_force: __( 'many attempts', 'blubiq' ),
					test: __( 'test', 'blubiq' ),
				}[ String( detail?.type ?? '' ) ] ?? '';
			return detail?.ok === false
				? sprintf(
						/* translators: %s: Notice type. */
						__( 'Alert “%s” not sent', 'blubiq' ),
						type
					)
				: sprintf(
						/* translators: %s: Notice type. */
						__( 'Alert “%s”', 'blubiq' ),
						type
					);
		}
		default:
			return '';
	}
}

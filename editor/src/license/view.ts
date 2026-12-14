



import { __, _n, sprintf, _x } from '../i18n';
import type { AccountState, LicenseState, MoreLicense, Plan } from './api';

export type BadgeTone = 'ok' | 'warning' | 'error' | 'muted';

export interface LicenseNotice {
	tone: 'info' | 'warn' | 'error';
	text: string;
}






export function planName( plan: Plan ): string {
	
	const names: Partial< Record< Plan, string > > = {
		pro: 'bqPro',
		plus: 'bqPlus',
		suite: 'bqSuite',
		agency: 'bqAgency',
		agency_ultra: 'bqAgency ULTRA',
		enterprise: 'bqEnterprise',
		send_pro: 'SendPro',
		send_ultra: 'SendULTRA',
		security_pro: 'SecurityPro',
		security_ultra: 'SecurityULTRA',
		backup_pro: 'BackupPro',
		backup_ultra: 'BackupULTRA',
		video_tools: __( 'Video Pro with your own tools', 'blubiq' ),
		video_pro: 'Video Pro',
		video_agency: 'Video Agency',
		video_ultra: 'Video ULTRA',
	};
	return names[ plan ] ?? _x( 'Free', 'feminine, license', 'blubiq' );
}







export const isActive = ( state: LicenseState ): boolean =>
	state.key.set && ( state.status === 'active' || state.status === 'trial' );






export function badge(
	state: Pick< LicenseState, 'lapsed' | 'status' > & {
		key: Pick< LicenseState[ 'key' ], 'set' >;
	}
): {
	label: string;
	tone: BadgeTone;
} {
	if ( ! state.key.set ) {
		return { label: __( 'No license', 'blubiq' ), tone: 'muted' };
	}
	if ( state.lapsed ) {
		return { label: __( 'To check', 'blubiq' ), tone: 'warning' };
	}
	switch ( state.status ) {
		case 'active':
			return { label: __( 'On', 'blubiq' ), tone: 'ok' };
		case 'trial':
			return { label: __( 'On trial', 'blubiq' ), tone: 'ok' };
		case 'expired':
			return { label: __( 'Expired', 'blubiq' ), tone: 'warning' };
		case 'disabled':
			return { label: __( 'Deactivated', 'blubiq' ), tone: 'error' };
		case 'invalid':
			return {
				label: _x( 'Not valid', 'feminine, view result', 'blubiq' ),
				tone: 'error',
			};
		default:
			return {
				label: __( 'Not active on this site', 'blubiq' ),
				tone: 'muted',
			};
	}
}






export function expiryText(
	state: Pick< LicenseState, 'expires' | 'daysLeft' | 'expiresText' >
): string {
	if ( ! state.expires ) {
		return __( 'No expiration', 'blubiq' );
	}
	const days = state.daysLeft ?? 0;
	if ( days < 0 ) {
		/* translators: %s: Date. */
		return sprintf( __( 'Expired on %s', 'blubiq' ), state.expiresText );
	}
	if ( days === 0 ) {
		return sprintf(
			/* translators: %s: Date. */
			__( '%s, which is today', 'blubiq' ),
			state.expiresText
		);
	}
	return sprintf(
		/* translators: 1: Date, 2: Days left. */
		_n( '%1$s, in %2$d day', '%1$s, in %2$d days', days, 'blubiq' ),
		state.expiresText,
		days
	);
}








export function activationsText( {
	used,
	max,
}: {
	used: number;
	max: number;
} ): string {
	if ( max > 0 ) {
		/* translators: 1: Activated sites, 2: Allowed sites. */
		return sprintf( __( '%1$d of %2$d sites', 'blubiq' ), used, max );
	}
	return sprintf(
		/* translators: %d: Activated sites. */
		_n( '%d site, no limit', '%d sites, no limit', used, 'blubiq' ),
		used
	);
}






export function errorText( code: string ): string {
	switch ( code ) {
		case 'blubiq_license_unreachable':
			return __(
				'The license service didn’t respond at the last check.',
				'blubiq'
			);
		case 'blubiq_license_busy':
			return __(
				'The license service was busy at the last check.',
				'blubiq'
			);
		case 'blubiq_license_signature':
			return __(
				'The license service’s last response didn’t have a valid signature.',
				'blubiq'
			);
		default:
			return __(
				'The license service responded with an error at the last check.',
				'blubiq'
			);
	}
}






function inactiveText( reason: string ): string {
	if ( reason === 'moved' ) {
		return __(
			'The site changed address, or it is a copy of another site: the license must be activated again here. The previous site’s one stays as it was.',
			'blubiq'
		);
	}
	if ( reason === 'limit' ) {
		return __(
			'The license is already active on the maximum number of sites: remove it from another site or from your account, then activate it here.',
			'blubiq'
		);
	}
	return __(
		'The license is no longer active on this site (maybe you removed it from your account): you can activate it again.',
		'blubiq'
	);
}






export function notices( state: LicenseState ): LicenseNotice[] {
	if ( ! state.key.set ) {
		if ( state.service.live ) {
			return [];
		}
		return [
			{
				tone: 'info',
				text: state.service.known
					? __(
							'The license service is not responding right now: try again later. Meanwhile blubiq runs on the free version.',
							'blubiq'
						)
					: __(
							'The zen0lab license service is coming: for now blubiq works in the free version.',
							'blubiq'
						),
			},
		];
	}
	const out: LicenseNotice[] = [];
	if ( state.lapsed ) {
		out.push( {
			tone: 'warn',
			text: sprintf(
				/* translators: %s: Date and time of the last successful check. */
				__(
					'The license service has not responded for more than 14 days (last successful check: %s): blubiq runs on the free version until a check succeeds.',
					'blubiq'
				),
				state.goodText
			),
		} );
	} else if ( state.error && isActive( state ) ) {
		out.push( {
			tone: 'warn',
			text: sprintf(
				/* translators: 1: What happened, 2: Date. */
				__(
					'%1$s The license stays valid until %2$s even without responses; if the service still doesn’t respond by then, blubiq switches to the free version until a check succeeds.',
					'blubiq'
				),
				errorText( state.error ),
				state.graceText
			),
		} );
	}
	switch ( state.status ) {
		case 'expired':
			out.push( {
				tone: 'warn',
				text: sprintf(
					/* translators: 1: Date, 2: Plan name. */
					__(
						'The license expired on %1$s: blubiq runs on the free version. Renew it to go back to the %2$s version, then press “Check now”.',
						'blubiq'
					),
					state.expiresText,
					planName( state.licensed )
				),
			} );
			break;
		case 'disabled':
			out.push( {
				tone: 'error',
				text:
					state.reason === 'refunded'
						? __(
								'The license was refunded and is no longer valid: blubiq runs on the free version.',
								'blubiq'
							)
						: __(
								'zen0lab deactivated this license: blubiq runs on the free version. To find out why, open your account or write to us.',
								'blubiq'
							),
			} );
			break;
		case 'invalid':
			out.push( {
				tone: 'error',
				text: __(
					'The license service doesn’t recognize this key. Check it in the purchase email or in your account, or remove the license and enter another one.',
					'blubiq'
				),
			} );
			break;
		case 'inactive':
			out.push( { tone: 'warn', text: inactiveText( state.reason ) } );
			break;
		case 'trial':
			out.push( {
				tone: 'info',
				text: sprintf(
					/* translators: 1: Plan name, 2: Date. */
					__(
						'You are trying the %1$s version until %2$s. To continue after that, buy a license.',
						'blubiq'
					),
					planName( state.licensed ),
					state.expiresText
				),
			} );
			break;
		default:
			if (
				! state.autoRenew &&
				state.daysLeft !== null &&
				state.daysLeft >= 0 &&
				state.daysLeft <= 14
			) {
				out.push( {
					tone: 'warn',
					text: sprintf(
						/* translators: %d: Days left. */
						_n(
							'The license expires in %d day and doesn’t renew by itself: renew it so you don’t go back to the free version.',
							'The license expires in %d days and doesn’t renew by itself: renew it so you don’t go back to the free version.',
							state.daysLeft,
							'blubiq'
						),
						state.daysLeft
					),
				} );
			}
	}
	return out;
}






export function accountBadge( account: AccountState ): {
	label: string;
	tone: BadgeTone;
} {
	if ( account.connected ) {
		return { label: __( 'Connected', 'blubiq' ), tone: 'ok' };
	}
	return account.available
		? { label: __( 'Not connected', 'blubiq' ), tone: 'muted' }
		: { label: __( 'Coming up', 'blubiq' ), tone: 'muted' };
}






export function serviceName( service: string ): string {
	const names: Record< string, string > = {
		email: __( 'Email sending server', 'blubiq' ),
		motore: __( 'Fast builder and migration', 'blubiq' ),
		libreria: __( 'Cloud library', 'blubiq' ),
	};
	return names[ service ] ?? service;
}






export function accountResult(
	result: string
): { text: string; tone: 'ok' | 'warning' | 'error' } | null {
	switch ( result ) {
		case 'connected':
			return {
				text: __( 'Site connected to your blubiq account.', 'blubiq' ),
				tone: 'ok',
			};
		case 'denied':
			return {
				text: __(
					'Connection canceled: the site is not connected.',
					'blubiq'
				),
				tone: 'warning',
			};
		case 'closed':
			return {
				text: __(
					'The connection with the blubiq account is not open yet: try again later.',
					'blubiq'
				),
				tone: 'warning',
			};
		case 'unverified':
			return {
				text: __(
					'blubiq couldn’t verify that the site is yours: it must reach it from the internet, without a password, firewall or anti-bot checks in front. Try again, or choose “Use a DNS record” on the blubiq page.',
					'blubiq'
				),
				tone: 'error',
			};
		case 'failed':
			return {
				text: __( 'The connection failed: try again.', 'blubiq' ),
				tone: 'error',
			};
		default:
			return null;
	}
}






export const moreBadge = (
	item: MoreLicense
): { label: string; tone: BadgeTone } =>
	badge( { key: { set: true }, lapsed: item.lapsed, status: item.status } );

 
const PARTNER_CODE = /^[a-z0-9]{8}$/;







export function partnerCode( input: string ): string {
	const text = input.trim();
	const ref = /[?&]ref=([^&#\s]+)/i.exec( text );
	return ( ref ? decodeURIComponent( ref[ 1 ] ) : text ).toLowerCase();
}






export const partnerCodeValid = ( code: string ): boolean =>
	code === '' || PARTNER_CODE.test( code );








export function money(
	cents: number,
	currency: string,
	locale: string
): string {
	try {
		return new Intl.NumberFormat( locale, {
			style: 'currency',
			currency,
		} ).format( cents / 100 );
	} catch {
		return `${ ( cents / 100 ).toFixed( 2 ) } ${ currency }`;
	}
}








import { __, sprintf } from '../../i18n';
import type { CloudState } from './types';

 
export interface CloudNoticeData {
	 
	state: string;
	tone: 'warning' | 'error';
	text: string;
	 
	action: '' | 'license' | 'upgrade';
}







export function untilDate( until: string, timeZone = 'UTC' ): string {
	const time = until ? Date.parse( until ) : NaN;
	if ( Number.isNaN( time ) ) {
		return '';
	}
	try {
		return new Intl.DateTimeFormat( undefined, {
			dateStyle: 'long',
			timeZone,
		} ).format( new Date( time ) );
	} catch {
		return new Intl.DateTimeFormat( undefined, {
			dateStyle: 'long',
		} ).format( new Date( time ) );
	}
}








export function cloudNotice(
	cloud: CloudState | null,
	timeZone = 'UTC'
): CloudNoticeData | null {
	if ( ! cloud || ! cloud.connected || ! cloud.on ) {
		return null;
	}
	if ( cloud.state === 'past_due' ) {
		return {
			state: cloud.state,
			tone: 'warning',
			text: __(
				'The bqBackup Cloud payment failed: everything works for now, but update your payment method in your account area.',
				'blubiq'
			),
			action: 'license',
		};
	}
	if ( cloud.state === 'grace' ) {
		const until = untilDate( cloud.until, timeZone );
		return {
			state: cloud.state,
			tone: 'error',
			text: until
				? sprintf(
						/* translators: %s: Date. */
						__(
							'The bqBackup Cloud license has expired: the Cloud isn’t accepting new backups. Renew it by %s, after which the site moves to the free space. The existing backups can be downloaded and deleted.',
							'blubiq'
						),
						until
					)
				: __(
						'The bqBackup Cloud license has expired: the Cloud isn’t accepting new backups until you renew it. The existing backups can be downloaded and deleted.',
						'blubiq'
					),
			action: 'license',
		};
	}
	if ( cloud.state === 'sola_lettura' ) {
		return {
			state: cloud.state,
			tone: 'error',
			text: __(
				'bqBackup Cloud is over its space: it isn’t accepting new backups. Delete the backups you don’t need or add space; if it stays over, the oldest are deleted automatically.',
				'blubiq'
			),
			action: cloud.upgradeUrl ? 'upgrade' : 'license',
		};
	}
	return null;
}






export function usagePercent( cloud: CloudState ): number {
	if ( cloud.limitBytes <= 0 ) {
		return 0;
	}
	return Math.min(
		100,
		Math.max( 0, ( cloud.usedBytes / cloud.limitBytes ) * 100 )
	);
}






export function usageTone( percent: number ): 'ok' | 'warn' | 'error' {
	if ( percent >= 100 ) {
		return 'error';
	}
	return percent >= 90 ? 'warn' : 'ok';
}

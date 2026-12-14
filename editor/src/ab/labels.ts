


import { __, _n, sprintf } from '../i18n';
import type { AbStatus, AbTest } from './types';

export const STATUS_LABELS: Record< AbStatus, string > = {
	draft: __( 'Being prepared', 'blubiq' ),
	running: __( 'Running', 'blubiq' ),
	stopped: __( 'Stopped', 'blubiq' ),
	ended: __( 'Finished', 'blubiq' ),
	applied: __( 'Applied', 'blubiq' ),
};

 
export const DAY_CHOICES = [ 7, 14, 30, 60, 90 ];

 
export const SPLIT_CHOICES = [ 10, 20, 30, 40, 50, 60, 70, 80, 90 ];







export function daysSince( date: string, now = Date.now() ): number {
	if ( ! date ) {
		return 0;
	}
	const time = Date.parse( date.replace( ' ', 'T' ) + 'Z' );
	return Number.isNaN( time )
		? 0
		: Math.max( 0, Math.floor( ( now - time ) / 86400000 ) );
}








export function shortStatus( test: AbTest, now = Date.now() ): string {
	if ( test.status !== 'running' ) {
		return sprintf(
			/* translators: %s: Test status (preparing, finished…). */
			__( 'A/B test · %s', 'blubiq' ),
			STATUS_LABELS[ test.status ].toLowerCase()
		);
	}
	const days = daysSince( test.startedAt, now );
	if ( days === 0 ) {
		return __( 'A/B test · running since today', 'blubiq' );
	}
	return sprintf(
		/* translators: %d: Days since the test started. */
		_n(
			'A/B test · running for %d day',
			'A/B test · running for %d days',
			days,
			'blubiq'
		),
		days
	);
}

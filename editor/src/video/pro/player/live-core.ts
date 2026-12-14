



import { __, _n, sprintf } from '../../../i18n';

 
export type LiveState = 'scheduled' | 'live' | 'ended';

 
export interface LiveInfo {
	id: number;
	state: LiveState;
	 
	starts: number;
	 
	now: number;
	 
	poll: number;
	 
	record: boolean;
	 
	recorded: boolean;
	 
	backend: 'fly' | 'stream';
	 
	status: string;
}

const STATES: LiveState[] = [ 'scheduled', 'live', 'ended' ];

const int = ( value: unknown ): number => {
	const number = Number( value );
	return Number.isFinite( number ) && number > 0 ? Math.floor( number ) : 0;
};







export function liveInfo( raw: Record< string, unknown > ): LiveInfo | null {
	const state = String( raw.state ?? '' ) as LiveState;
	const id = int( raw.id );
	if ( ! id || ! STATES.includes( state ) ) {
		return null;
	}
	const status = String( raw.status ?? '' );
	return {
		id,
		state,
		starts: int( raw.starts ),
		now: int( raw.now ),
		poll: Math.min( 600, int( raw.poll ) ),
		record: raw.record === true || raw.record === '1',
		recorded: raw.recorded === true || raw.recorded === '1',
		backend: raw.backend === 'stream' ? 'stream' : 'fly',
		status: /^https?:\/\//i.test( status ) ? status : '',
	};
}

 
export interface Countdown {
	days: number;
	hours: number;
	minutes: number;
	seconds: number;
}






export function countdown( left: number ): Countdown {
	const total = Math.max( 0, Math.floor( left ) );
	return {
		days: Math.floor( total / 86400 ),
		hours: Math.floor( ( total % 86400 ) / 3600 ),
		minutes: Math.floor( ( total % 3600 ) / 60 ),
		seconds: total % 60,
	};
}

const pad = ( n: number ) => String( n ).padStart( 2, '0' );






export function countdownClock( parts: Countdown ): string {
	const clock = `${ pad( parts.hours ) }:${ pad( parts.minutes ) }:${ pad(
		parts.seconds
	) }`;
	if ( parts.days > 0 ) {
		/* translators: 1: Days, 2: Hours, minutes and seconds. */
		return sprintf( __( '%1$d d %2$s', 'blubiq' ), parts.days, clock );
	}
	return clock;
}






export function countdownText( parts: Countdown ): string {
	const words: string[] = [];
	if ( parts.days ) {
		words.push(
			sprintf(
				/* translators: %d: Number of days. */
				_n( '%d day', '%d days', parts.days, 'blubiq' ),
				parts.days
			)
		);
	}
	if ( parts.hours ) {
		words.push(
			sprintf(
				/* translators: %d: Hours. */
				_n( '%d hour', '%d hours', parts.hours, 'blubiq' ),
				parts.hours
			)
		);
	}
	if ( parts.minutes || ! words.length ) {
		words.push(
			sprintf(
				/* translators: %d: Minutes. */
				_n( '%d minute', '%d minutes', parts.minutes, 'blubiq' ),
				parts.minutes
			)
		);
	}
	return sprintf(
		/* translators: %s: Time left, e.g. 2 days, 3 hours, 5 minutes. */
		__( 'The live stream starts in %s.', 'blubiq' ),
		words.join( ', ' )
	);
}









export function atLiveEdge(
	current: number,
	end: number,
	slack = 30
): boolean {
	return end <= 0 || end - current <= slack;
}







export const liveEdge = ( end: number ): number => Math.max( 0, end - 8 );








export function pollDelay( poll: number, hidden: boolean ): number {
	if ( poll <= 0 ) {
		return 0;
	}
	return Math.max( hidden ? 60 : 10, poll ) * 1000;
}









export function clockSkew( serverNow: number, localNow: number ): number {
	if ( serverNow <= 0 ) {
		return 0;
	}
	const skew = serverNow * 1000 - localNow;
	return Math.abs( skew ) > 86400000 ? 0 : skew;
}

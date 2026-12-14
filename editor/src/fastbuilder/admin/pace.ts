





import { __, sprintf } from '../../i18n';
import type { Job, StartState } from './types';

 
export const WINDOW = 180;

 
const MIN_SPAN = 5;

export interface Pace {
	 
	elapsed: number;
	 
	perSecond: number | null;
	 
	remaining: number | null;
	 
	paused: boolean;
	 
	running: boolean;
}

type PaceJob = Pick<
	Job,
	| 'status'
	| 'progress'
	| 'updated'
	| 'started'
	| 'waited'
	| 'paused'
	| 'history'
>;







export function pace( job: PaceJob, clock: number ): Pace {
	const running = job.status === 'queued' || job.status === 'running';
	
	const paused =
		job.status === 'proposal' ||
		job.status === 'paused' ||
		job.status === 'review';
	const started = job.started || 0;
	const end = running || paused ? clock : job.updated;
	const pausedFor =
		paused && job.paused ? Math.max( 0, clock - job.paused ) : 0;
	const elapsed = started
		? Math.max(
				0,
				Math.round( end - started - ( job.waited || 0 ) - pausedFor )
			)
		: 0;
	const out: Pace = {
		elapsed,
		perSecond: null,
		remaining: null,
		paused,
		running,
	};
	const history = ( job.history || [] ).filter(
		( point ) => Array.isArray( point ) && point.length === 2
	);
	if ( ! running || history.length === 0 || job.progress >= 100 ) {
		return out;
	}
	
	const from = clock - WINDOW;
	let anchor = history[ 0 ];
	for ( const point of history ) {
		if ( point[ 0 ] <= from ) {
			anchor = point;
		}
	}
	const span = clock - anchor[ 0 ];
	const gained = job.progress - anchor[ 1 ];
	if ( span < MIN_SPAN || gained <= 0 ) {
		return out;
	}
	out.perSecond = gained / span;
	out.remaining = Math.round( ( 100 - job.progress ) / out.perSecond );
	return out;
}






export function duration( seconds: number ): string {
	const s = Math.max( 0, Math.round( seconds ) );
	if ( s < 60 ) {
		return sprintf(
			/* translators: %d: Seconds. */
			__( '%d s', 'blubiq' ),
			s
		);
	}
	if ( s < 3600 ) {
		const rest = s % 60;
		return rest
			? sprintf(
					/* translators: 1: Minutes, 2: Seconds. */
					__( '%1$d min %2$d s', 'blubiq' ),
					Math.floor( s / 60 ),
					rest
				)
			: sprintf(
					/* translators: %d: Minutes. */
					__( '%d min', 'blubiq' ),
					s / 60
				);
	}
	return sprintf(
		/* translators: 1: Hours, 2: Minutes. */
		__( '%1$d h %2$d min', 'blubiq' ),
		Math.floor( s / 3600 ),
		Math.floor( ( s % 3600 ) / 60 )
	);
}







export function speed( perSecond: number, locale?: string ): string {
	if ( perSecond < 0.01 ) {
		// eslint-disable-next-line @wordpress/i18n-translator-comments -- «% p» non è un segnaposto: è il «%» scritto nel testo.
		return __( 'less than 0.01% per second', 'blubiq' );
	}
	const value = new Intl.NumberFormat( locale, {
		maximumFractionDigits: perSecond < 1 ? 2 : 1,
	} ).format( perSecond );
	return sprintf(
		/* translators: %s: Percentage points per second, for example "0.35". */
		__( '%s%% per second', 'blubiq' ),
		value
	);
}

 
const UPLOAD_MIN_SPAN = 1.5;







export function uploadPace(
	state: StartState,
	now: number
): { percent: number; perSecond: number | null; remaining: number | null } {
	const percent =
		state.total > 0
			? Math.min(
					100,
					Math.floor( ( state.loaded / state.total ) * 100 )
				)
			: 0;
	const span = state.uploadAt > 0 ? ( now - state.uploadAt ) / 1000 : 0;
	if ( span < UPLOAD_MIN_SPAN || state.loaded <= 0 || state.total <= 0 ) {
		return { percent, perSecond: null, remaining: null };
	}
	const perSecond = state.loaded / span;
	return {
		percent,
		perSecond,
		remaining: Math.round( ( state.total - state.loaded ) / perSecond ),
	};
}

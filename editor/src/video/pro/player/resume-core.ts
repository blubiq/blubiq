












 
export interface SavedPoint {
	time: number;
	at: number;
}

 
export type PointStore = Record< string, SavedPoint >;

 
export const MIN_AFTER_START = 10;
 
export const END_MARGIN = 15;
 
export const SYNC_EVERY = 15000;
 
export const MAX_LOCAL = 50;

 
function lastValid( duration: number, end: number ): number {
	const stop = end > 0 && ( ! duration || end < duration ) ? end : duration;
	return stop - END_MARGIN;
}









export function resumePoint(
	time: number,
	duration: number,
	start = 0,
	end = 0
): number | null {
	if ( ! Number.isFinite( time ) || ! ( duration > 0 ) ) {
		return null;
	}
	const from = Math.max( 0, start ) + MIN_AFTER_START;
	return time >= from && time <= lastValid( duration, end ) ? time : null;
}










export function progressAction(
	time: number,
	duration: number,
	start = 0,
	end = 0
): 'save' | 'forget' | 'skip' {
	if ( ! Number.isFinite( time ) || ! ( duration > 0 ) ) {
		return 'skip';
	}
	if ( time > lastValid( duration, end ) ) {
		return 'forget';
	}
	return time >= Math.max( 0, start ) + MIN_AFTER_START ? 'save' : 'skip';
}

 
export function latest(
	a: SavedPoint | null | undefined,
	b: SavedPoint | null | undefined
): SavedPoint | null {
	if ( ! a ) {
		return b ?? null;
	}
	if ( ! b ) {
		return a;
	}
	return b.at > a.at ? b : a;
}

 
export function toPoint( value: unknown ): SavedPoint | null {
	if ( ! value || typeof value !== 'object' ) {
		return null;
	}
	const { time, at } = value as Record< string, unknown >;
	const t = Number( time );
	const when = Number( at );
	return Number.isFinite( t ) && t > 0 && Number.isFinite( when )
		? { time: t, at: Math.max( 0, when ) }
		: null;
}

 
export function readStore( raw: string | null ): PointStore {
	let parsed: unknown;
	try {
		parsed = JSON.parse( raw || '{}' );
	} catch {
		return {};
	}
	const out: PointStore = {};
	if ( parsed && typeof parsed === 'object' && ! Array.isArray( parsed ) ) {
		for ( const [ id, value ] of Object.entries( parsed ) ) {
			const point = toPoint( value );
			if ( point && /^\d+$/.test( id ) ) {
				out[ id ] = point;
			}
		}
	}
	return out;
}










export function withPoint(
	store: PointStore,
	id: number,
	point: SavedPoint | null,
	max = MAX_LOCAL
): PointStore {
	const next: PointStore = { ...store };
	delete next[ String( id ) ];
	if ( point ) {
		next[ String( id ) ] = point;
	}
	const entries = Object.entries( next );
	if ( entries.length <= max ) {
		return next;
	}
	return Object.fromEntries(
		entries.sort( ( x, y ) => y[ 1 ].at - x[ 1 ].at ).slice( 0, max )
	);
}









export function shouldSync(
	lastSync: number,
	now: number,
	force: boolean
): boolean {
	return force || now - lastSync >= SYNC_EVERY;
}

 
export function storageKey( site: number ): string {
	return `bqvideo-resume-${ site > 0 ? site : 1 }`;
}

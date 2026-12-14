
















export const PIECES = 100;

 
export const VIEW_AFTER = 5;

 
export const COMPLETE_AT = 90;

 
const MAX_PLAYS = 20;

export type Device = 'desktop' | 'tablet' | 'phone';

export interface Tracker {
	 
	watched: number;
	 
	counted: boolean;
	 
	sent: boolean;
	 
	reached: Uint8Array;
	 
	done: boolean;
	 
	pass: { piece: number; time: number; counted: boolean };
	 
	pending: {
		seconds: number;
		reach: number[];
		plays: Map< number, number >;
		quality: Map< string, number >;
		done: boolean;
		waits: number;
		waitMs: number;
		errors: number;
	};
	 
	progress: { seconds: number; fresh: boolean };
}

 
export interface Payload {
	v: number;
	p: number;
	d: Device | '';
	n?: 1;
	w?: number;
	r?: number[];
	k?: Record< string, number >;
	f?: 1;
	q?: Record< string, number >;
	b?: number;
	bt?: number;
	e?: number;
	 
	t?: string;
}

const emptyPending = (): Tracker[ 'pending' ] => ( {
	seconds: 0,
	reach: [],
	plays: new Map(),
	quality: new Map(),
	done: false,
	waits: 0,
	waitMs: 0,
	errors: 0,
} );

export function createTracker(): Tracker {
	return {
		watched: 0,
		counted: false,
		sent: false,
		reached: new Uint8Array( PIECES ),
		done: false,
		pass: { piece: -1, time: 0, counted: false },
		pending: emptyPending(),
		progress: { seconds: 0, fresh: false },
	};
}






export const viewAfter = ( duration: number ): number =>
	Math.min( VIEW_AFTER, Math.max( 1, duration / 2 ) );






export function seek( tracker: Tracker ): void {
	tracker.pass = { piece: -1, time: 0, counted: false };
}








function play( tracker: Tracker, piece: number ): void {
	const { pending } = tracker;
	pending.plays.set(
		piece,
		Math.min( MAX_PLAYS, ( pending.plays.get( piece ) ?? 0 ) + 1 )
	);
	if ( ! tracker.reached[ piece ] ) {
		tracker.reached[ piece ] = 1;
		pending.reach.push( piece );
		tracker.progress.fresh = true;
		if ( ! tracker.done && reachedCount( tracker ) >= COMPLETE_AT ) {
			tracker.done = true;
			pending.done = true;
		}
	}
}






export function reachedCount( tracker: Tracker ): number {
	let count = 0;
	tracker.reached.forEach( ( value ) => ( count += value ) );
	return count;
}











export function advance(
	tracker: Tracker,
	from: number,
	to: number,
	wall: number,
	duration: number,
	quality: string
): void {
	if ( duration <= 0 || wall < 0 ) {
		return;
	}
	tracker.watched += wall;
	tracker.pending.seconds += wall;
	tracker.progress.seconds += wall;
	if ( quality ) {
		tracker.pending.quality.set(
			quality,
			( tracker.pending.quality.get( quality ) ?? 0 ) + wall
		);
	}
	if ( ! tracker.counted && tracker.watched >= viewAfter( duration ) ) {
		tracker.counted = true;
	}
	
	if ( to < from || to - from > Math.max( 2, wall * 4 + 1 ) ) {
		seek( tracker );
		return;
	}
	const size = duration / PIECES;
	let at = from;
	while ( at < to ) {
		const piece = Math.min( PIECES - 1, Math.floor( at / size ) );
		const end = Math.min( to, ( piece + 1 ) * size );
		if ( tracker.pass.piece !== piece ) {
			tracker.pass = { piece, time: 0, counted: false };
		}
		tracker.pass.time += end - at;
		if ( ! tracker.pass.counted && tracker.pass.time >= size / 2 ) {
			tracker.pass.counted = true;
			play( tracker, piece );
		}
		if ( end <= at ) {
			break;
		}
		at = end;
	}
}








export function drain(
	tracker: Tracker,
	base: Pick< Payload, 'v' | 'p' | 'd' >
): Payload | null {
	const { pending } = tracker;
	const out: Payload = { ...base };
	let any = false;
	if ( pending.waits || pending.errors ) {
		out.b = pending.waits || undefined;
		out.bt = pending.waits ? Math.round( pending.waitMs ) : undefined;
		out.e = pending.errors || undefined;
		pending.waits = 0;
		pending.waitMs = 0;
		pending.errors = 0;
		any = true;
	}
	if ( tracker.counted ) {
		if ( ! tracker.sent ) {
			out.n = 1;
			tracker.sent = true;
			any = true;
		}
		const seconds = Math.floor( pending.seconds );
		if ( seconds > 0 ) {
			out.w = seconds;
			pending.seconds -= seconds;
			any = true;
		}
		if ( pending.reach.length ) {
			out.r = pending.reach;
			any = true;
		}
		if ( pending.plays.size ) {
			out.k = Object.fromEntries( pending.plays );
			any = true;
		}
		if ( pending.done ) {
			out.f = 1;
			any = true;
		}
		const quality: Record< string, number > = {};
		pending.quality.forEach( ( value, label ) => {
			if ( Math.round( value ) > 0 ) {
				quality[ label ] = Math.round( value );
			}
		} );
		if ( Object.keys( quality ).length ) {
			out.q = quality;
		}
		pending.reach = [];
		pending.plays = new Map();
		pending.quality = new Map();
		pending.done = false;
	}
	return any ? out : null;
}







export function drainProgress(
	tracker: Tracker
): { pieces: string; seconds: number } | null {
	const seconds = Math.floor( tracker.progress.seconds );
	if ( ! tracker.counted || ( seconds < 1 && ! tracker.progress.fresh ) ) {
		return null;
	}
	tracker.progress.seconds -= seconds;
	tracker.progress.fresh = false;
	return { pieces: piecesHex( tracker.reached ), seconds };
}







export function piecesHex( reached: Uint8Array ): string {
	let out = '';
	for ( let digit = 0; digit < PIECES / 4; digit++ ) {
		let value = 0;
		for ( let bit = 0; bit < 4; bit++ ) {
			if ( reached[ digit * 4 + bit ] ) {
				
				value += [ 8, 4, 2, 1 ][ bit ];
			}
		}
		out += value.toString( 16 );
	}
	return out;
}










export function qualityLabel(
	width: number,
	height: number,
	qualities: string[]
): string {
	const long = Math.max( width, height );
	if ( ! long ) {
		return '';
	}
	let best = '';
	let gap = Infinity;
	for ( const label of qualities ) {
		const rows = parseInt( label, 10 );
		if ( ! Number.isFinite( rows ) || ! /^\d{3,4}p$/.test( label ) ) {
			continue;
		}
		const distance = Math.abs( ( rows * 16 ) / 9 - long );
		if ( distance < gap ) {
			gap = distance;
			best = label;
		}
	}
	return best;
}








export function deviceKind(
	width: number,
	height: number,
	touch: boolean
): Device | '' {
	const short = Math.min( width, height );
	if ( ! short ) {
		return '';
	}
	if ( short < 600 ) {
		return 'phone';
	}
	return touch && short < 1100 ? 'tablet' : 'desktop';
}

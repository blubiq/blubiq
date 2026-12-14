



import type { Chapter } from './types';

 
export interface Segment {
	start: number;
	end: number;
	 
	title: string;
}






export function barSegments(
	chapters: Chapter[],
	duration: number
): Segment[] {
	const d = Number.isFinite( duration ) && duration > 0 ? duration : 0;
	const list = chapters
		.filter(
			( c ) => Number.isFinite( c.start ) && c.start >= 0 && c.start < d
		)
		.sort( ( a, b ) => a.start - b.start );
	if ( ! d || ! list.length ) {
		return [ { start: 0, end: d, title: '' } ];
	}
	if ( list[ 0 ].start > 0 ) {
		list.unshift( { start: 0, title: '' } );
	}
	const out: Segment[] = [];
	list.forEach( ( c, i ) => {
		const end = i + 1 < list.length ? list[ i + 1 ].start : d;
		if ( end > c.start ) {
			out.push( { start: c.start, end, title: String( c.title ?? '' ) } );
		}
	} );
	return out;
}

 
export function segmentAt( segments: Segment[], time: number ): number {
	let index = 0;
	for ( let i = 1; i < segments.length; i++ ) {
		if ( segments[ i ].start <= time ) {
			index = i;
		} else {
			break;
		}
	}
	return index;
}

 
export function segmentFill( segment: Segment, time: number ): number {
	const length = segment.end - segment.start;
	if ( ! ( length > 0 ) ) {
		return 0;
	}
	return Math.min( 1, Math.max( 0, ( time - segment.start ) / length ) );
}

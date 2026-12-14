





export type Axis = 'column' | 'row';

 
export const TRACK_STEP = 8;
export const TRACK_BIG_STEP = 40;








export function arrowDirection( key: string, axis: Axis ): -1 | 0 | 1 {
	if ( axis === 'column' ) {
		if ( key === 'ArrowLeft' ) {
			return -1;
		}
		return key === 'ArrowRight' ? 1 : 0;
	}
	if ( key === 'ArrowUp' ) {
		return -1;
	}
	return key === 'ArrowDown' ? 1 : 0;
}








export function trackKeyDelta(
	key: string,
	shift: boolean,
	axis: Axis
): number {
	return (
		arrowDirection( key, axis ) * ( shift ? TRACK_BIG_STEP : TRACK_STEP )
	);
}














export function keyEdge(
	lines: { start: number; end: number },
	edge: 'start' | 'end',
	direction: number,
	big: boolean,
	count: number
): { start: number; end: number } {
	if ( ! direction ) {
		return lines;
	}
	if ( edge === 'start' ) {
		let to = lines.start + direction;
		if ( big ) {
			to = direction < 0 ? 1 : lines.end - 1;
		}
		return {
			start: Math.min( Math.max( 1, to ), lines.end - 1 ),
			end: lines.end,
		};
	}
	let to = lines.end + direction;
	if ( big ) {
		to = direction < 0 ? lines.start + 1 : count;
	}
	return {
		start: lines.start,
		end: Math.max( Math.min( count, to ), lines.start + 1 ),
	};
}











export function keyMove(
	start: number,
	span: number,
	direction: number,
	big: boolean,
	tracks: number
): number {
	const last = Math.max( 1, tracks - span + 1 );
	let to = start + direction;
	if ( big && direction ) {
		to = direction < 0 ? 1 : last;
	}
	return Math.min( Math.max( 1, to ), last );
}






import type { DeviceGroup } from './types';

 
const PHONES = [ 'ultraSlim', 'slim', 'mobile', 'largeMobile' ];






export function deviceGroup( device: string ): DeviceGroup {
	if ( device === 'tablet' ) {
		return 't';
	}
	return PHONES.includes( device ) ? 'm' : 'd';
}

 
const PHONE_PICK = [ 'mobile', 'largeMobile', 'slim', 'ultraSlim' ];









export function deviceForGroup(
	group: DeviceGroup,
	current: string,
	visible: readonly string[]
): string {
	if ( deviceGroup( current ) === group ) {
		return current;
	}
	if ( group === 'd' ) {
		return 'desktop';
	}
	if ( group === 't' ) {
		return 'tablet';
	}
	return PHONE_PICK.find( ( d ) => visible.includes( d ) ) ?? 'mobile';
}

 
export interface Blob {
	x: number;
	y: number;
	r: number;
	weight: number;
	rage: number;
	dead: number;
}












export function blobs(
	cells: Array< [ number, number, number, number, number ] >,
	grid: number,
	width: number,
	height: number,
	max: number
): Blob[] {
	if ( ! grid || ! max || width <= 0 || height <= 0 ) {
		return [];
	}
	const cellW = width / grid;
	const cellH = height / grid;
	const r = Math.max( 18, Math.min( 60, Math.max( cellW, cellH ) * 1.6 ) );
	return cells.map( ( [ cx, cy, clicks, rage, dead ] ) => ( {
		x: ( cx + 0.5 ) * cellW,
		y: ( cy + 0.5 ) * cellH,
		r,
		weight: Math.min( 1, Math.sqrt( clicks / max ) ),
		rage,
		dead,
	} ) );
}








export function reachAt( reach: number[], ratio: number ): number {
	if ( reach.length < 2 ) {
		return 0;
	}
	const at = Math.max( 0, Math.min( 1, ratio ) ) * ( reach.length - 1 );
	const low = Math.floor( at );
	const high = Math.min( reach.length - 1, low + 1 );
	return reach[ low ] + ( reach[ high ] - reach[ low ] ) * ( at - low );
}

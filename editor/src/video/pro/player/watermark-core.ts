







 
export interface Spot {
	x: number;
	y: number;
}

 
export const MOVE_EVERY = 15000;
 
export const FADE = 400;

 
const Y_MAX = 72;
const Y_MIN = 6;
 
const MIN_JUMP = 30;







export function nextSpot( random: () => number, previous?: Spot ): Spot {
	let spot: Spot = { x: 0, y: Y_MIN };
	for ( let i = 0; i < 8; i++ ) {
		spot = {
			x: Math.round( random() * 100 ),
			y: Math.round( Y_MIN + random() * ( Y_MAX - Y_MIN ) ),
		};
		if (
			! previous ||
			Math.hypot( spot.x - previous.x, spot.y - previous.y ) >= MIN_JUMP
		) {
			return spot;
		}
	}
	
	return previous
		? {
				x: previous.x < 50 ? 100 : 0,
				y: previous.y < ( Y_MIN + Y_MAX ) / 2 ? Y_MAX : Y_MIN,
			}
		: spot;
}







export function spotStyle( spot: Spot ): {
	left: string;
	top: string;
	transform: string;
} {
	return {
		left: `${ spot.x }%`,
		top: `${ spot.y }%`,
		transform: `translate(-${ spot.x }%, -${ spot.y }%)`,
	};
}

 
export function scaleFor( size: string ): number {
	if ( size === 'small' ) {
		return 0.75;
	}
	return size === 'large' ? 1.4 : 1;
}

 
export function opacityFor( percent: number ): number {
	const value = Number.isFinite( percent ) ? percent : 20;
	return Math.min( 60, Math.max( 5, value ) ) / 100;
}

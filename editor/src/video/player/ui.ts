




import { formatTime } from './format';
import type { PlayerUi, TimeDisplay } from './types';

 
export const SPEEDS = [ 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3 ];

 
export const DEFAULT_UI: PlayerUi = {
	volume: true,
	time: 'both',
	chapter: true,
	skip: false,
	speed: true,
	quality: true,
	captions: true,
	pip: true,
	fullscreen: true,
	speeds: [ 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2 ],
	hideAfter: 3,
};

const TIMES: TimeDisplay[] = [ 'both', 'elapsed', 'remaining', 'none' ];






export function normalizeSpeeds( raw: unknown ): number[] {
	if ( ! Array.isArray( raw ) ) {
		return [ ...DEFAULT_UI.speeds ];
	}
	const picked = new Set(
		raw.map( Number ).filter( ( speed ) => SPEEDS.includes( speed ) )
	);
	picked.add( 1 );
	return SPEEDS.filter( ( speed ) => picked.has( speed ) );
}







export function normalizeUi( raw: unknown ): PlayerUi | undefined {
	if ( ! raw || typeof raw !== 'object' || Array.isArray( raw ) ) {
		return undefined;
	}
	const ui = raw as Record< string, unknown >;
	const flag = ( key: keyof PlayerUi ) =>
		typeof ui[ key ] === 'boolean'
			? ( ui[ key ] as boolean )
			: ( DEFAULT_UI[ key ] as boolean );
	const hide = Number( ui.hideAfter );
	return {
		volume: flag( 'volume' ),
		time: TIMES.includes( ui.time as TimeDisplay )
			? ( ui.time as TimeDisplay )
			: DEFAULT_UI.time,
		chapter: flag( 'chapter' ),
		skip: flag( 'skip' ),
		speed: flag( 'speed' ),
		quality: flag( 'quality' ),
		captions: flag( 'captions' ),
		pip: flag( 'pip' ),
		fullscreen: flag( 'fullscreen' ),
		speeds: normalizeSpeeds( ui.speeds ),
		
		hideAfter: Number.isFinite( hide )
			? Math.min( 30, Math.max( 0, Math.round( hide ) ) )
			: DEFAULT_UI.hideAfter,
	};
}








export function timeLabel(
	mode: TimeDisplay,
	time: number,
	duration: number
): string {
	switch ( mode ) {
		case 'elapsed':
			return formatTime( time );
		case 'remaining':
			
			return `−${ formatTime( Math.max( 0, duration - time ) ) }`;
		case 'none':
			return '';
	}
	return `${ formatTime( time ) } / ${ formatTime( duration ) }`;
}

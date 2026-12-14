





import { __, _n, sprintf, _x } from '../i18n';

export type ScheduleUnit = 'days' | 'weeks' | 'months';

export interface ScheduleRule {
	 
	every: number;
	unit: ScheduleUnit;
	 
	weekday: number;
	 
	monthday: number;
}

export const DEFAULT_SCHEDULE: ScheduleRule = {
	every: 1,
	unit: 'weeks',
	weekday: 1,
	monthday: 1,
};

const clamp = (
	value: unknown,
	min: number,
	max: number,
	fallback: number
) => {
	const n = Math.round( Number( value ) );
	return Number.isFinite( n )
		? Math.min( max, Math.max( min, n ) )
		: fallback;
};






export function sanitizeSchedule( raw: Partial< ScheduleRule > | undefined ) {
	const value = raw ?? {};
	return {
		every: clamp( value.every, 1, 90, DEFAULT_SCHEDULE.every ),
		unit: ( [ 'days', 'weeks', 'months' ] as ScheduleUnit[] ).includes(
			value.unit as ScheduleUnit
		)
			? ( value.unit as ScheduleUnit )
			: DEFAULT_SCHEDULE.unit,
		weekday: clamp( value.weekday, 1, 7, DEFAULT_SCHEDULE.weekday ),
		monthday: clamp( value.monthday, 1, 28, DEFAULT_SCHEDULE.monthday ),
	};
}

 
export const weekdays = (): string[] => [
	_x( 'Monday', 'lowercase, schedule', 'blubiq' ),
	_x( 'Tuesday', 'lowercase, schedule', 'blubiq' ),
	_x( 'Wednesday', 'lowercase, schedule', 'blubiq' ),
	_x( 'Thursday', 'lowercase, schedule', 'blubiq' ),
	_x( 'Friday', 'lowercase, schedule', 'blubiq' ),
	_x( 'Saturday', 'lowercase, schedule', 'blubiq' ),
	_x( 'Sunday', 'lowercase, schedule', 'blubiq' ),
];






export function describeSchedule( raw: Partial< ScheduleRule > ): string {
	const rule = sanitizeSchedule( raw );
	const n = rule.every;
	if ( rule.unit === 'days' ) {
		return n === 1
			? __( 'Every day', 'blubiq' )
			: /* translators: %d: Number of days. */
				sprintf( __( 'Every %d days', 'blubiq' ), n );
	}
	if ( rule.unit === 'months' ) {
		return n === 1
			? sprintf(
					/* translators: %d: Day of the month. */
					__( 'Every month, on day %d', 'blubiq' ),
					rule.monthday
				)
			: sprintf(
					/* translators: 1: Every how many months, 2: Day of the month. */
					__( 'Every %1$d months, on day %2$d', 'blubiq' ),
					n,
					rule.monthday
				);
	}
	const day = weekdays()[ rule.weekday - 1 ];
	return n === 1
		? sprintf(
				/* translators: %s: Day of the week. */
				__( 'Every week, on %s', 'blubiq' ),
				day
			)
		: sprintf(
				/* translators: 1: Every how many weeks, 2: Day of the week. */
				__( 'Every %1$d weeks, on %2$s', 'blubiq' ),
				n,
				day
			);
}







export function unitLabel( unit: ScheduleUnit, n: number ): string {
	switch ( unit ) {
		case 'days':
			return _n( 'day', 'days', n, 'blubiq' );
		case 'months':
			return _n( 'month', 'months', n, 'blubiq' );
		default:
			return _n( 'week', 'weeks', n, 'blubiq' );
	}
}

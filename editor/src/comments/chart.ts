




import type { CommentSettings, Day } from './types';

export type Series = 'ham' | 'hold' | 'blocked';

 
export const SERIES: Series[] = [ 'ham', 'hold', 'blocked' ];

export interface Segment {
	series: Series;
	value: number;
	y: number;
	height: number;
	 
	top: boolean;
}

export interface Column {
	date: string;
	x: number;
	width: number;
	total: number;
	segments: Segment[];
}

 
export function values( day: Day ): Record< Series, number > {
	return {
		ham: day.ham,
		hold: day.hold,
		blocked: day.spam + day.discard,
	};
}

 
export function niceMax( value: number ): number {
	if ( value <= 1 ) {
		return 1;
	}
	const power = 10 ** Math.floor( Math.log10( value ) );
	for ( const step of [ 1, 2, 5, 10 ] ) {
		if ( value <= step * power ) {
			return step * power;
		}
	}
	return 10 * power;
}








export function countScale(
	max: number,
	steps = 4
): { max: number; ticks: number[] } {
	const raw = Math.max( 1, max / steps );
	const power = 10 ** Math.floor( Math.log10( raw ) );
	const step =
		[ 1, 2, 5, 10 ]
			.map( ( f ) => f * power )
			.find( ( size ) => size >= raw ) ?? 10 * power;
	const top = Math.max( step, Math.ceil( Math.max( max, 1 ) / step ) * step );
	const ticks: number[] = [];
	for ( let tick = 0; tick <= top; tick += step ) {
		ticks.push( tick );
	}
	return { max: top, ticks };
}

 
export const dayTotal = ( day: Day ): number => {
	const v = values( day );
	return v.ham + v.hold + v.blocked;
};






export function columns(
	days: Day[],
	width: number,
	height: number,
	gap = 2,
	top?: number
): { columns: Column[]; max: number } {
	const max = top ?? niceMax( Math.max( 0, ...days.map( dayTotal ) ) );
	const slot = days.length ? width / days.length : width;
	const barWidth = Math.max( 2, Math.min( 24, slot * 0.64 ) );
	const out = days.map( ( day, index ) => {
		const v = values( day );
		const present = SERIES.filter( ( series ) => v[ series ] > 0 );
		let y = height;
		const segments = present.map( ( series, position ) => {
			const raw = ( v[ series ] / max ) * height;
			
			const size = Math.max( 1, raw - ( position > 0 ? gap : 0 ) );
			y -= raw;
			return {
				series,
				value: v[ series ],
				y,
				height: size,
				top: position === present.length - 1,
			};
		} );
		return {
			date: day.date,
			x: slot * index + ( slot - barWidth ) / 2,
			width: barWidth,
			total: v.ham + v.hold + v.blocked,
			segments,
		};
	} );
	return { columns: out, max };
}

 
export function topRounded(
	x: number,
	y: number,
	width: number,
	height: number,
	radius = 4
): string {
	const r = Math.max( 0, Math.min( radius, width / 2, height ) );
	const bottom = y + height;
	return `M${ x },${ bottom }V${ y + r }Q${ x },${ y } ${ x + r },${ y }H${
		x + width - r
	}Q${ x + width },${ y } ${ x + width },${ y + r }V${ bottom }Z`;
}

 
export function changed< T >( a: T, b: T ): boolean {
	return JSON.stringify( a ) !== JSON.stringify( b );
}

 
export function clampNumber( value: string, min: number, max: number ): number {
	const n = Number.parseInt( value, 10 );
	return Number.isNaN( n ) ? min : Math.max( min, Math.min( max, n ) );
}

 
export function parseCodes( value: string ): string[] {
	return [
		...new Set(
			value
				.toUpperCase()
				.split( /[\s,;]+/ )
				.filter( ( code ) => /^[A-Z]{2}$/.test( code ) )
		),
	];
}

 
export function missing( learned: number, min: number ): number {
	return Math.max( 0, min - learned );
}

 
export function customized(
	settings: CommentSettings,
	defaults: CommentSettings
): number {
	return (
		Object.keys( defaults.antispam ) as Array<
			keyof CommentSettings[ 'antispam' ]
		>
	 ).filter( ( key ) =>
		changed( settings.antispam[ key ], defaults.antispam[ key ] )
	).length;
}

export type View = 'overview' | 'area' | 'antispam';

const VIEWS: View[] = [ 'overview', 'area', 'antispam' ];

 
export function viewFromHash( hash: string ): View {
	return routeFromHash( hash ).view;
}

 
export const SECTIONS: Record< 'area' | 'antispam', string[] > = {
	area: [
		'where',
		'reading',
		'participation',
		'subscriptions',
		'social',
		'attachments',
		'inline',
		'rules',
	],
	antispam: [
		'antispam',
		'level',
		'scripts',
		'languages',
		'countries',
		'content',
		'learning',
		'digest',
		'other',
	],
};







export function routeFromHash( hash: string ): {
	view: View;
	section: string;
} {
	const [ key = '', part = '' ] = hash.replace( /^#/, '' ).split( '/' );
	const view = ( VIEWS as string[] ).includes( key )
		? ( key as View )
		: 'overview';
	if ( view === 'overview' ) {
		return { view, section: '' };
	}
	const list = SECTIONS[ view ];
	return { view, section: list.includes( part ) ? part : list[ 0 ] };
}

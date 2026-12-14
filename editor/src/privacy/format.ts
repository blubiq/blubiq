





import { __, _n, _x } from '../i18n';
import type {
	CatalogService,
	Category,
	ConsentPoint,
	ConsentTotals,
	Placement,
	Status,
} from './types';

export type Period =
	'7d' | '30d' | '90d' | 'month' | 'last-month' | '12m' | 'custom';

 
export function shiftDay( day: string, days: number ): string {
	const date = new Date( `${ day }T12:00:00Z` );
	date.setUTCDate( date.getUTCDate() + days );
	return date.toISOString().slice( 0, 10 );
}

 
export function rangeFor(
	period: Exclude< Period, 'custom' >,
	today: string
): { from: string; to: string } {
	switch ( period ) {
		case '7d':
			return { from: shiftDay( today, -6 ), to: today };
		case '90d':
			return { from: shiftDay( today, -89 ), to: today };
		case 'month':
			return { from: `${ today.slice( 0, 8 ) }01`, to: today };
		case 'last-month': {
			const end = shiftDay( `${ today.slice( 0, 8 ) }01`, -1 );
			return { from: `${ end.slice( 0, 8 ) }01`, to: end };
		}
		case '12m':
			return { from: shiftDay( today, -364 ), to: today };
		default:
			return { from: shiftDay( today, -29 ), to: today };
	}
}

export const periodOptions = (): Array< { value: Period; label: string } > => [
	{ value: '7d', label: __( 'Last 7 days', 'blubiq' ) },
	{ value: '30d', label: __( 'Last 30 days', 'blubiq' ) },
	{ value: '90d', label: __( 'Last 90 days', 'blubiq' ) },
	{ value: 'month', label: __( 'This month', 'blubiq' ) },
	{ value: 'last-month', label: __( 'Last month', 'blubiq' ) },
	{ value: '12m', label: __( 'Last 12 months', 'blubiq' ) },
	{ value: 'custom', label: __( 'Custom dates…', 'blubiq' ) },
];

 
export function formatNumber(
	value: number,
	locale: string,
	compact = false
): string {
	return new Intl.NumberFormat( locale, {
		notation:
			compact && Math.abs( value ) >= 10000 ? 'compact' : 'standard',
		maximumFractionDigits: compact && Math.abs( value ) >= 10000 ? 1 : 0,
	} ).format( value );
}

 
export function formatPercent( ratio: number, locale: string ): string {
	return new Intl.NumberFormat( locale, {
		style: 'percent',
		maximumFractionDigits: ratio > 0 && ratio < 0.1 ? 1 : 0,
	} ).format( ratio );
}

 
export interface Delta {
	text: string;
	direction: 'up' | 'down' | 'flat';
}










export function delta(
	now: number,
	prev: number,
	locale: string,
	points = false
): Delta | null {
	if ( ! points && ! prev ) {
		return null;
	}
	const rounded = Math.round(
		points ? ( now - prev ) * 100 : ( ( now - prev ) / prev ) * 100
	);
	const number = new Intl.NumberFormat( locale ).format(
		Math.abs( rounded )
	);
	let sign = '';
	let direction: Delta[ 'direction' ] = 'flat';
	if ( rounded > 0 ) {
		sign = '+';
		direction = 'up';
	} else if ( rounded < 0 ) {
		sign = '−';
		direction = 'down';
	}
	return {
		text: points
			? `${ sign }${ number } ${ __( 'pt', 'blubiq' ) }`
			: `${ sign }${ number }%`,
		direction,
	};
}

 
export function pointLabel(
	key: string,
	interval: 'day' | 'month',
	locale: string,
	long = false
): string {
	const date = new Date(
		`${ interval === 'month' ? `${ key }-01` : key }T12:00:00Z`
	);
	return new Intl.DateTimeFormat( locale, {
		timeZone: 'UTC',
		...( interval === 'month'
			? { month: long ? 'long' : 'short', year: 'numeric' }
			: {
					day: 'numeric',
					month: long ? 'long' : 'short',
					...( long ? { weekday: 'long' } : {} ),
				} ),
	} ).format( date );
}

 
export function formatDay( day: string, locale: string ): string {
	const date = /^\d{4}-\d{2}-\d{2}$/.test( day )
		? new Date( `${ day }T12:00:00Z` )
		: null;
	return date && ! Number.isNaN( date.getTime() )
		? new Intl.DateTimeFormat( locale, {
				dateStyle: 'long',
				timeZone: 'UTC',
			} ).format( date )
		: day || '—';
}

 
export function formatDateTime( utc: string, locale: string ): string {
	if ( ! utc ) {
		return '—';
	}
	
	const date = new Date(
		/[zZ]$|[+-]\d{2}:?\d{2}$/.test( utc )
			? utc
			: `${ utc.replace( ' ', 'T' ) }Z`
	);
	return Number.isNaN( date.getTime() )
		? utc
		: new Intl.DateTimeFormat( locale, {
				dateStyle: 'medium',
				timeStyle: 'short',
			} ).format( date );
}



 
export type ConsentMetric =
	| 'total'
	| 'acceptRate'
	| 'rejectRate'
	| 'customRate'
	| 'statistics'
	| 'marketing';

export const consentMetricLabel = ( key: ConsentMetric ): string =>
	( {
		total: __( 'Choices', 'blubiq' ),
		acceptRate: _x(
			'Accept all',
			'statistics, third person plural',
			'blubiq'
		),
		rejectRate: _x(
			'Reject all',
			'statistics, third person plural',
			'blubiq'
		),
		customRate: _x(
			'Customize',
			'statistics, third person plural',
			'blubiq'
		),
		statistics: __( 'Statistics consent', 'blubiq' ),
		marketing: __( 'Marketing consent', 'blubiq' ),
	} )[ key ];

 
export const isRate = ( key: ConsentMetric ): boolean => key !== 'total';

 
export function consentValue(
	key: ConsentMetric,
	totals: ConsentTotals
): number {
	const share = ( part: number ) =>
		totals.total ? part / totals.total : 0;
	switch ( key ) {
		case 'acceptRate':
			return share( totals.accept );
		case 'rejectRate':
			return share( totals.reject );
		case 'customRate':
			return share( totals.custom );
		case 'statistics':
			return share( totals.categories.statistics );
		case 'marketing':
			return share( totals.categories.marketing );
		default:
			return totals.total;
	}
}

 
export function pointValue( key: ConsentMetric, point: ConsentPoint ): number {
	const share = ( part: number ) => ( point.total ? part / point.total : 0 );
	switch ( key ) {
		case 'acceptRate':
			return share( point.accept );
		case 'rejectRate':
			return share( point.reject );
		case 'customRate':
			return share( point.custom );
		case 'statistics':
			return share( point.statistics );
		case 'marketing':
			return share( point.marketing );
		default:
			return point.total;
	}
}

 
export const actionLabel = ( action: string ): string =>
	(
		( {
			accept: __( 'Accept all', 'blubiq' ),
			reject: __( 'Reject all', 'blubiq' ),
			custom: _x( 'Custom', 'feminine', 'blubiq' ),
		} ) as Record< string, string >
	 )[ action ] ?? action;



export const categoryLabel = ( category: string ): string =>
	(
		( {
			necessary: __( 'Necessary', 'blubiq' ),
			preferences: __( 'Preferences', 'blubiq' ),
			statistics: __( 'Statistics', 'blubiq' ),
			marketing: __( 'Marketing', 'blubiq' ),
		} ) as Record< string, string >
	 )[ category ] ?? category;

export const CATEGORIES: Category[] = [
	'necessary',
	'preferences',
	'statistics',
	'marketing',
];

export const statusLabel = ( status: Status ): string =>
	( {
		error: __( 'To do', 'blubiq' ),
		warning: __( 'Caution', 'blubiq' ),
		info: __( 'Good to know', 'blubiq' ),
		ok: __( 'All good', 'blubiq' ),
	} )[ status ];

export const transferLabel = ( transfer: string ): string =>
	(
		( {
			none: __( 'No transfer', 'blubiq' ),
			eu: __( 'Data in the EU', 'blubiq' ),
			adequacy: __( 'Adequate country', 'blubiq' ),
			dpf: __( 'USA with Data Privacy Framework', 'blubiq' ),
			extra: __( 'Outside the EU with clauses', 'blubiq' ),
		} ) as Record< string, string >
	 )[ transfer ] ?? transfer;

 
export const PLACEMENT_GRID: Array< Placement | null > = [
	'top-left',
	'top',
	'top-right',
	'left',
	'center',
	'right',
	'bottom-left',
	'bottom',
	'bottom-right',
];

export const placementLabel = ( placement: Placement ): string =>
	( {
		bottom: __( 'At the bottom, full width', 'blubiq' ),
		'bottom-left': __( 'Bottom left', 'blubiq' ),
		'bottom-right': __( 'Bottom right', 'blubiq' ),
		top: __( 'At the top, full width', 'blubiq' ),
		'top-left': __( 'Top left', 'blubiq' ),
		'top-right': __( 'Top right', 'blubiq' ),
		left: __( 'On the left, mid-height', 'blubiq' ),
		right: __( 'On the right, mid-height', 'blubiq' ),
		center: __( 'In the center of the screen', 'blubiq' ),
	} )[ placement ];

 
export function bannerShape( placement: Placement ): 'bar' | 'box' | 'center' {
	if ( placement === 'center' ) {
		return 'center';
	}
	return placement === 'bottom' || placement === 'top' ? 'bar' : 'box';
}

 
export function durationLabel( duration: string ): string {
	switch ( duration ) {
		case 'session':
			return __( 'session', 'blubiq' );
		case 'persistent':
			return __( 'until it is deleted', 'blubiq' );
		case 'consent':
			return __( 'like the cookie choice', 'blubiq' );
		case 'variable':
			return __( 'variable', 'blubiq' );
	}
	const match = duration.match( /^P(T?)(\d+)([YMWDHS])$/ );
	if ( ! match ) {
		return duration;
	}
	const n = Number( match[ 2 ] );
	const units: Record< string, () => string > = match[ 1 ]
		? {
				/* translators: %d: Number of hours. */
				H: () => _n( '%d hour', '%d hours', n, 'blubiq' ),
				/* translators: %d: Number of minutes. */
				M: () => _n( '%d minute', '%d minutes', n, 'blubiq' ),
				/* translators: %d: Number of seconds. */
				S: () => _n( '%d second', '%d seconds', n, 'blubiq' ),
			}
		: {
				/* translators: %d: Number of years. */
				Y: () => _n( '%d year', '%d years', n, 'blubiq' ),
				/* translators: %d: Number of months. */
				M: () => _n( '%d month', '%d months', n, 'blubiq' ),
				W: () =>
					/* translators: %d: Number of weeks. */
					_n( '%d week', '%d weeks', n, 'blubiq' ),
				/* translators: %d: Number of days. */
				D: () => _n( '%d day', '%d days', n, 'blubiq' ),
			};
	const unit = units[ match[ 3 ] ];
	return unit ? unit().replace( '%d', String( n ) ) : duration;
}







export function parseCookies(
	text: string
): Array< { name: string; duration: string } > {
	return text
		.split( ',' )
		.map( ( item ) => item.trim() )
		.filter( Boolean )
		.map( ( item ) => {
			const [ name, raw = 'session' ] = item.split( /\s+/ );
			const lower = raw.toLowerCase();
			const match = lower.match(
				/^(\d+)\s*(y|a|anni?|m|mesi?|d|g|giorni?|h|ore?|min|minuti?)$/
			);
			if ( ! match ) {
				return { name, duration: lower };
			}
			const [ , amount, unit ] = match;
			if ( [ 'min', 'minuto', 'minuti' ].includes( unit ) ) {
				return { name, duration: `PT${ amount }M` };
			}
			if ( [ 'h', 'ora', 'ore' ].includes( unit ) ) {
				return { name, duration: `PT${ amount }H` };
			}
			let letter = 'D';
			if ( [ 'y', 'a', 'anno', 'anni' ].includes( unit ) ) {
				letter = 'Y';
			} else if ( [ 'm', 'mese', 'mesi' ].includes( unit ) ) {
				letter = 'M';
			}
			return { name, duration: `P${ amount }${ letter }` };
		} );
}

 
export const fold = ( text: string ): string =>
	text.normalize( 'NFD' ).replace( /[̀-ͯ]/g, '' ).toLowerCase();










export function searchCatalog(
	services: CatalogService[],
	query: string,
	group = ''
): CatalogService[] {
	const words = fold( query ).split( /\s+/ ).filter( Boolean );
	const scored: Array< [ CatalogService, number ] > = [];
	for ( const service of services ) {
		if ( group && service.group !== group ) {
			continue;
		}
		const name = fold( service.name );
		const haystack = fold(
			[
				service.name,
				service.provider,
				service.purpose,
				service.id,
				...service.keywords,
			].join( ' ' )
		);
		if ( words.every( ( word ) => haystack.includes( word ) ) ) {
			let score = 2;
			if ( words.length && name.startsWith( words[ 0 ] ) ) {
				score = 0;
			} else if ( words.every( ( word ) => name.includes( word ) ) ) {
				score = 1;
			}
			scored.push( [ service, score ] );
		}
	}
	return scored
		.sort(
			( a, b ) =>
				a[ 1 ] - b[ 1 ] || a[ 0 ].name.localeCompare( b[ 0 ].name )
		)
		.map( ( [ service ] ) => service );
}

 
export function footerMenu(
	menus: Array< { id: number; name: string } >
): string {
	const found = menus.find( ( menu ) =>
		/footer|pi[eè] di pagina/i.test( menu.name )
	);
	return found ? String( found.id ) : '';
}

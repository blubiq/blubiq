


import { __, sprintf, _x } from '../i18n';
import { deviceLabel, DEVICES, type Device } from '../document/responsive';
import type { Metrics, Part } from './types';

export type Period =
	| 'today'
	| 'yesterday'
	| '7d'
	| '30d'
	| '90d'
	| 'month'
	| 'last-month'
	| '12m'
	| 'custom';

 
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
		case 'today':
			return { from: today, to: today };
		case 'yesterday': {
			const day = shiftDay( today, -1 );
			return { from: day, to: day };
		}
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

 
const SHORT_PERIODS: Period[] = [ 'today', 'yesterday', '7d', '30d', 'custom' ];







export const periodOptions = (
	long = true
): Array< { value: Period; label: string } > =>
	[
		{ value: 'today' as Period, label: __( 'Today', 'blubiq' ) },
		{ value: 'yesterday' as Period, label: __( 'Yesterday', 'blubiq' ) },
		{ value: '7d' as Period, label: __( 'Last 7 days', 'blubiq' ) },
		{ value: '30d' as Period, label: __( 'Last 30 days', 'blubiq' ) },
		{ value: '90d' as Period, label: __( 'Last 90 days', 'blubiq' ) },
		{ value: 'month' as Period, label: __( 'This month', 'blubiq' ) },
		{ value: 'last-month' as Period, label: __( 'Last month', 'blubiq' ) },
		{ value: '12m' as Period, label: __( 'Last 12 months', 'blubiq' ) },
		{ value: 'custom' as Period, label: __( 'Custom dates…', 'blubiq' ) },
	].filter( ( option ) => long || SHORT_PERIODS.includes( option.value ) );

 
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

 
export function formatDuration( seconds: number ): string {
	const total = Math.max( 0, Math.round( seconds ) );
	const minutes = Math.floor( total / 60 );
	const rest = total % 60;
	if ( ! minutes ) {
		/* translators: %d: Seconds. */
		return sprintf( __( '%d s', 'blubiq' ), rest );
	}
	return sprintf(
		/* translators: 1: Minutes, 2: Seconds with two digits. */
		__( '%1$d min %2$s s', 'blubiq' ),
		minutes,
		String( rest ).padStart( 2, '0' )
	);
}

 
export function formatMoney(
	cents: number,
	currency: string,
	locale: string
): string {
	const amount = cents / 100;
	if ( ! currency ) {
		return new Intl.NumberFormat( locale, {
			minimumFractionDigits: 2,
			maximumFractionDigits: 2,
		} ).format( amount );
	}
	try {
		return new Intl.NumberFormat( locale, {
			style: 'currency',
			currency,
		} ).format( amount );
	} catch {
		return `${ amount.toFixed( 2 ) } ${ currency }`;
	}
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

 
export type MetricKey =
	| 'visitors'
	| 'visits'
	| 'views'
	| 'bounceRate'
	| 'avgDuration'
	| 'conversions'
	| 'revenue';

export const metricLabel = ( key: MetricKey ): string =>
	( {
		visitors: __( 'Visitors', 'blubiq' ),
		visits: __( 'Visits', 'blubiq' ),
		views: __( 'Views', 'blubiq' ),
		bounceRate: __( 'Bounce rate', 'blubiq' ),
		avgDuration: __( 'Average visit duration', 'blubiq' ),
		conversions: __( 'Conversions', 'blubiq' ),
		revenue: __( 'Revenue', 'blubiq' ),
	} )[ key ];

 
export const LOWER_IS_BETTER: MetricKey[] = [ 'bounceRate' ];

 
export function formatMetric(
	key: MetricKey,
	metrics: Metrics,
	locale: string,
	currency: string,
	compact = false
): string {
	switch ( key ) {
		case 'bounceRate':
			return formatPercent( metrics.bounceRate, locale );
		case 'avgDuration':
			return formatDuration( metrics.avgDuration );
		case 'revenue':
			return formatMoney( metrics.revenue, currency, locale );
		default:
			return formatNumber( metrics[ key ], locale, compact );
	}
}

 
export function pointLabel(
	key: string,
	interval: 'hour' | 'day' | 'month',
	locale: string,
	long = false
): string {
	if ( interval === 'hour' ) {
		return `${ key.padStart( 2, '0' ) }:00`;
	}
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

 
export const channelLabel = ( value: string ): string =>
	(
		( {
			direct: __( 'Direct', 'blubiq' ),
			search: __( 'Search engines', 'blubiq' ),
			social: __( 'Social', 'blubiq' ),
			ai: __( 'AI assistants', 'blubiq' ),
			email: __( 'Email', 'blubiq' ),
			paid: __( 'Ads', 'blubiq' ),
			campaign: __( 'Campaigns', 'blubiq' ),
			referral: __( 'Other sites', 'blubiq' ),
		} ) as Record< string, string >
	 )[ value ] ?? value;

 
export const eventLabel = ( value: string ): string =>
	(
		( {
			form: __( 'Forms submitted', 'blubiq' ),
			cart: __( 'Added to cart', 'blubiq' ),
			purchase: __( 'Purchases', 'blubiq' ),
			cta: __( 'Button clicks', 'blubiq' ),
			call: __( 'Calls', 'blubiq' ),
			email: __( 'Email', 'blubiq' ),
			whatsapp: __( 'WhatsApp', 'blubiq' ),
			outbound: __( 'External links', 'blubiq' ),
			download: _x( 'Download', 'noun, file download', 'blubiq' ),
			popup: __( 'Popups opened', 'blubiq' ),
			notfound: __( 'Pages not found', 'blubiq' ),
			rage: __( 'Rage clicks', 'blubiq' ),
			dead: __( 'Dead clicks', 'blubiq' ),
			search: __( 'Site searches', 'blubiq' ),
			link: __( 'Short links', 'blubiq' ),
			affiliate: __( 'Direct affiliate links', 'blubiq' ),
		} ) as Record< string, string >
	 )[ value ] ?? value;

 
function displayName(
	type: 'region' | 'language',
	code: string,
	locale: string
): string {
	try {
		return (
			new Intl.DisplayNames( [ locale ], { type } ).of(
				type === 'region' ? code.toUpperCase() : code
			) ?? code
		);
	} catch {
		return code;
	}
}








export function placeLabel( value: string, locale: string ): string {
	const [ country, region, city ] = value.split( '|' );
	const nation = country ? displayName( 'region', country, locale ) : '';
	if ( city ) {
		return `${ city } (${ [ region, nation ].filter( Boolean ).join( ', ' ) })`;
	}
	return region ? `${ region } (${ nation })` : value;
}

 
export function valueLabel(
	part: Part,
	value: string,
	locale: string
): string {
	const unknown = () => __( 'Unknown', 'blubiq' );
	switch ( part ) {
		case 'channel':
			return channelLabel( value );
		case 'event':
			return eventLabel( value );
		case 'device':
			return ( DEVICES as string[] ).includes( value )
				? deviceLabel( value as Device )
				: unknown();
		case 'country':
			return value ? displayName( 'region', value, locale ) : unknown();
		case 'region':
		case 'city':
			return value ? placeLabel( value, locale ) : unknown();
		case 'returning':
			if ( value === 'new' ) {
				return __( 'First visit', 'blubiq' );
			}
			return value === 'return'
				? __( 'Returning', 'blubiq' )
				: __( 'Not recognized', 'blubiq' );
		case 'language':
		case 'sitelang':
			return value ? displayName( 'language', value, locale ) : unknown();
		case 'referrer':
			return value || __( 'Direct or unknown', 'blubiq' );
		case 'browser':
		case 'os':
			return value === 'other' || ! value
				? __( 'More', 'blubiq' )
				: value;
		case 'depth':
			if ( value === '100' ) {
				return __( 'All the way', 'blubiq' );
			}
			return sprintf(
				/* translators: %s: Percentage of the page. */
				__( 'At least %s%% of the page', 'blubiq' ),
				value
			);
		default:
			return value || unknown();
	}
}

 
export const dimensionLabel = ( key: string ): string =>
	(
		( {
			page: __( 'Page', 'blubiq' ),
			entry: __( 'Entry page', 'blubiq' ),
			exit: __( 'Exit page', 'blubiq' ),
			referrer: __( 'Referring site', 'blubiq' ),
			channel: __( 'Channel', 'blubiq' ),
			source: __( 'Campaign source', 'blubiq' ),
			medium: __( 'Campaign medium', 'blubiq' ),
			campaign: __( 'Campaign', 'blubiq' ),
			device: __( 'Device', 'blubiq' ),
			browser: __( 'Browsers', 'blubiq' ),
			os: __( 'Fix', 'blubiq' ),
			country: __( 'Country', 'blubiq' ),
			region: __( 'Region', 'blubiq' ),
			city: __( 'City', 'blubiq' ),
			language: __( 'Browser language', 'blubiq' ),
			sitelang: __( 'Page language', 'blubiq' ),
			returning: __( 'New or returning', 'blubiq' ),
			event: __( 'Action', 'blubiq' ),
		} ) as Record< string, string >
	 )[ key ] ?? key;

 
export function formatClock( time: number, locale: string ): string {
	return new Intl.DateTimeFormat( locale, {
		hour: '2-digit',
		minute: '2-digit',
	} ).format( new Date( time * 1000 ) );
}

 
export function formatMoment( time: number, locale: string ): string {
	return new Intl.DateTimeFormat( locale, {
		day: 'numeric',
		month: 'short',
		hour: '2-digit',
		minute: '2-digit',
	} ).format( new Date( time * 1000 ) );
}

 
export function formatAgo( time: number, now: number, locale: string ): string {
	const seconds = Math.max( 0, now - time );
	const rtf = new Intl.RelativeTimeFormat( locale, { numeric: 'auto' } );
	if ( seconds < 45 ) {
		return rtf.format( 0, 'second' );
	}
	if ( seconds < 3600 ) {
		return rtf.format( -Math.round( seconds / 60 ), 'minute' );
	}
	return rtf.format( -Math.round( seconds / 3600 ), 'hour' );
}

 
export function weekdayLabel(
	dow: number,
	locale: string,
	long = false
): string {
	
	return new Intl.DateTimeFormat( locale, {
		weekday: long ? 'long' : 'short',
		timeZone: 'UTC',
	} ).format( new Date( Date.UTC( 1970, 0, 4 + dow, 12 ) ) );
}

 
export function flag( code: string ): string {
	if ( ! /^[A-Za-z]{2}$/.test( code ) ) {
		return '';
	}
	return String.fromCodePoint(
		...code
			.toUpperCase()
			.split( '' )
			.map( ( c ) => 0x1f1e6 + c.charCodeAt( 0 ) - 65 )
	);
}

 
export function toCsv( rows: Array< Array< string | number > > ): string {
	return rows
		.map( ( row ) =>
			row
				.map( ( cell ) =>
					typeof cell === 'number'
						? String( cell )
						: `"${ String( cell ).replace( /"/g, '""' ) }"`
				)
				.join( ',' )
		)
		.join( '\n' );
}

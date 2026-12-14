



import { __, sprintf, _x } from '../i18n';
import type {
	SearchConsoleInspection,
	SearchConsoleSitemap,
	SearchConsoleStatus,
	SearchPerformanceNumbers,
	ScoreTone,
} from './types';

 
export const inspectionTone = (
	inspection: Pick< SearchConsoleInspection, 'verdict' >
): ScoreTone => {
	if ( inspection.verdict === 'PASS' ) {
		return 'good';
	}
	return inspection.verdict === 'FAIL' ? 'bad' : 'ok';
};

export const inspectionTitle = (
	inspection: Pick< SearchConsoleInspection, 'verdict' >
): string =>
	( {
		PASS: __( 'It’s on Google', 'blubiq' ),
		PARTIAL: __( 'It’s on Google, with some problems', 'blubiq' ),
	} )[ inspection.verdict ] ?? __( 'It’s not on Google', 'blubiq' );






export function blockReason(
	inspection: Pick<
		SearchConsoleInspection,
		'indexingState' | 'robotsTxtState' | 'pageFetchState'
	>
): string {
	const indexing: Record< string, string > = {
		BLOCKED_BY_META_TAG: __(
			'The page asks search engines not to index it (noindex): check “Show in search results” above.',
			'blubiq'
		),
		BLOCKED_BY_HTTP_HEADER: __(
			'A server X-Robots-Tag header blocks indexing.',
			'blubiq'
		),
		BLOCKED_BY_ROBOTS_TXT: __(
			'The robots.txt prevents Google from opening the page.',
			'blubiq'
		),
	};
	if ( indexing[ inspection.indexingState ] ) {
		return indexing[ inspection.indexingState ];
	}
	if ( inspection.robotsTxtState === 'DISALLOWED' ) {
		return indexing.BLOCKED_BY_ROBOTS_TXT;
	}
	const fetch: Record< string, string > = {
		NOT_FOUND: __(
			'When Google opened it, the page didn’t exist (404).',
			'blubiq'
		),
		SOFT_404: __(
			'Google considers it an empty page (soft 404): add content.',
			'blubiq'
		),
		SERVER_ERROR: __(
			'When Google opened it, the server responded with an error.',
			'blubiq'
		),
		REDIRECT_ERROR: __(
			'Google found an error in the redirects.',
			'blubiq'
		),
		ACCESS_DENIED: __(
			'Google couldn’t open it: a login is required.',
			'blubiq'
		),
		ACCESS_FORBIDDEN: __(
			'Google couldn’t open it: access forbidden.',
			'blubiq'
		),
		BLOCKED_4XX: __( 'Google couldn’t open it (4xx error).', 'blubiq' ),
	};
	return fetch[ inspection.pageFetchState ] ?? '';
}






export function canonicalMismatch(
	inspection: Pick<
		SearchConsoleInspection,
		'googleCanonical' | 'userCanonical'
	>
): string {
	const clean = ( url: string ) =>
		url.trim().replace( /\/+$/, '' ).toLowerCase();
	const google = inspection.googleCanonical ?? '';
	const user = inspection.userCanonical ?? '';
	return google && user && clean( google ) !== clean( user ) ? google : '';
}







export function mainSitemap(
	sitemaps: SearchConsoleSitemap[],
	sitemapUrl: string
): SearchConsoleSitemap | undefined {
	return (
		sitemaps.find( ( item ) => item.path === sitemapUrl ) ?? sitemaps[ 0 ]
	);
}






export const connectMessage = ( result: string ): string =>
	( {
		connected: _x(
			'Search Console is connected.',
			'masculine, search console status',
			'blubiq'
		),
		missing: __(
			'Connected, but this Google account doesn’t have the site in Search Console: you can add it below.',
			'blubiq'
		),
		denied: __(
			'Connection canceled: Google didn’t give consent.',
			'blubiq'
		),
		scopes: __(
			'The consent is missing the Search Console permission: try again and leave all items checked.',
			'blubiq'
		),
	} )[ result ] ?? __( 'The connection failed: try again.', 'blubiq' );





export const GSC_CHANNEL = 'blubiq-gsc';












export function consoleState(
	status: SearchConsoleStatus | null
): 'manual' | 'waiting' | 'connect' | 'add' | 'done' {
	if ( ! status?.available ) {
		return 'manual';
	}
	if ( status.connected ) {
		return status.property ? 'done' : 'add';
	}
	return status.ready ? 'connect' : 'waiting';
}








export const inspectUrl = ( property: string, url: string ): string =>
	'https://search.google.com/search-console/inspect?resource_id=' +
	encodeURIComponent( property ) +
	'&id=' +
	encodeURIComponent( url );

export type PerformanceKey = keyof SearchPerformanceNumbers;

 
export interface PerformanceTrend {
	 
	tone: 'good' | 'bad' | 'same';
	 
	text: string;
	 
	label: string;
}












export function performanceTrend(
	key: PerformanceKey,
	current: SearchPerformanceNumbers,
	previous: SearchPerformanceNumbers | undefined,
	locale?: string
): PerformanceTrend | null {
	const now = current[ key ];
	const before = previous?.[ key ];
	if (
		now === null ||
		before === null ||
		before === undefined ||
		( key === 'position' && ! previous?.impressions )
	) {
		return null;
	}
	
	const raw = key === 'position' ? before - now : now - before;
	const delta = Math.round( raw * 10 ) / 10;
	if ( delta === 0 ) {
		return {
			tone: 'same',
			text: '=',
			label: __( 'same as the previous 28 days', 'blubiq' ),
		};
	}
	const decimals = key === 'ctr' || key === 'position' ? 1 : 0;
	const amount = new Intl.NumberFormat( locale, {
		maximumFractionDigits: decimals,
		minimumFractionDigits: 0,
	} ).format( Math.abs( delta ) );
	const tone = delta > 0 ? 'good' : 'bad';
	if ( key === 'position' ) {
		return {
			tone,
			text: `${ delta > 0 ? '▲' : '▼' } ${ amount }`,
			label:
				delta > 0
					? sprintf(
							/* translators: %s: By how many positions. */
							__( 'up %s from the previous 28 days', 'blubiq' ),
							amount
						)
					: sprintf(
							/* translators: %s: By how many positions. */
							__( 'down %s from the previous 28 days', 'blubiq' ),
							amount
						),
		};
	}
	const text = `${ delta > 0 ? '+' : '−' }${ amount }`;
	return {
		tone,
		text,
		label: sprintf(
			/* translators: %s: Signed difference, e.g. +12. */
			__( '%s from the previous 28 days', 'blubiq' ),
			text
		),
	};
}







export function formatDay( day: string, locale?: string ): string {
	const date = new Date( `${ day }T12:00:00Z` );
	if (
		! /^\d{4}-\d{2}-\d{2}$/.test( day ) ||
		Number.isNaN( date.getTime() )
	) {
		return day;
	}
	return new Intl.DateTimeFormat( locale, {
		day: 'numeric',
		month: 'short',
		timeZone: 'UTC',
	} ).format( date );
}

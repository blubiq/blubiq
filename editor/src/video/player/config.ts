






import { normalizeIcons } from './icons';
import type {
	Chapter,
	PlayerConfig,
	PlayerDrm,
	PlayerTheme,
	Subtitle,
} from './types';
import { normalizeUi } from './ui';

const THEMES: PlayerTheme[] = [ 'scuro', 'chiaro', 'colore' ];

type Loose = Record< string, unknown >;

const record = ( value: unknown ): Loose =>
	value && typeof value === 'object' ? ( value as Loose ) : {};
const text = ( value: unknown ): string =>
	typeof value === 'string' ? value : '';
const seconds = ( value: unknown ): number => {
	const n = Number( value );
	return Number.isFinite( n ) && n > 0 ? n : 0;
};
const list = ( value: unknown ): unknown[] =>
	Array.isArray( value ) ? value : [];







export function normalizeHeat( value: unknown ): number[] | undefined {
	const values = list( value ).slice( 0, 200 ).map( Number );
	if ( values.length < 2 || values.some( ( n ) => ! Number.isFinite( n ) ) ) {
		return undefined;
	}
	return values.map( ( n ) => Math.min( 100, Math.max( 0, n ) ) );
}






export function normalizeDrm( value: unknown ): PlayerDrm | undefined {
	if ( ! value || typeof value !== 'object' ) {
		return undefined;
	}
	const d = record( value );
	const robustness = text( d.robustness );
	return {
		robustness: /^[A-Z_]{1,40}$/.test( robustness ) ? robustness : '',
		l3Height: Math.min( 4320, Math.floor( seconds( d.l3Height ) ) ),
	};
}

 
export function normalizeConfig( raw: unknown ): PlayerConfig {
	const c = record( raw );
	const start = seconds( c.start );
	const end = seconds( c.end );
	const subtitles: Subtitle[] = list( c.subtitles )
		.map( record )
		.filter( ( s ) => text( s.src ) !== '' )
		.map( ( s ) => ( {
			language: text( s.language ) || 'und',
			label: text( s.label ),
			src: text( s.src ),
			
			...( s.default === true ? { default: true as const } : {} ),
		} ) );
	const chapters: Chapter[] = list( c.chapters )
		.map( record )
		.filter(
			( ch ) =>
				ch.start !== undefined && Number.isFinite( Number( ch.start ) )
		)
		.map( ( ch ) => ( {
			start: seconds( ch.start ),
			title: text( ch.title ),
		} ) );
	return {
		id: seconds( c.id ),
		title: text( c.title ),
		hls: text( c.hls ),
		poster: text( c.poster ),
		thumbnails: text( c.thumbnails ),
		subtitles,
		qualities: list( c.qualities ).filter(
			( q ): q is string => typeof q === 'string' && q !== ''
		),
		width: seconds( c.width ),
		height: seconds( c.height ),
		duration: seconds( c.duration ),
		chapters,
		autoplay: c.autoplay === true,
		muted: c.muted === true,
		loop: c.loop === true,
		start,
		
		end: end > start ? end : 0,
		theme: THEMES.includes( c.theme as PlayerTheme )
			? ( c.theme as PlayerTheme )
			: 'scuro',
		controls: c.controls !== false,
		ui: normalizeUi( c.ui ),
		icons: normalizeIcons( c.icons ),
		
		restricted: c.restricted === true ? true : undefined,
		access: c.access === 'viewer' ? 'viewer' : undefined,
		lockedMessage: text( c.lockedMessage ) || undefined,
		
		download: text( c.download ) || undefined,
		
		page: seconds( c.page ) ? Math.floor( seconds( c.page ) ) : undefined,
		heat: normalizeHeat( c.heat ),
		
		drm: normalizeDrm( c.drm ),
		token: text( c.token ) || undefined,
	};
}

 
export function readConfig( figure: HTMLElement ): PlayerConfig {
	const script = figure.querySelector( 'script.bqvideo-player__config' );
	return normalizeConfig( JSON.parse( script?.textContent || '{}' ) );
}

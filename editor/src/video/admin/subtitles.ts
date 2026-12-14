





import type { SelectOption } from '../../ui/Select';
import { uiLocale } from '../../ui/locale';

 
export interface SubtitleRow {
	start: string;
	end: string;
	text: string;
}

 
export const LANGUAGES = [
	'it',
	'en',
	'es',
	'fr',
	'de',
	'pt',
	'pt-BR',
	'nl',
	'pl',
	'ro',
	'ru',
	'uk',
	'el',
	'tr',
	'ar',
	'he',
	'hi',
	'zh',
	'ja',
	'ko',
	'sv',
	'da',
	'no',
	'fi',
	'cs',
	'sk',
	'hu',
	'hr',
	'sr',
	'sl',
	'bg',
	'ca',
	'eu',
	'gl',
	'sq',
	'id',
	'vi',
	'th',
	'fa',
	'lt',
	'lv',
	'et',
];

 
const pageLocale = (): string => uiLocale();






export function languageLabel( code: string ): string {
	try {
		const name = new Intl.DisplayNames( [ pageLocale() ], {
			type: 'language',
		} ).of( code );
		if ( name && name !== code ) {
			return name.charAt( 0 ).toLocaleUpperCase() + name.slice( 1 );
		}
	} catch {
		
	}
	return code;
}






export function languageOptions( extra: string[] = [] ): SelectOption[] {
	const codes = Array.from(
		new Set( [ ...LANGUAGES, ...extra.filter( Boolean ) ] )
	);
	return codes
		.map( ( code ) => ( {
			value: code,
			label: `${ languageLabel( code ) } (${ code })`,
		} ) )
		.sort( ( a, b ) => a.label.localeCompare( b.label ) );
}







export function languageFromName( name: string ): string {
	const match = /[._-]([a-z]{2,3}(?:[-_][A-Za-z]{2})?)\.(?:vtt|srt)$/i.exec(
		name
	);
	const code = match ? match[ 1 ].replace( '_', '-' ) : '';
	if (
		code &&
		LANGUAGES.some( ( l ) => l.toLowerCase() === code.toLowerCase() )
	) {
		return code;
	}
	return pageLocale().slice( 0, 2 ).toLowerCase();
}






export function formatTime( seconds: number ): string {
	const ms = Math.round( Math.max( 0, seconds ) * 1000 );
	const h = Math.floor( ms / 3600000 );
	const m = Math.floor( ( ms % 3600000 ) / 60000 );
	const s = Math.floor( ( ms % 60000 ) / 1000 );
	const pad = ( n: number, size = 2 ) => String( n ).padStart( size, '0' );
	return `${ pad( h ) }:${ pad( m ) }:${ pad( s ) }.${ pad( ms % 1000, 3 ) }`;
}






export function parseTime( value: string ): number | null {
	const text = value.trim().replace( ',', '.' );
	if ( /^\d+(\.\d+)?$/.test( text ) ) {
		return Number( text );
	}
	const match = /^(?:(\d{1,3}):)?(\d{1,2}):(\d{1,2})(?:\.(\d{1,3}))?$/.exec(
		text
	);
	if ( ! match || Number( match[ 2 ] ) > 59 || Number( match[ 3 ] ) > 59 ) {
		return null;
	}
	return (
		Number( match[ 1 ] ?? 0 ) * 3600 +
		Number( match[ 2 ] ) * 60 +
		Number( match[ 3 ] ) +
		Number( ( match[ 4 ] ?? '0' ).padEnd( 3, '0' ) ) / 1000
	);
}






export function rowsFromCues(
	cues: { start: number; end: number; text: string }[]
): SubtitleRow[] {
	return cues.map( ( cue ) => ( {
		start: formatTime( cue.start ),
		end: formatTime( cue.end ),
		text: cue.text,
	} ) );
}







export function rowsToVtt( rows: SubtitleRow[] ): {
	text: string;
	starts: number[];
} {
	const lines = [ 'WEBVTT', '' ];
	const starts: number[] = [];
	for ( const row of rows ) {
		const start = parseTime( row.start );
		const end = parseTime( row.end );
		starts.push( lines.length + 1 );
		lines.push(
			`${ null === start ? row.start.trim() : formatTime( start ) } --> ${
				null === end ? row.end.trim() : formatTime( end )
			}`
		);
		
		const text = row.text
			.split( /\r?\n/ )
			.map( ( line ) => line.trim() )
			.filter( Boolean );
		lines.push( ...( text.length ? text : [ '' ] ) );
		lines.push( '' );
	}
	return { text: lines.join( '\n' ), starts };
}







export function rowAt( starts: number[], line: number ): number {
	let found = -1;
	starts.forEach( ( start, index ) => {
		if ( start <= line ) {
			found = index;
		}
	} );
	return found;
}

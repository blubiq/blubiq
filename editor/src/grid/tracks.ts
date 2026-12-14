







export type Track =
	| { type: 'size'; size: string }
	| { type: 'minmax'; min: string; max: string }
	| { type: 'fit'; size: string }
	| {
			type: 'repeat';
			count: number | 'auto-fit' | 'auto-fill';
			tracks: Track[];
	  };

 
export const MAX_TRACKS = 24;
const MAX_LENGTH = 300;
const KEYWORDS = [ 'auto', 'min-content', 'max-content' ];
const LENGTH = /^(0|\d{1,4}(\.\d{1,3})?(px|rem|em|%|vw|vh|svh|dvh|ch))$/;
const FR = /^\d{1,3}(\.\d{1,3})?fr$/;
const NUMBER = /^(\d*\.?\d+)([a-z%]*)$/;

 
function split( text: string, separator: ' ' | ',' ): string[] | null {
	const parts: string[] = [];
	let depth = 0;
	let word = '';
	for ( const char of text ) {
		if ( char === '(' ) {
			depth++;
		} else if ( char === ')' ) {
			depth--;
			if ( depth < 0 ) {
				return null;
			}
		}
		const isSeparator =
			separator === ' ' ? char === ' ' || char === '\t' : char === ',';
		if ( depth === 0 && isSeparator ) {
			if ( word.trim() !== '' ) {
				parts.push( word.trim() );
			} else if ( separator === ',' ) {
				return null;
			}
			word = '';
			continue;
		}
		word += char;
	}
	if ( depth !== 0 ) {
		return null;
	}
	if ( word.trim() !== '' ) {
		parts.push( word.trim() );
	} else if ( separator === ',' ) {
		return null;
	}
	return parts;
}

function args( text: string, name: string ): string[] | null {
	const open = `${ name }(`;
	if ( ! text.startsWith( open ) || ! text.endsWith( ')' ) ) {
		return null;
	}
	return split( text.slice( open.length, -1 ), ',' );
}

const isSize = ( text: string, fr: boolean ): boolean =>
	KEYWORDS.includes( text ) ||
	LENGTH.test( text ) ||
	( fr && FR.test( text ) && parseFloat( text ) > 0 );

 
export function parseTrack( text: string ): Track | null {
	const value = text.trim().toLowerCase();
	const minmax = args( value, 'minmax' );
	if ( minmax ) {
		return minmax.length === 2 &&
			isSize( minmax[ 0 ], false ) &&
			isSize( minmax[ 1 ], true )
			? { type: 'minmax', min: minmax[ 0 ], max: minmax[ 1 ] }
			: null;
	}
	const fit = args( value, 'fit-content' );
	if ( fit ) {
		return fit.length === 1 && LENGTH.test( fit[ 0 ] )
			? { type: 'fit', size: fit[ 0 ] }
			: null;
	}
	return isSize( value, true ) ? { type: 'size', size: value } : null;
}

function parseRepeat( text: string ): Track | null {
	const parts = args( text, 'repeat' );
	if ( ! parts || parts.length !== 2 ) {
		return null;
	}
	let count: number | 'auto-fit' | 'auto-fill';
	if ( parts[ 0 ] === 'auto-fit' || parts[ 0 ] === 'auto-fill' ) {
		count = parts[ 0 ];
	} else if (
		/^\d+$/.test( parts[ 0 ] ) &&
		Number( parts[ 0 ] ) >= 1 &&
		Number( parts[ 0 ] ) <= MAX_TRACKS
	) {
		count = Number( parts[ 0 ] );
	} else {
		return null;
	}
	const inner = split( parts[ 1 ], ' ' );
	if ( ! inner?.length ) {
		return null;
	}
	const tracks: Track[] = [];
	for ( const part of inner ) {
		const track = parseTrack( part );
		if ( ! track ) {
			return null;
		}
		tracks.push( track );
	}
	return { type: 'repeat', count, tracks };
}

const fixed = ( size: string ) => LENGTH.test( size );

const isFixed = ( track: Track ): boolean => {
	if ( track.type === 'size' ) {
		return fixed( track.size );
	}
	if ( track.type === 'minmax' ) {
		return fixed( track.min ) || fixed( track.max );
	}
	return false;
};

 
export function parseTracks( text: unknown ): Track[] | null {
	if (
		typeof text !== 'string' ||
		text.trim() === '' ||
		text.length > MAX_LENGTH
	) {
		return null;
	}
	const parts = split( text.trim().toLowerCase(), ' ' );
	if ( ! parts ) {
		return null;
	}
	const tracks: Track[] = [];
	let auto = 0;
	let count = 0;
	for ( const part of parts ) {
		const track = parseRepeat( part ) ?? parseTrack( part );
		if ( ! track ) {
			return null;
		}
		if ( track.type === 'repeat' ) {
			if ( typeof track.count === 'string' ) {
				auto++;
			} else {
				count += track.count * track.tracks.length;
			}
		} else {
			count++;
		}
		tracks.push( track );
	}
	if ( auto > 1 || count > MAX_TRACKS ) {
		return null;
	}
	if (
		auto &&
		! tracks.every( ( track ) =>
			( track.type === 'repeat' ? track.tracks : [ track ] ).every(
				isFixed
			)
		)
	) {
		return null;
	}
	return tracks;
}

 
export function parseSizes( text: unknown ): Track[] | null {
	const tracks = parseTracks( text );
	return tracks && tracks.every( ( track ) => track.type !== 'repeat' )
		? tracks
		: null;
}

 
export const isTracksValue = ( value: unknown ): boolean =>
	typeof value === 'number'
		? Number.isInteger( value ) && value >= 1 && value <= MAX_TRACKS
		: parseTracks( value ) !== null;

 
export function trackText( track: Track ): string {
	switch ( track.type ) {
		case 'minmax':
			return `minmax(${ track.min }, ${ track.max })`;
		case 'fit':
			return `fit-content(${ track.size })`;
		case 'repeat':
			return `repeat(${ track.count }, ${ track.tracks
				.map( trackText )
				.join( ' ' ) })`;
		default:
			return track.size;
	}
}

 
export const serializeTracks = ( tracks: Track[] ): string =>
	tracks.map( trackText ).join( ' ' );

 
export function tracksOf( value: unknown ): Track[] | null {
	if ( typeof value === 'number' ) {
		return isTracksValue( value )
			? Array.from( { length: value }, () => ( {
					type: 'size' as const,
					size: '1fr',
				} ) )
			: null;
	}
	return parseTracks( value );
}

 
export const hasAutoRepeat = ( tracks: Track[] ): boolean =>
	tracks.some(
		( track ) => track.type === 'repeat' && typeof track.count === 'string'
	);

 
export function expandTracks( tracks: Track[] ): Track[] | null {
	if ( hasAutoRepeat( tracks ) ) {
		return null;
	}
	return tracks.flatMap( ( track ) =>
		track.type === 'repeat'
			? Array.from(
					{ length: track.count as number },
					() => track.tracks
				).flat()
			: [ track ]
	);
}





export function tracksValue( tracks: Track[] ): number | string {
	const all = expandTracks( tracks );
	if (
		all?.length &&
		all.length <= MAX_TRACKS &&
		all.every( ( track ) => track.type === 'size' && track.size === '1fr' )
	) {
		return all.length;
	}
	return serializeTracks( tracks );
}





export function tracksCss(
	value: unknown,
	axis: 'columns' | 'rows' = 'columns'
): string {
	if ( typeof value === 'number' ) {
		if ( ! isTracksValue( value ) ) {
			return '';
		}
		return axis === 'columns'
			? `repeat(${ value }, minmax(0, 1fr))`
			: `repeat(${ value }, auto)`;
	}
	const tracks = parseTracks( value );
	if ( ! tracks ) {
		return '';
	}
	const write = ( list: Track[], auto: boolean ): string =>
		list
			.map( ( track ) => {
				if ( track.type === 'repeat' ) {
					return `repeat(${ track.count }, ${ write(
						track.tracks,
						typeof track.count === 'string'
					) })`;
				}
				if ( track.type === 'minmax' ) {
					const min =
						auto && /^\d.*(px|rem|em)$/.test( track.min )
							? `min(100%, ${ track.min })`
							: track.min;
					return `minmax(${ min }, ${ track.max })`;
				}
				if (
					track.type === 'size' &&
					axis === 'columns' &&
					track.size.endsWith( 'fr' )
				) {
					return `minmax(0, ${ track.size })`;
				}
				return trackText( track );
			} )
			.join( ' ' );
	return write( tracks, false );
}

 
export function computedSizes( text: string ): number[] {
	if ( ! text || text === 'none' || text === 'masonry' ) {
		return [];
	}
	return text
		.replace( /\[[^\]]*\]/g, ' ' )
		.trim()
		.split( /\s+/ )
		.map( ( part ) => parseFloat( part ) )
		.filter( ( n ) => Number.isFinite( n ) );
}

 
export const isFlexible = ( track: Track ): boolean =>
	( track.type === 'size' && track.size.endsWith( 'fr' ) ) ||
	( track.type === 'minmax' && track.max.endsWith( 'fr' ) );

const round = ( value: number, digits: number ): string => {
	const factor = 10 ** digits;
	return String( Math.round( value * factor ) / factor );
};

 
function measureOf( size: string ): { value: number; unit: string } | null {
	const match = NUMBER.exec( size );
	return match ? { value: Number( match[ 1 ] ), unit: match[ 2 ] } : null;
}

 
function scaled( size: string, factor: number, px: number ): string {
	const measure = measureOf( size );
	if ( ! measure || measure.value === 0 ) {
		return `${ Math.max( 0, Math.round( px ) ) }px`;
	}
	const digits = measure.unit === 'px' ? 0 : 2;
	const next = Math.max( 0, measure.value * factor );
	return `${ round( next, digits ) }${ measure.unit }`;
}

 
function resized( track: Track, fromPx: number, toPx: number ): Track {
	const factor = fromPx > 0 ? toPx / fromPx : 1;
	if ( track.type === 'size' ) {
		return { type: 'size', size: scaled( track.size, factor, toPx ) };
	}
	if ( track.type === 'fit' ) {
		return { type: 'fit', size: scaled( track.size, factor, toPx ) };
	}
	if ( track.type === 'minmax' ) {
		return isFlexible( track ) || measureOf( track.max )
			? { ...track, max: scaled( track.max, factor, toPx ) }
			: { type: 'size', size: `${ Math.round( toPx ) }px` };
	}
	return track;
}

 
function frOf( track: Track ): number {
	if ( track.type === 'size' ) {
		return parseFloat( track.size ) || 1;
	}
	return track.type === 'minmax' ? parseFloat( track.max ) || 1 : 1;
}













export function resizeTracks(
	tracks: Track[],
	sizes: number[],
	index: number,
	delta: number,
	min = 24
): Track[] {
	const a = tracks[ index ];
	const b = tracks[ index + 1 ];
	const pa = sizes[ index ] ?? 0;
	const pb = sizes[ index + 1 ] ?? 0;
	if ( ! a || ! b ) {
		return tracks;
	}
	const next = [ ...tracks ];
	const total = pa + pb;
	const dx = Math.max( min - pa, Math.min( total - min - pa, delta ) );
	if ( isFlexible( a ) && isFlexible( b ) ) {
		const fr = frOf( a ) + frOf( b );
		const share = total > 0 ? ( pa + dx ) / total : 0.5;
		const fa = Math.max( 0.01, Math.round( fr * share * 100 ) / 100 );
		const fb = Math.max( 0.01, Math.round( ( fr - fa ) * 100 ) / 100 );
		const set = ( track: Track, value: number ): Track =>
			track.type === 'minmax'
				? { ...track, max: `${ value }fr` }
				: { type: 'size', size: `${ value }fr` };
		next[ index ] = set( a, fa );
		next[ index + 1 ] = set( b, fb );
		return next;
	}
	if ( isFlexible( a ) ) {
		next[ index + 1 ] = resized( b, pb, pb - dx );
		return next;
	}
	next[ index ] = resized( a, pa, pa + dx );
	if ( ! isFlexible( b ) ) {
		next[ index + 1 ] = resized( b, pb, pb - dx );
	}
	return next;
}

 
export const trackLabel = ( track: Track ): string => trackText( track );

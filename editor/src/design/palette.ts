






import { __, sprintf } from '../i18n';
import type { TokensState } from '../api/types';
import { colorName } from './colorChoices';
import { fallbackFor, type FontCategory, type FontSource } from './fonts';

type Tokens = TokensState[ 'tokens' ];
type Colors = Record< string, string >;

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

function channels( hex: string ): [ number, number, number ] {
	const full =
		hex.length === 4
			? hex
					.slice( 1 )
					.split( '' )
					.map( ( c ) => c + c )
					.join( '' )
			: hex.slice( 1 );
	return [ 0, 2, 4 ].map( ( i ) =>
		parseInt( full.slice( i, i + 2 ), 16 )
	) as [ number, number, number ];
}

 
export function luminance( hex: string ): number {
	const [ r, g, b ] = channels( hex ).map( ( v ) => {
		const c = v / 255;
		return c <= 0.03928 ? c / 12.92 : ( ( c + 0.055 ) / 1.055 ) ** 2.4;
	} );
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

 
export function contrast( a: string, b: string ): number {
	const [ hi, lo ] = [ luminance( a ), luminance( b ) ].sort(
		( x, y ) => y - x
	);
	return ( hi + 0.05 ) / ( lo + 0.05 );
}

 
export function readableOn( background: string, dark = '#0f172a' ): string {
	if ( ! HEX.test( background ) ) {
		return '#ffffff';
	}
	return contrast( '#ffffff', background ) >= contrast( dark, background )
		? '#ffffff'
		: dark;
}

const clone = ( tokens: Tokens ): Tokens =>
	JSON.parse( JSON.stringify( tokens ) );






export function withColor(
	tokens: Tokens,
	key: string,
	value: string
): Tokens {
	const next = clone( tokens );
	const colors = next.colors as unknown as Colors;
	const schemes = next.schemes as unknown as Record< string, Colors >;
	const previous = colors[ key ];
	const dark = colors.text;
	colors[ key ] = value;
	for ( const scheme of Object.values( schemes ) ) {
		for ( const name of Object.keys( scheme ) ) {
			if ( scheme[ name ] === previous ) {
				scheme[ name ] = value;
			}
		}
	}
	if ( key === 'primary' ) {
		colors[ 'primary-contrast' ] = readableOn( value, dark );
	}
	for ( const scheme of Object.values( schemes ) ) {
		if ( scheme.primary === value ) {
			scheme[ 'primary-contrast' ] = readableOn( value, dark );
		}
		if ( scheme.background === value ) {
			const text = readableOn( value, dark );
			scheme.text = text;
			scheme[ 'text-muted' ] = text;
		}
	}
	return next;
}





export function withFont(
	tokens: Tokens,
	key: string,
	font: { family: string; source: FontSource; category: FontCategory }
): Tokens {
	const next = clone( tokens );
	const fonts = (
		next.typography as unknown as {
			fonts: Record<
				string,
				{ family: string; fallback?: string; source: string }
			>;
		}
	 ).fonts;
	fonts[ key ] = {
		...fonts[ key ],
		family: font.family,
		source: font.source,
		fallback: fallbackFor( font.category, fonts[ key ]?.fallback ),
	};
	return next;
}

 
export const CORE_COLORS = [ 'primary', 'secondary', 'text', 'accent' ];

 
export const CORE_FONTS = [ 'heading', 'subheading', 'body', 'accent' ];





const SYSTEM_COLORS = [
	'primary-contrast',
	'secondary-contrast',
	'text-muted',
	'background',
	'surface',
	'border',
	'danger',
	'rating',
];

type FontEntry = { family: string; fallback?: string; source?: string };
type Typography = {
	fonts: Record< string, FontEntry >;
	scale: Record< string, { font: string } >;
};
type Group = 'colors' | 'fonts';

const typography = ( tokens: Tokens ) =>
	tokens.typography as unknown as Typography;

 
export function fontName( key: string ): string {
	const names: Record< string, string > = {
		heading: __( 'Headings', 'blubiq' ),
		subheading: __( 'Subheadings', 'blubiq' ),
		body: __( 'Text', 'blubiq' ),
		accent: __( 'Accent', 'blubiq' ),
	};
	return names[ key ] ?? key;
}

 
export function tokenLabel( tokens: Tokens, group: Group, key: string ) {
	const chosen = tokens.labels?.[ group ]?.[ key ]?.trim();
	if ( chosen ) {
		return chosen;
	}
	return group === 'colors' ? colorName( key ) : fontName( key );
}

 
export function editableColors( tokens: Tokens ): string[] {
	const colors = Object.keys( tokens.colors );
	return [
		...CORE_COLORS.filter( ( key ) => colors.includes( key ) ),
		...colors.filter(
			( key ) =>
				! CORE_COLORS.includes( key ) && ! SYSTEM_COLORS.includes( key )
		),
	];
}

 
export function editableFonts( tokens: Tokens ): string[] {
	const fonts = Object.keys( typography( tokens ).fonts ?? {} );
	return [
		...CORE_FONTS.filter( ( key ) => fonts.includes( key ) ),
		...fonts.filter( ( key ) => ! CORE_FONTS.includes( key ) ),
	];
}

 
export const isCustom = ( group: Group, key: string ) =>
	group === 'colors'
		? ! CORE_COLORS.includes( key ) && ! SYSTEM_COLORS.includes( key )
		: ! CORE_FONTS.includes( key );

 
export function withLabel(
	tokens: Tokens,
	group: Group,
	key: string,
	label: string
): Tokens {
	const next = clone( tokens );
	const labels = { ...next.labels, [ group ]: { ...next.labels?.[ group ] } };
	const text = label.slice( 0, 60 );
	const fallback = group === 'colors' ? colorName( key ) : fontName( key );
	if ( text.trim() && text.trim() !== fallback ) {
		labels[ group ]![ key ] = text;
	} else {
		delete labels[ group ]![ key ];
	}
	return tidyLabels( next, labels );
}

 
function tidyLabels(
	tokens: Tokens,
	labels: NonNullable< Tokens[ 'labels' ] >
): Tokens {
	const clean = Object.fromEntries(
		Object.entries( labels ).filter(
			( [ , names ] ) => names && Object.keys( names ).length
		)
	);
	if ( Object.keys( clean ).length ) {
		tokens.labels = clean;
	} else {
		delete tokens.labels;
	}
	return tokens;
}

 
function freeKey( taken: string[], prefix: string ): [ string, number ] {
	for ( let i = 1; ; i++ ) {
		if ( ! taken.includes( `${ prefix }-${ i }` ) ) {
			return [ `${ prefix }-${ i }`, i ];
		}
	}
}

 
export function addColor(
	tokens: Tokens,
	value = '#94a3b8'
): { tokens: Tokens; key: string } {
	const [ key, n ] = freeKey( Object.keys( tokens.colors ), 'color' );
	const next = clone( tokens );
	( next.colors as Colors )[ key ] = value;
	return {
		key,
		tokens: withLabel(
			next,
			'colors',
			key,
			/* translators: %d: Number of the added color. */
			sprintf( __( 'Color %d', 'blubiq' ), n )
		),
	};
}

 
export function removeColor( tokens: Tokens, key: string ): Tokens {
	if ( ! isCustom( 'colors', key ) ) {
		return tokens;
	}
	const next = clone( tokens );
	delete ( next.colors as Colors )[ key ];
	for ( const scheme of Object.values( next.schemes ?? {} ) ) {
		delete ( scheme as Colors )[ key ];
	}
	const labels = { ...next.labels, colors: { ...next.labels?.colors } };
	delete labels.colors[ key ];
	return tidyLabels( next, labels );
}

 
export function addFont( tokens: Tokens ): { tokens: Tokens; key: string } {
	const fonts = typography( tokens ).fonts;
	const [ key, n ] = freeKey( Object.keys( fonts ), 'font' );
	const next = clone( tokens );
	const body = fonts.body ?? Object.values( fonts )[ 0 ];
	typography( next ).fonts[ key ] = {
		family: body.family,
		source: body.source ?? 'system',
		...( body.fallback ? { fallback: body.fallback } : {} ),
	};
	return {
		key,
		tokens: withLabel(
			next,
			'fonts',
			key,
			/* translators: %d: Number of the added font. */
			sprintf( __( 'Font %d', 'blubiq' ), n )
		),
	};
}

 
export function removeFont( tokens: Tokens, key: string ): Tokens {
	if ( ! isCustom( 'fonts', key ) ) {
		return tokens;
	}
	const next = clone( tokens );
	const type = typography( next );
	delete type.fonts[ key ];
	for ( const style of Object.values( type.scale ) ) {
		if ( style.font === key ) {
			style.font = 'body';
		}
	}
	const labels = { ...next.labels, fonts: { ...next.labels?.fonts } };
	delete labels.fonts[ key ];
	return tidyLabels( next, labels );
}






export function withCoreFonts( tokens: Tokens ): Tokens {
	const type = typography( tokens );
	if ( ! type.fonts || ( type.fonts.subheading && type.fonts.accent ) ) {
		return tokens;
	}
	const next = clone( tokens );
	const fonts = typography( next ).fonts;
	const scale = typography( next ).scale;
	const add = ( key: string, preset: string, fallback: string ) => {
		if ( fonts[ key ] ) {
			return;
		}
		const from = scale[ preset ]?.font ?? fallback;
		fonts[ key ] = { ...( fonts[ from ] ?? fonts[ fallback ] ) };
		if ( scale[ preset ] ) {
			scale[ preset ].font = key;
		}
	};
	add( 'subheading', 'lead', 'body' );
	add( 'accent', 'h6', 'heading' );
	
	typography( next ).fonts = Object.fromEntries(
		editableFonts( next ).map( ( key ) => [ key, fonts[ key ] ] )
	);
	return next;
}

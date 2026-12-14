








import { __ } from '../i18n';
import type { DocNode } from '../api/types';

export interface ColorChoice {
	 
	key: string;
	 
	color: string;
	 
	label: string;
	 
	same: string[];
}

interface Tokens {
	colors: Record< string, string >;
	schemes?: Record< string, Record< string, string > >;
	 
	labels?: { colors?: Record< string, string > };
}

 
export function colorName( key: string ): string {
	const names: Record< string, string > = {
		primary: __( 'Primary', 'blubiq' ),
		'primary-contrast': __( 'Text on primary', 'blubiq' ),
		secondary: __( 'Secondary', 'blubiq' ),
		'secondary-contrast': __( 'Text on secondary', 'blubiq' ),
		accent: __( 'Accent', 'blubiq' ),
		text: __( 'Text', 'blubiq' ),
		'text-muted': __( 'Muted text', 'blubiq' ),
		background: __( 'Background', 'blubiq' ),
		surface: __( 'Surface', 'blubiq' ),
		border: __( 'Border', 'blubiq' ),
		danger: __( 'Error', 'blubiq' ),
		rating: __( 'Stars', 'blubiq' ),
	};
	return names[ key ] ?? key;
}

 
export function schemeOf( path: DocNode[] ): string | null {
	for ( let i = path.length - 1; i >= 0; i-- ) {
		const scheme = path[ i ].props?.scheme;
		if ( path[ i ].type === 'section' && typeof scheme === 'string' ) {
			return scheme;
		}
	}
	return null;
}

const same = ( a: string, b: string ) =>
	a.trim().toLowerCase() === b.trim().toLowerCase();

export type ColorRole = 'text' | 'background' | 'border';







const PRIORITY: Record< ColorRole, string[] > = {
	text: [
		'text',
		'text-muted',
		'primary',
		'secondary',
		'accent',
		'danger',
		'rating',
		'secondary-contrast',
		'primary-contrast',
		'border',
		'surface',
		'background',
	],
	background: [
		'background',
		'surface',
		'primary',
		'secondary',
		'accent',
		'text',
		'text-muted',
		'border',
		'danger',
		'rating',
		'primary-contrast',
		'secondary-contrast',
	],
	border: [
		'border',
		'text',
		'text-muted',
		'primary',
		'secondary',
		'accent',
		'danger',
		'rating',
		'secondary-contrast',
		'primary-contrast',
		'surface',
		'background',
	],
};

 
export function colorRole( name: string ): ColorRole {
	if ( /background|overlay/i.test( name ) ) {
		return 'background';
	}
	return /border/i.test( name ) ? 'border' : 'text';
}










export function colorChoices(
	tokens: Tokens,
	scheme: string | null,
	role: ColorRole,
	selected?: unknown
): ColorChoice[] {
	const inScheme = ( scheme && tokens.schemes?.[ scheme ] ) || {};
	const order = Object.keys( tokens.colors );
	const rank = ( key: string ) => {
		const known = PRIORITY[ role ].indexOf( key );
		
		return known >= 0
			? known
			: PRIORITY[ role ].length + order.indexOf( key );
	};
	const groups: Array< { color: string; keys: string[] } > = [];
	for ( const [ key, base ] of Object.entries( tokens.colors ) ) {
		const color = inScheme[ key ] ?? base;
		const group = groups.find( ( g ) => same( g.color, color ) );
		if ( group ) {
			group.keys.push( key );
		} else {
			groups.push( { color, keys: [ key ] } );
		}
	}
	return groups.map( ( { color, keys } ) => {
		const key =
			typeof selected === 'string' && keys.includes( selected )
				? selected
				: [ ...keys ].sort( ( a, b ) => rank( a ) - rank( b ) )[ 0 ];
		return {
			key,
			color,
			label: tokens.labels?.colors?.[ key ]?.trim() || colorName( key ),
			same: keys.filter( ( each ) => each !== key ),
		};
	} );
}

 
export function colorValue(
	tokens: Tokens,
	scheme: string | null,
	value: string
): string {
	if ( ! /^[a-z0-9][a-z0-9-]*$/.test( value ) ) {
		return value;
	}
	return (
		( scheme && tokens.schemes?.[ scheme ]?.[ value ] ) ||
		tokens.colors[ value ] ||
		'transparent'
	);
}

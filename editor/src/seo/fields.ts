




import type { DocNode, Operation } from '../api/types';
import type { Level } from '../document/levels';
import {
	access,
	type Access,
	lockBelow,
	lockFor,
} from '../document/permissions';
import type { SeoFields } from './types';

 
export type SeoPath = string;

const PREFIX = 'props.seo.';

 
export const isEmptySeoValue = ( value: unknown ): boolean =>
	value === undefined ||
	value === null ||
	( typeof value === 'string' && value.trim() === '' ) ||
	( Array.isArray( value ) && value.length === 0 );






export function seoFieldOperation(
	rootId: string,
	path: SeoPath,
	value: unknown
): Operation {
	return isEmptySeoValue( value )
		? { op: 'update', nodeId: rootId, unset: [ PREFIX + path ] }
		: { op: 'update', nodeId: rootId, set: { [ PREFIX + path ]: value } };
}

 
export function seoValue( fields: SeoFields | undefined, path: SeoPath ) {
	return path
		.split( '.' )
		.reduce< unknown >(
			( value, key ) =>
				value && typeof value === 'object'
					? ( value as Record< string, unknown > )[ key ]
					: undefined,
			fields
		);
}

 
export const rootSeo = ( root: DocNode | undefined ): SeoFields =>
	( root?.props?.seo as SeoFields | undefined ) ?? {};

 
const LAYOUT_FIELDS = [
	'robots',
	'canonical',
	'schemaType',
	'articleType',
	'extraSchema',
	'primaryTerms',
];

export const seoFieldLevel = ( path: SeoPath ): Level =>
	LAYOUT_FIELDS.includes( path.split( '.' )[ 0 ] ) ? 'layout' : 'content';

 
export function seoAccess(
	level: Level,
	root: DocNode | undefined,
	path: SeoPath
): Access {
	const full = PREFIX + path;
	return access(
		level,
		seoFieldLevel( path ),
		root ? lockFor( root, full ) : null,
		root ? lockBelow( root, full ) : null
	);
}






export function guestFieldsPatch(
	fields: SeoFields,
	path: SeoPath,
	value: unknown
): Record< string, unknown > {
	const [ top, ...rest ] = path.split( '.' );
	if ( ! rest.length ) {
		return { [ top ]: isEmptySeoValue( value ) ? null : value };
	}
	const current = { ...( ( seoValue( fields, top ) as object ) ?? {} ) };
	let target = current as Record< string, unknown >;
	rest.slice( 0, -1 ).forEach( ( key ) => {
		target[ key ] = { ...( ( target[ key ] as object ) ?? {} ) };
		target = target[ key ] as Record< string, unknown >;
	} );
	const last = rest[ rest.length - 1 ];
	if ( isEmptySeoValue( value ) ) {
		delete target[ last ];
	} else {
		target[ last ] = value;
	}
	return { [ top ]: Object.keys( current ).length ? current : null };
}

 
export function withSeoValue(
	fields: SeoFields,
	path: SeoPath,
	value: unknown
): SeoFields {
	const patch = guestFieldsPatch( fields, path, value );
	const next = { ...fields } as Record< string, unknown >;
	Object.entries( patch ).forEach( ( [ key, v ] ) => {
		if ( v === null ) {
			delete next[ key ];
		} else {
			next[ key ] = v;
		}
	} );
	return next as SeoFields;
}





export const toggleValue = (
	next: boolean,
	inherited: boolean
): boolean | undefined => ( next === inherited ? undefined : next );

 
export const GUEST_FIELDS: SeoPath[] = [
	'title',
	'description',
	'keyphrase',
	'canonical',
	'robots.index',
	'robots.follow',
	'social.title',
	'social.description',
	'social.image',
	'cornerstone',
];

 
export function parseList( text: string, max: number ): string[] {
	const seen = new Set< string >();
	return text
		.split( /[\n,]/ )
		.map( ( item ) => item.replace( /\s+/g, ' ' ).trim().slice( 0, 120 ) )
		.filter( ( item ) => {
			const key = item.toLowerCase();
			if ( ! item || seen.has( key ) ) {
				return false;
			}
			seen.add( key );
			return true;
		} )
		.slice( 0, max );
}

 
export type LengthTone = 'empty' | 'short' | 'good' | 'long';

export const DESCRIPTION_RANGE = { min: 120, max: 158 } as const;

export function descriptionTone( length: number ): LengthTone {
	if ( length === 0 ) {
		return 'empty';
	}
	if ( length < DESCRIPTION_RANGE.min ) {
		return 'short';
	}
	return length <= DESCRIPTION_RANGE.max ? 'good' : 'long';
}

 
export function titleTone( width: number, max = 580 ): LengthTone {
	if ( width === 0 ) {
		return 'empty';
	}
	if ( width < 200 ) {
		return 'short';
	}
	return width <= max ? 'good' : 'long';
}

 
export const canonicalError = ( value: string ): boolean =>
	value.trim() !== '' && ! /^https?:\/\/\S+$/.test( value.trim() );





export function titleVariables(
	plugin: string
): { name: 'title' | 'sep' | 'site'; token: string }[] {
	const tokens: Record< string, [ string, string, string ] > = {
		yoast: [ '%%title%%', '%%sep%%', '%%sitename%%' ],
		'rank-math': [ '%title%', '%sep%', '%sitename%' ],
		aioseo: [ '#post_title', '#separator_sa', '#site_title' ],
	};
	const [ title, sep, site ] = tokens[ plugin ] ?? [
		'{title}',
		'{sep}',
		'{site}',
	];
	return [
		{ name: 'title', token: title },
		{ name: 'sep', token: sep },
		{ name: 'site', token: site },
	];
}





export function insertToken(
	text: string,
	token: string,
	start = text.length,
	end = start
): { text: string; cursor: number } {
	const before = text.slice( 0, start );
	const after = text.slice( end );
	const left = before && ! /\s$/.test( before ) ? ' ' : '';
	const right = after && ! /^\s/.test( after ) ? ' ' : '';
	const inserted = `${ left }${ token }${ right }`;
	return {
		text: before + inserted + after,
		cursor: before.length + left.length + token.length,
	};
}

 
export type SeoGroup =
	'search' | 'social' | 'page' | 'issues' | 'google' | 'speed';

 
export function seoGroupOf( field: string ): SeoGroup {
	if ( field === 'issues' || field === 'google' || field === 'speed' ) {
		return field;
	}
	if ( field.startsWith( 'social' ) ) {
		return 'social';
	}
	return [
		'title',
		'description',
		'keyphrase',
		'keyphrases',
		'synonyms',
	].includes( field )
		? 'search'
		: 'page';
}









export function robotsNumber(
	text: string,
	min: number,
	max: number
): number | undefined | null {
	const value = text.trim();
	if ( value === '' ) {
		return undefined;
	}
	if ( ! /^-?\d+$/.test( value ) ) {
		return null;
	}
	const number = Number( value );
	return number >= min && number <= max ? number : null;
}

 
export const EXTRA_SCHEMA_MAX = 20000;

 
const AT_KEYS = [ '@type', '@id', '@value', '@language' ];

 
function schemaProblem( value: unknown ): string {
	if ( typeof value === 'string' ) {
		return /<\s*\/?\s*script/i.test( value ) ? 'script' : '';
	}
	if ( Array.isArray( value ) ) {
		for ( const item of value ) {
			const problem = schemaProblem( item );
			if ( problem ) {
				return problem;
			}
		}
		return '';
	}
	if ( value && typeof value === 'object' ) {
		for ( const [ key, item ] of Object.entries( value ) ) {
			if ( key.startsWith( '@' ) && ! AT_KEYS.includes( key ) ) {
				return key;
			}
			const problem = schemaProblem( item );
			if ( problem ) {
				return problem;
			}
		}
	}
	return '';
}








export function parseExtraSchema( text: string ): {
	nodes?: Record< string, unknown >[];
	error?: 'json' | 'type' | 'size' | 'script' | 'key' | 'count';
	key?: string;
} {
	const value = text.trim();
	if ( value === '' ) {
		return {};
	}
	let data: unknown;
	try {
		data = JSON.parse( value );
	} catch {
		return { error: 'json' };
	}
	const nodes = Array.isArray( data ) ? data : [ data ];
	if ( nodes.length > 10 ) {
		return { error: 'count' };
	}
	for ( const node of nodes ) {
		const type = ( node as Record< string, unknown > | null )?.[ '@type' ];
		if (
			! node ||
			typeof node !== 'object' ||
			Array.isArray( node ) ||
			! (
				typeof type === 'string' ||
				( Array.isArray( type ) && type.length > 0 )
			)
		) {
			return { error: 'type' };
		}
	}
	if ( JSON.stringify( nodes ).length > EXTRA_SCHEMA_MAX ) {
		return { error: 'size' };
	}
	const problem = schemaProblem( nodes );
	if ( problem === 'script' ) {
		return { error: 'script' };
	}
	if ( problem ) {
		return { error: 'key', key: problem };
	}
	return { nodes: nodes as Record< string, unknown >[] };
}

 
export const extraSchemaText = ( nodes: unknown ): string =>
	Array.isArray( nodes ) && nodes.length
		? JSON.stringify( nodes.length === 1 ? nodes[ 0 ] : nodes, null, 2 )
		: '';

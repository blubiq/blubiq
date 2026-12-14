





import type {
	ClassState,
	DocNode,
	GlobalClass,
	ZzDocument,
} from '../api/types';

export type ClassMap = Record< string, GlobalClass >;

type Values = Record< string, unknown >;

 
export const CLASS_ID = /^c_[A-Za-z0-9_-]{4,32}$/;

 
export const CLASS_NAME = /^[a-z][a-z0-9-]{0,59}$/;

 
const RESERVED_PREFIXES = [ 'zz-', 'wp-', 'is-', 'has-', 'blubiq' ];
const RESERVED = [
	'alignfull',
	'alignwide',
	'alignleft',
	'alignright',
	'aligncenter',
	'screen-reader-text',
	'sticky',
	'hidden',
];

 
export const CLASS_STATES: ClassState[] = [
	'focus',
	'active',
	'focus-within',
	'first-child',
	'last-child',
	'odd',
	'even',
];

 
const NOT_IN_CLASS = [ 'motion', 'customJs', 'shapes' ];

const isObject = ( value: unknown ): value is Values =>
	!! value && typeof value === 'object' && ! Array.isArray( value );

const clone = < T >( value: T ): T => JSON.parse( JSON.stringify( value ) );






export function usableName( name: string ): boolean {
	return (
		CLASS_NAME.test( name ) &&
		! RESERVED.includes( name ) &&
		! RESERVED_PREFIXES.some( ( prefix ) => name.startsWith( prefix ) )
	);
}






export function slugName( text: string ): string {
	let base = text
		.normalize( 'NFD' )
		.replace( /[̀-ͯ]/g, '' )
		.toLowerCase()
		.replace( /^\.+/, '' )
		.replace( /[^a-z0-9]+/g, '-' )
		.replace( /^-+|-+$/g, '' );
	if ( ! /^[a-z]/.test( base ) ) {
		base = base ? `classe-${ base }` : 'classe';
	}
	base = base.slice( 0, 50 ).replace( /-+$/, '' );
	return usableName( base ) ? base : `c-${ base }`.slice( 0, 50 );
}








export function freeName(
	wanted: string,
	classes: ClassMap,
	except = ''
): string {
	const base = slugName( wanted );
	const taken = new Set(
		Object.entries( classes )
			.filter( ( [ id ] ) => id !== except )
			.map( ( [ , each ] ) => each.name )
	);
	let name = base;
	for ( let i = 2; taken.has( name ); i++ ) {
		name = `${ base }-${ i }`;
	}
	return name;
}








export function nameError(
	name: string,
	classes: ClassMap,
	except = ''
): 'invalid' | 'taken' | null {
	if ( ! usableName( name ) ) {
		return 'invalid';
	}
	return Object.entries( classes ).some(
		( [ id, each ] ) => id !== except && each.name === name
	)
		? 'taken'
		: null;
}







export function newClassId(
	classes: ClassMap,
	random: () => number = Math.random
): string {
	const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
	let id = '';
	do {
		id = 'c_';
		for ( let i = 0; i < 8; i++ ) {
			id += chars[ Math.floor( random() * chars.length ) ];
		}
	} while ( id in classes );
	return id;
}








export function classStyleFrom( style: Values | undefined ): Values {
	const next: Values = clone( style ?? {} );
	for ( const key of NOT_IN_CLASS ) {
		delete next[ key ];
	}
	if ( isObject( next.background ) ) {
		delete next.background.video;
		delete next.background.slideshow;
		delete next.background.effect;
		if ( ! Object.keys( next.background ).length ) {
			delete next.background;
		}
	}
	if ( isObject( next.hover ) ) {
		delete next.hover.fill;
		delete next.hover.text;
		if ( ! Object.keys( next.hover ).length ) {
			delete next.hover;
		}
	}
	return next;
}







export function movedPaths( style: Values | undefined ): string[] {
	const moved = classStyleFrom( style );
	return Object.keys( moved ).flatMap( ( key ) => {
		const value = ( style ?? {} )[ key ];
		
		if (
			isObject( value ) &&
			isObject( moved[ key ] ) &&
			Object.keys( value ).length !==
				Object.keys( moved[ key ] as Values ).length
		) {
			return Object.keys( moved[ key ] as Values ).map(
				( sub ) => `style.${ key }.${ sub }`
			);
		}
		return [ `style.${ key }` ];
	} );
}










export function classFromNode(
	node: DocNode,
	wanted: string,
	classes: ClassMap,
	group?: string
): { id: string; value: GlobalClass } {
	const name = freeName( wanted, classes );
	return {
		id: newClassId( classes ),
		value: {
			name,
			label: wanted.trim() || undefined,
			...( group ? { group } : {} ),
			type: node.type,
			style: classStyleFrom( node.style ),
		},
	};
}








export function duplicateClass(
	classes: ClassMap,
	id: string
): { classes: ClassMap; id: string } {
	const original = classes[ id ];
	const copyId = newClassId( classes );
	const copy: GlobalClass = {
		...clone( original ),
		name: freeName( `${ original.name }-copia`, classes ),
		...( original.label ? { label: `${ original.label } (copia)` } : {} ),
	};
	delete copy.locked;
	const next: ClassMap = {};
	for ( const [ key, value ] of Object.entries( classes ) ) {
		next[ key ] = value;
		if ( key === id ) {
			next[ copyId ] = copy;
		}
	}
	return { classes: next, id: copyId };
}








export function moveClass(
	classes: ClassMap,
	id: string,
	delta: number
): ClassMap {
	const keys = Object.keys( classes );
	const from = keys.indexOf( id );
	const to = from + delta;
	if ( from < 0 || to < 0 || to >= keys.length ) {
		return classes;
	}
	keys.splice( to, 0, ...keys.splice( from, 1 ) );
	return Object.fromEntries( keys.map( ( key ) => [ key, classes[ key ] ] ) );
}







export function groupOrder( a: string, b: string ): number {
	if ( a === b ) {
		return 0;
	}
	if ( a === '' ) {
		return 1;
	}
	if ( b === '' ) {
		return -1;
	}
	return a.localeCompare( b );
}







export function nodesWithClass(
	document: ZzDocument | null | undefined,
	id: string
): string[] {
	const found: string[] = [];
	const walk = ( node: DocNode ) => {
		if ( node.classes?.includes( id ) ) {
			found.push( node.id );
		}
		node.children?.forEach( walk );
	};
	if ( document ) {
		walk( document.root );
	}
	return found;
}










export function classOfValue(
	node: DocNode,
	classes: ClassMap,
	path: string
): string | undefined {
	if ( getAt( node.style, path ) !== undefined ) {
		return undefined;
	}
	const ids = Object.keys( classes ).filter( ( id ) =>
		node.classes?.includes( id )
	);
	for ( const id of ids.reverse() ) {
		if ( getAt( classes[ id ].style, path ) !== undefined ) {
			return classes[ id ].name;
		}
	}
	return undefined;
}







function getAt( value: unknown, path: string ): unknown {
	let at = value;
	for ( const key of path.split( '.' ) ) {
		if ( ! isObject( at ) ) {
			return undefined;
		}
		at = at[ key ];
	}
	return at;
}









export function sameStyleGroups(
	document: ZzDocument | null | undefined,
	min = 3
): string[][] {
	const groups = new Map< string, string[] >();
	const walk = ( node: DocNode ) => {
		const style = classStyleFrom( node.style );
		delete style.visibility;
		if (
			node.type !== 'page' &&
			! node.classes?.length &&
			Object.keys( style ).length >= 2
		) {
			const key = `${ node.type }|${ stableJson( style ) }`;
			groups.set( key, [ ...( groups.get( key ) ?? [] ), node.id ] );
		}
		node.children?.forEach( walk );
	};
	if ( document ) {
		walk( document.root );
	}
	return Array.from( groups.values() )
		.filter( ( ids ) => ids.length >= min )
		.sort( ( a, b ) => b.length - a.length );
}






function stableJson( value: unknown ): string {
	if ( Array.isArray( value ) ) {
		return `[${ value.map( stableJson ).join( ',' ) }]`;
	}
	if ( isObject( value ) ) {
		return `{${ Object.keys( value )
			.sort()
			.map(
				( key ) =>
					`${ JSON.stringify( key ) }:${ stableJson( value[ key ] ) }`
			)
			.join( ',' ) }}`;
	}
	return JSON.stringify( value );
}







export function exportClasses(
	classes: ClassMap,
	variables: Record< string, unknown > = {}
): string {
	const used = JSON.stringify( classes ).match(
		/var\(--zz-v-([a-z][a-z0-9-]{0,39})\)/g
	);
	const keys = new Set(
		( used ?? [] ).map( ( ref ) => ref.slice( 11, -1 ) )
	);
	return JSON.stringify(
		{
			format: 'blubiq-classes',
			version: 1,
			classes,
			variables: Object.fromEntries(
				Object.entries( variables ).filter( ( [ key ] ) =>
					keys.has( key )
				)
			),
		},
		null,
		'\t'
	);
}











export function importClasses(
	classes: ClassMap,
	variables: Record< string, unknown >,
	text: string
): {
	classes: ClassMap;
	variables: Record< string, unknown >;
	added: number;
} {
	const data = JSON.parse( text ) as {
		format?: string;
		classes?: Record< string, GlobalClass >;
		variables?: Record< string, unknown >;
	};
	if ( data.format !== 'blubiq-classes' || ! isObject( data.classes ) ) {
		throw new Error( 'format' );
	}
	const next: ClassMap = { ...classes };
	let added = 0;
	for ( const each of Object.values( data.classes ) ) {
		if ( ! isObject( each ) || typeof each.name !== 'string' ) {
			continue;
		}
		const id = newClassId( next );
		next[ id ] = {
			...clone( each ),
			name: freeName( each.name, next ),
			style: isObject( each.style ) ? clone( each.style ) : {},
		};
		added++;
	}
	const nextVariables = { ...variables };
	for ( const [ key, value ] of Object.entries( data.variables ?? {} ) ) {
		if ( ! ( key in nextVariables ) ) {
			nextVariables[ key ] = clone( value );
		}
	}
	return { classes: next, variables: nextVariables, added };
}

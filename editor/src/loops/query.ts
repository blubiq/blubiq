



import { __ } from '../i18n';
import type { DocNode } from '../api/types';

export type LoopSource =
	| 'posts'
	| 'current'
	| 'related'
	| 'users'
	| 'terms'
	| 'field'
	| 'products'
	| 'events'
	| 'courses';

export interface TaxRule {
	taxonomy: string;
	terms?: number[];
	current?: boolean;
	operator?: 'IN' | 'NOT IN' | 'AND' | 'EXISTS' | 'NOT EXISTS';
	children?: boolean;
}

export interface MetaRule {
	key: string;
	compare?: string;
	type?: 'CHAR' | 'NUMERIC' | 'DECIMAL' | 'DATE' | 'DATETIME';
	value?: string | number;
	values?: ( string | number )[];
	dynamic?: 'today' | 'now' | 'currentUser' | 'currentPost' | 'currentAuthor';
	shift?: number;
	format?: 'Y-m-d' | 'Ymd' | 'timestamp';
}

export interface LoopQuery {
	source?: LoopSource;
	preset?: string;
	postTypes?: string[];
	taxQuery?: { relation?: 'AND' | 'OR'; rules?: TaxRule[] };
	metaQuery?: { relation?: 'AND' | 'OR'; rules?: MetaRule[] };
	date?: { after?: string; before?: string; column?: string };
	authors?: number[];
	authorCurrent?: boolean;
	parent?: number;
	parentCurrent?: boolean;
	include?: number[];
	exclude?: number[];
	excludeCurrent?: boolean;
	sticky?: 'ignore' | 'first' | 'only' | 'exclude';
	search?: string;
	relatedBy?: string[];
	events?: { scope?: 'upcoming' | 'past' | 'all' };
	roles?: string[];
	hasPosts?: boolean;
	taxonomy?: string;
	hideEmpty?: boolean;
	termParent?: number;
	field?: { provider?: string; key: string; from?: string; postId?: number };
	products?: {
		show?: string;
		categories?: number[];
		tags?: number[];
		inStock?: boolean;
		priceMin?: number;
		priceMax?: number;
	};
	orderBy?: string;
	orderKey?: string;
	order?: 'asc' | 'desc';
	perPage?: number;
	offset?: number;
	max?: number;
	pagination?: 'none' | 'numbers' | 'prevNext' | 'loadMore' | 'infinite';
	ajax?: boolean;
	loadMoreText?: string;
	emptyText?: string;
	emptySuggestions?: boolean;
	alternate?: { every: number; className?: string; template?: boolean };
}

export interface LoopPreset {
	id: string;
	label: string;
	description: string;
	query: LoopQuery;
}

 
export const DEFAULT_QUERY: LoopQuery = {
	source: 'posts',
	postTypes: [ 'post' ],
	perPage: 6,
};

 
const empty = ( value: unknown ): boolean =>
	value === undefined ||
	value === null ||
	value === '' ||
	( Array.isArray( value ) && value.length === 0 ) ||
	( typeof value === 'object' &&
		! Array.isArray( value ) &&
		Object.keys( value as object ).length === 0 );

 
export function cleanQuery< T >( value: T ): T {
	if ( Array.isArray( value ) ) {
		return value.map( ( one ) => cleanQuery( one ) ) as T;
	}
	if ( value && typeof value === 'object' ) {
		const out: Record< string, unknown > = {};
		for ( const [ key, one ] of Object.entries( value ) ) {
			const clean = cleanQuery( one );
			if ( ! empty( clean ) ) {
				out[ key ] = clean;
			}
		}
		return out as T;
	}
	return value;
}








export function setIn(
	query: LoopQuery,
	path: string,
	next: unknown
): LoopQuery {
	const keys = path.split( '.' );
	const copy: Record< string, unknown > = { ...query };
	let at = copy;
	keys.slice( 0, -1 ).forEach( ( key ) => {
		const inner = at[ key ];
		at[ key ] =
			inner && typeof inner === 'object' && ! Array.isArray( inner )
				? { ...( inner as object ) }
				: {};
		at = at[ key ] as Record< string, unknown >;
	} );
	at[ keys[ keys.length - 1 ] ] = next;
	return cleanQuery( copy ) as LoopQuery;
}

 
export function setSource( query: LoopQuery, source: LoopSource ): LoopQuery {
	const keep: ( keyof LoopQuery )[] = [
		'perPage',
		'offset',
		'max',
		'pagination',
		'ajax',
		'loadMoreText',
		'emptyText',
		'emptySuggestions',
		'alternate',
		'order',
	];
	const next: LoopQuery = { source };
	for ( const key of keep ) {
		if ( query[ key ] !== undefined ) {
			( next as Record< string, unknown > )[ key ] = query[ key ];
		}
	}
	if ( source === 'posts' ) {
		next.postTypes = [ 'post' ];
	}
	if ( source === 'terms' ) {
		next.taxonomy = 'category';
	}
	return next;
}

 
export function applyPreset( query: LoopQuery, preset: LoopPreset ): LoopQuery {
	return cleanQuery( {
		...preset.query,
		preset: preset.id,
		emptyText: query.emptyText,
		alternate: query.alternate,
	} );
}

 
export function parseIds( text: string ): number[] {
	return [
		...new Set(
			( text.match( /\d+/g ) ?? [] )
				.map( Number )
				.filter( ( id ) => id > 0 )
		),
	].slice( 0, 100 );
}

 
export function orderOptions(
	source: LoopSource
): { value: string; label: string }[] {
	if ( source === 'users' ) {
		return [
			{ value: 'name', label: __( 'Name', 'blubiq' ) },
			{ value: 'date', label: __( 'Registration date', 'blubiq' ) },
			{ value: 'postCount', label: __( 'Number of posts', 'blubiq' ) },
			{ value: 'metaValue', label: __( 'Field (text)', 'blubiq' ) },
			{ value: 'metaValueNum', label: __( 'Field (number)', 'blubiq' ) },
			{
				value: 'include',
				label: __( 'Order of the chosen IDs', 'blubiq' ),
			},
		];
	}
	if ( source === 'terms' ) {
		return [
			{ value: 'name', label: __( 'Name', 'blubiq' ) },
			{ value: 'count', label: __( 'Number of items', 'blubiq' ) },
			{
				value: 'menu_order',
				label: __( 'Custom order', 'blubiq' ),
			},
			{
				value: 'include',
				label: __( 'Order of the chosen IDs', 'blubiq' ),
			},
		];
	}
	if ( source === 'products' ) {
		return [
			{ value: 'date', label: __( 'What’s new', 'blubiq' ) },
			{ value: 'price', label: __( 'Price', 'blubiq' ) },
			{ value: 'popularity', label: __( 'Best sellers', 'blubiq' ) },
			{ value: 'rating', label: __( 'Most voted', 'blubiq' ) },
			{ value: 'title', label: __( 'Name', 'blubiq' ) },
			{
				value: 'menu_order',
				label: __( 'Custom order', 'blubiq' ),
			},
			{
				value: 'rand',
				label: __( 'Random (changes every day)', 'blubiq' ),
			},
		];
	}
	return [
		{ value: 'date', label: __( 'Date', 'blubiq' ) },
		{ value: 'modified', label: __( 'Last modified', 'blubiq' ) },
		{ value: 'title', label: __( 'Title', 'blubiq' ) },
		{ value: 'menu_order', label: __( 'Custom order', 'blubiq' ) },
		{ value: 'commentCount', label: __( 'Number of comments', 'blubiq' ) },
		{ value: 'metaValue', label: __( 'Field (text or date)', 'blubiq' ) },
		{ value: 'metaValueNum', label: __( 'Field (number)', 'blubiq' ) },
		{
			value: 'rand',
			label: __( 'Random (changes every day)', 'blubiq' ),
		},
		{ value: 'include', label: __( 'Order of the chosen IDs', 'blubiq' ) },
		{
			value: 'relevance',
			label: __( 'Relevance (with search)', 'blubiq' ),
		},
	];
}

 
export const isLoop = ( node: DocNode | undefined | null ): boolean =>
	!! node &&
	node.type === 'container' &&
	!! node.props?.query &&
	typeof node.props.query === 'object';









export function loopRoot( root: DocNode, id: string ): string | null {
	let found: string | null = null;
	const walk = ( node: DocNode, outer: string | null ): boolean => {
		const here = outer ?? ( isLoop( node ) ? node.id : null );
		if ( node.id === id ) {
			found = here;
			return true;
		}
		return ( node.children ?? [] ).some( ( child ) => walk( child, here ) );
	};
	walk( root, null );
	return found;
}

 
export function withLoops(
	root: DocNode | undefined,
	ids: string[]
): string[] {
	if ( ! root ) {
		return ids;
	}
	return [ ...new Set( ids.map( ( id ) => loopRoot( root, id ) ?? id ) ) ];
}

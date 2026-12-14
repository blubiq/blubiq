


import { __ } from '../i18n';

export interface QueryValue {
	source?: 'custom' | 'current';
	postType?: string;
	taxonomy?: string;
	terms?: number[];
	orderBy?: string;
	order?: 'asc' | 'desc';
	count?: number;
	offset?: number;
	excludeCurrent?: boolean;
	pagination?: boolean;
	 
	show?: string;
	of?: number;
	hideOutOfStock?: boolean;
	 
	facets?: boolean;
}

 
const PRODUCT_ONLY: ( keyof QueryValue )[] = [
	'show',
	'of',
	'hideOutOfStock',
	'facets',
];

 
const NOT_FOR_PRODUCTS: ( keyof QueryValue )[] = [ 'offset' ];

 
const PRODUCT_TAXONOMIES = [ 'product_cat', 'product_tag', 'product_brand' ];

 
export const RELATED_SHOWS = [ 'related', 'upsells', 'crossSells' ];





export const ORDERED_SHOWS = [ 'bestSelling', 'topRated' ];

export interface QueryType {
	name: string;
	label: string;
	taxonomies: { name: string; label: string; restBase: string }[];
}

 
export function filterTaxonomies( type: QueryType ): QueryType[ 'taxonomies' ] {
	return type.name === 'product'
		? type.taxonomies.filter( ( t ) =>
				PRODUCT_TAXONOMIES.includes( t.name )
			)
		: type.taxonomies;
}

 
export function orderOptions(
	products: boolean
): { value: string; label: string }[] {
	if ( products ) {
		return [
			{ value: 'date:desc', label: __( 'What’s new', 'blubiq' ) },
			{
				value: 'price:asc',
				label: __( 'Price: low to high', 'blubiq' ),
			},
			{
				value: 'price:desc',
				label: __( 'Price: high to low', 'blubiq' ),
			},
			{
				value: 'popularity:desc',
				label: __( 'Best sellers', 'blubiq' ),
			},
			{
				value: 'rating:desc',
				label: __( 'Most voted', 'blubiq' ),
			},
			{
				value: 'title:asc',
				label: __( 'Name (A-Z)', 'blubiq' ),
			},
			{
				value: 'menu_order:asc',
				label: __( 'Manual order', 'blubiq' ),
			},
			{ value: 'rand:desc', label: __( 'Random', 'blubiq' ) },
		];
	}
	return [
		{ value: 'date:desc', label: __( 'Newest', 'blubiq' ) },
		{ value: 'date:asc', label: __( 'Oldest', 'blubiq' ) },
		{
			value: 'modified:desc',
			label: __( 'Recently updated', 'blubiq' ),
		},
		{ value: 'title:asc', label: __( 'Title (A-Z)', 'blubiq' ) },
		{
			value: 'menu_order:asc',
			label: __( 'Manual order', 'blubiq' ),
		},
		{
			value: 'comment_count:desc',
			label: __( 'Most commented', 'blubiq' ),
		},
		{ value: 'rand:desc', label: __( 'Random', 'blubiq' ) },
	];
}

 
export function orderKey( query: QueryValue ): string {
	return `${ query.orderBy ?? 'date' }:${ query.order ?? 'desc' }`;
}





export function queryUpdate(
	current: QueryValue | undefined,
	key: keyof QueryValue,
	value: unknown
): QueryValue {
	const next: Record< string, unknown > = { ...( current ?? {} ) };
	if (
		value === undefined ||
		value === '' ||
		value === false ||
		( Array.isArray( value ) && ! value.length )
	) {
		delete next[ key ];
	} else {
		next[ key ] = value;
	}
	if ( key === 'postType' && value !== current?.postType ) {
		const products = value === 'product';
		delete next.taxonomy;
		delete next.terms;
		( products ? NOT_FOR_PRODUCTS : PRODUCT_ONLY ).forEach(
			( k ) => delete next[ k ]
		);
		
		if (
			! orderOptions( products ).some(
				( option ) => option.value === orderKey( next )
			)
		) {
			delete next.orderBy;
			delete next.order;
		}
	}
	
	if (
		key === 'show' &&
		( value === 'all' || ! RELATED_SHOWS.includes( String( value ) ) )
	) {
		if ( value === 'all' ) {
			delete next.show;
		}
		delete next.of;
	}
	if ( key === 'taxonomy' && value !== current?.taxonomy ) {
		delete next.terms;
	}
	
	if ( ORDERED_SHOWS.includes( String( next.show ) ) ) {
		delete next.orderBy;
		delete next.order;
	}
	return next as QueryValue;
}

 
export function queryOrder(
	current: QueryValue | undefined,
	choice: string
): QueryValue {
	const [ orderBy, order ] = choice.split( ':' );
	return queryUpdate(
		queryUpdate( current, 'orderBy', orderBy ),
		'order',
		order === 'asc' ? 'asc' : 'desc'
	);
}

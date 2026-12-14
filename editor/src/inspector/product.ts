


import { __, _n, sprintf } from '../i18n';

export type ProductRef = { source: 'current' } | { id: number };

 
export function productRef( value: unknown ): ProductRef {
	if ( value && typeof value === 'object' ) {
		const id = Number( ( value as { id?: unknown } ).id );
		if ( Number.isInteger( id ) && id > 0 ) {
			return { id };
		}
	}
	return { source: 'current' };
}

 
export type ProductMode = 'current' | 'chosen';

 
export type ProductFieldEvent =
	 
	| { type: 'mode'; mode: ProductMode }
	 
	| { type: 'pick'; id: number }
	 
	| { type: 'saved'; ref: ProductRef };







export function productFieldStep(
	choosing: boolean,
	event: ProductFieldEvent
): { choosing: boolean; save?: ProductRef } {
	switch ( event.type ) {
		case 'mode':
			return event.mode === 'current'
				? { choosing: false, save: { source: 'current' } }
				: { choosing: true };
		case 'pick':
			return {
				choosing: true,
				save: event.id > 0 ? { id: event.id } : { source: 'current' },
			};
		case 'saved':
			return { choosing: 'id' in event.ref ? false : choosing };
	}
}

 
export function productMode( ref: ProductRef, choosing: boolean ): ProductMode {
	return 'id' in ref || choosing ? 'chosen' : 'current';
}

 
export interface FoundProduct {
	id: number;
	name: string;
	sku?: string;
	 
	listed?: boolean;
}

 
export const MIN_SEARCH = 2;

 
export const SEARCH_DELAY = 300;






export function productSearchPath( search: string ): string | null {
	const text = search.trim();
	return text.length < MIN_SEARCH
		? null
		: `/blubiq/v1/commerce/products/pick?count=8&search=${ encodeURIComponent(
				text
			) }`;
}

 
export function productNamePath( id: number ): string {
	return `/blubiq/v1/commerce/products/pick?ids=${ id }&count=1`;
}

 
export function productName( items: FoundProduct[], id: number ): string {
	return (
		items.find( ( product ) => product.id === id )?.name ??
		sprintf(
			/* translators: %d: Product ID. */
			__( 'Product %d (not for sale)', 'blubiq' ),
			id
		)
	);
}





export function productUnknown( id: number ): string {
	return sprintf(
		/* translators: %d: Product ID. */
		__( 'Product %d', 'blubiq' ),
		id
	);
}

 
export function searchStatus( count: number | null ): string {
	if ( count === null ) {
		return '';
	}
	if ( ! count ) {
		return __( 'No products found', 'blubiq' );
	}
	return sprintf(
		/* translators: %d: Number of products found. */
		_n( '%d product found', '%d products found', count, 'blubiq' ),
		count
	);
}

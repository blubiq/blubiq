





import { useEffect, useState } from 'react';
import { area } from '../api/current';
import type { ImageRef, SeoPreviewImage } from './types';

 
export interface FeaturedImage {
	id: number;
	url: string;
}

const isRealUrl = ( url: string ): boolean =>
	url.trim() !== '' && ! url.startsWith( 'placeholder:' );





export function previewImage( value: unknown ): SeoPreviewImage | null {
	if ( typeof value === 'string' ) {
		return isRealUrl( value ) ? { url: value } : null;
	}
	if ( value && typeof value === 'object' ) {
		const url = ( value as { url?: unknown } ).url;
		return typeof url === 'string' && isRealUrl( url )
			? ( value as SeoPreviewImage )
			: null;
	}
	return null;
}







export function pageImageOf(
	featured: FeaturedImage | null | undefined,
	server: unknown,
	source?: string
): SeoPreviewImage | null {
	const fromServer = previewImage( server );
	if ( source === 'document' && fromServer ) {
		return fromServer;
	}
	return featured?.url && isRealUrl( featured.url )
		? { url: featured.url }
		: fromServer;
}

 
export const hasOwnImage = ( ref: ImageRef | null | undefined ): boolean =>
	!! ref && ( ( ref.id ?? 0 ) > 0 || !! previewImage( ref.url ) );










export function shownImage(
	ref: ImageRef | null | undefined,
	resolved: string | undefined,
	inherited: SeoPreviewImage | null | undefined
): SeoPreviewImage | null | undefined {
	if ( ! hasOwnImage( ref ) ) {
		return inherited;
	}
	if ( ( ref?.id ?? 0 ) > 0 ) {
		if ( resolved === undefined ) {
			return undefined;
		}
		return resolved ? { url: resolved } : inherited;
	}
	return previewImage( ref?.url ) ?? inherited;
}

 
export type PageImageSource = 'featured' | 'page' | 'none';

export const pageImageSource = (
	featured: FeaturedImage | null | undefined,
	pageImage: SeoPreviewImage | null,
	source?: string
): PageImageSource => {
	if ( source !== 'document' && featured?.url && isRealUrl( featured.url ) ) {
		return 'featured';
	}
	return pageImage ? 'page' : 'none';
};

const known = new Map< number, string >();
const pending = new Map< number, Promise< string > >();

 
export function rememberMedia( id: number, url: string ): void {
	if ( id > 0 && url ) {
		known.set( id, url );
	}
}

 
export function mediaUrl( id: number ): Promise< string > {
	const done = known.get( id );
	if ( done !== undefined ) {
		return Promise.resolve( done );
	}
	let request = pending.get( id );
	if ( ! request ) {
		request = Promise.resolve()
			.then( () => area( 'media' ).url( id ) )
			.then( ( url ) => {
				known.set( id, url );
				return url;
			} )
			
			.catch( () => '' )
			.finally( () => pending.delete( id ) );
		pending.set( id, request );
	}
	return request;
}

 
export function useMediaUrl( id: number | undefined ): string | undefined {
	const [ url, setUrl ] = useState< string | undefined >( () =>
		id ? known.get( id ) : ''
	);
	useEffect( () => {
		if ( ! id ) {
			setUrl( '' );
			return;
		}
		const cached = known.get( id );
		if ( cached !== undefined ) {
			setUrl( cached );
			return;
		}
		setUrl( undefined );
		let active = true;
		void mediaUrl( id ).then( ( next ) => {
			if ( active ) {
				setUrl( next );
			}
		} );
		return () => {
			active = false;
		};
	}, [ id ] );
	if ( ! id ) {
		return '';
	}
	return known.get( id ) ?? url;
}

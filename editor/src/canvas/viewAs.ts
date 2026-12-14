






import { useSyncExternalStore } from 'react';
import type { RenderNodesOptions, RenderViewAs } from '../api/types';

 
export const VIEW_AS_PARAM = 'blubiq-view-as';

 
export type ViewAs = '' | RenderViewAs;

export const VIEW_AS: ViewAs[] = [ '', 'visitor', 'user', 'member' ];








export function viewAsUrl( url: string, view: ViewAs ): string {
	
	if ( ! view && ! url.includes( `${ VIEW_AS_PARAM }=` ) ) {
		return url;
	}
	const hashAt = url.indexOf( '#' );
	const hash = hashAt >= 0 ? url.slice( hashAt ) : '';
	const rest = hashAt >= 0 ? url.slice( 0, hashAt ) : url;
	const queryAt = rest.indexOf( '?' );
	const base = queryAt >= 0 ? rest.slice( 0, queryAt ) : rest;
	const params = ( queryAt >= 0 ? rest.slice( queryAt + 1 ) : '' )
		.split( '&' )
		.filter(
			( part ) => part !== '' && part.split( '=' )[ 0 ] !== VIEW_AS_PARAM
		);
	if ( view ) {
		params.push( `${ VIEW_AS_PARAM }=${ view }` );
	}
	return `${ base }${ params.length ? `?${ params.join( '&' ) }` : '' }${ hash }`;
}

let current: ViewAs = '';
const listeners = new Set< () => void >();

 
export const getViewAs = (): ViewAs => current;

 
export function setViewAs( view: ViewAs ): void {
	const next = VIEW_AS.includes( view ) ? view : '';
	if ( next === current ) {
		return;
	}
	current = next;
	listeners.forEach( ( listener ) => listener() );
}

export function subscribeViewAs( listener: () => void ): () => void {
	listeners.add( listener );
	return () => {
		listeners.delete( listener );
	};
}

 
export const useViewAs = (): ViewAs =>
	useSyncExternalStore( subscribeViewAs, getViewAs );





export const viewAsRenderOptions = (): RenderNodesOptions =>
	current ? { viewAs: current } : {};







export const viewAsQuery = ( view: ViewAs | undefined = current ): string =>
	view && VIEW_AS.includes( view ) ? `?${ VIEW_AS_PARAM }=${ view }` : '';












import type { DocumentId } from './api/types';

export const PRESENCE_KEY = 'blubiq_editing';

export interface PresenceEditor {
	id: number;
	name: string;
	avatar: string;
	 
	since: string;
}

export interface Presence {
	 
	version: number;
	 
	editors: PresenceEditor[];
	 
	ai: { name: string; at: string; version: number } | null;
	 
	lockedBy: PresenceEditor | null;
}

const isObject = ( value: unknown ): value is Record< string, unknown > =>
	typeof value === 'object' && value !== null && ! Array.isArray( value );

 
const isEditor = ( editor: unknown ): editor is PresenceEditor =>
	isObject( editor ) &&
	typeof editor.id === 'number' &&
	typeof editor.name === 'string';

export function parsePresence( value: unknown ): Presence | null {
	if ( ! isObject( value ) || typeof value.version !== 'number' ) {
		return null;
	}
	const editors = Array.isArray( value.editors )
		? value.editors.filter( isEditor )
		: [];
	const ai =
		isObject( value.ai ) &&
		typeof value.ai.name === 'string' &&
		typeof value.ai.at === 'string'
			? {
					name: value.ai.name,
					at: value.ai.at,
					version: Number( value.ai.version ) || 0,
				}
			: null;
	return {
		version: value.version,
		editors,
		ai,
		lockedBy: isEditor( value.lockedBy ) ? value.lockedBy : null,
	};
}

 
export function restUrl(
	root: string,
	path: string,
	params: Record< string, string > = {}
): string {
	const url = new URL( root, 'http://localhost/' );
	const route = url.searchParams.get( 'rest_route' );
	if ( route !== null ) {
		url.searchParams.set(
			'rest_route',
			`${ route.replace( /\/$/, '' ) }/${ path }`
		);
	} else {
		url.pathname = `${ url.pathname.replace( /\/?$/, '/' ) }${ path }`;
	}
	for ( const [ key, value ] of Object.entries( params ) ) {
		url.searchParams.set( key, value );
	}
	return url.toString();
}





export function releaseUrl(
	postId: DocumentId,
	restRoot: string,
	nonce: string
): string {
	return restUrl( restRoot, `blubiq/v1/documents/${ postId }/release`, {
		_wpnonce: nonce,
	} );
}





export function checkpointUrl(
	postId: DocumentId,
	restRoot: string,
	nonce: string
): string {
	return restUrl( restRoot, `blubiq/v1/documents/${ postId }/checkpoint`, {
		_wpnonce: nonce,
	} );
}

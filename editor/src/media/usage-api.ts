




import { __ } from '../i18n';

 
export interface UsageIndexState {
	status: 'none' | 'running' | 'done';
	done: number;
	total: number;
	percent: number;
	finished: number;
}

 
export interface UsageItem {
	 
	id: number;
	title: string;
	type: string;
	typeLabel: string;
	status: string;
	statusLabel: string;
	contexts: string[];
	 
	where: string;
	editUrl: string;
	viewUrl: string;
	modified: number;
}

 
export interface UsageData {
	id: number;
	filename: string;
	items: UsageItem[];
	total: number;
	 
	badge: string;
	 
	more: boolean;
	index: UsageIndexState;
}

 
export interface UsagePost {
	id: number;
	title: string;
	typeLabel: string;
	statusLabel: string;
	media: number;
}

 
export interface MediaUsageConfig {
	restRoot: string;
	nonce: string;
	 
	canRebuild: boolean;
	 
	library: boolean;
	index: UsageIndexState;
}

declare global {
	interface Window {
		blubiqMediaUsage?: MediaUsageConfig;
	}
}








export async function request< T >(
	config: MediaUsageConfig,
	path: string,
	method: 'GET' | 'POST' = 'GET'
): Promise< T > {
	const root = config.restRoot.endsWith( '/' )
		? config.restRoot
		: config.restRoot + '/';
	let response: Response;
	try {
		response = await window.fetch( `${ root }blubiq/v1/${ path }`, {
			method,
			credentials: 'same-origin',
			headers: { 'X-WP-Nonce': config.nonce },
		} );
	} catch {
		throw new Error(
			__(
				'The server is not responding: check the connection and try again.',
				'blubiq'
			)
		);
	}
	const data = ( await response.json().catch( () => null ) ) as
		( T & { message?: string } ) | null;
	if ( ! response.ok || ! data ) {
		throw new Error(
			data?.message ||
				__( 'I couldn’t read the data: try again.', 'blubiq' )
		);
	}
	return data;
}

 
const cache = new Map< number, { at: number; data: Promise< UsageData > } >();

 
const TTL = 60_000;








export function getUsage(
	config: MediaUsageConfig,
	id: number,
	fresh = false
): Promise< UsageData > {
	const hit = cache.get( id );
	if ( hit && ! fresh && Date.now() - hit.at < TTL ) {
		return hit.data;
	}
	const data = request< UsageData >( config, `media/${ id }/usage` );
	cache.set( id, { at: Date.now(), data } );
	data.catch( () => cache.delete( id ) );
	return data;
}

 
export function forgetUsage(): void {
	cache.clear();
}







export async function getPosts(
	config: MediaUsageConfig,
	search: string
): Promise< UsagePost[] > {
	const data = await request< { items: UsagePost[] } >(
		config,
		`media/usage/posts?search=${ encodeURIComponent( search ) }`
	);
	return Array.isArray( data.items ) ? data.items : [];
}

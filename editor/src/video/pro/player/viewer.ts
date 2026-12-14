












import type {
	ProSettings,
	ViewerData,
	ViewerSource,
	ViewerToken,
} from './types';

const empty = (): ViewerData => ( {
	positions: {},
	watermark: '',
	sources: {},
	tokens: {},
} );

 
const TOKEN =
	/^v1\.\d{1,20}\.\d{1,20}\.[a-z0-9]{0,16}\.\d{9,12}\.[a-f0-9]{40}$/;






export function normalizeToken( raw: unknown ): ViewerToken | null {
	const value = ( raw ?? {} ) as Record< string, unknown >;
	if ( typeof value.token !== 'string' || ! TOKEN.test( value.token ) ) {
		return null;
	}
	const expires = Number( value.expires );
	return {
		token: value.token,
		expires: Number.isFinite( expires ) ? expires * 1000 : 0,
	};
}

 
const isUrl = ( value: unknown ): value is string =>
	typeof value === 'string' && /^(https?:\/\/|\/)/i.test( value );






export function normalizeSource( raw: unknown ): ViewerSource | null {
	const value = ( raw ?? {} ) as Record< string, unknown >;
	if ( ! isUrl( value.hls ) ) {
		return null;
	}
	const expires = Number( value.expires );
	return {
		hls: value.hls,
		thumbnails: isUrl( value.thumbnails ) ? value.thumbnails : '',
		subtitles: Array.isArray( value.subtitles )
			? value.subtitles.map( ( src ) => ( isUrl( src ) ? src : '' ) )
			: [],
		download: isUrl( value.download ) ? value.download : '',
		expires: Number.isFinite( expires ) ? expires * 1000 : 0,
	};
}









export function loggedIn( doc: Document = document ): boolean {
	return (
		!! doc.body?.classList.contains( 'logged-in' ) ||
		!! doc.getElementById( 'wpadminbar' )
	);
}









export function restUrl(
	root: string,
	path: string,
	params: Record< string, string > = {}
): string {
	const query = new URLSearchParams( params ).toString();
	const base = root + path;
	if ( ! query ) {
		return base;
	}
	return base + ( base.includes( '?' ) ? '&' : '?' ) + query;
}








export function batcher< T >(
	run: ( ids: number[] ) => Promise< T >,
	schedule: ( go: () => void ) => void = ( go ) => setTimeout( go, 0 )
): ( id: number ) => Promise< T > {
	let queue: { id: number; resolve: ( value: T ) => void }[] = [];
	return ( id ) =>
		new Promise< T >( ( resolve ) => {
			queue.push( { id, resolve } );
			if ( queue.length > 1 ) {
				return;
			}
			schedule( () => {
				const batch = queue;
				queue = [];
				const ids = Array.from( new Set( batch.map( ( b ) => b.id ) ) );
				run( ids ).then( ( value ) =>
					batch.forEach( ( b ) => b.resolve( value ) )
				);
			} );
		} );
}







export function normalizeViewer( raw: unknown ): ViewerData {
	const out = empty();
	const positions = ( raw as { positions?: unknown } )?.positions;
	if ( positions && typeof positions === 'object' ) {
		for ( const [ id, value ] of Object.entries( positions ) ) {
			const time = Number( ( value as { time?: unknown } )?.time );
			const at = Number( ( value as { at?: unknown } )?.at );
			if ( /^\d+$/.test( id ) && Number.isFinite( time ) && time > 0 ) {
				out.positions[ id ] = {
					time,
					at: Number.isFinite( at ) ? at * 1000 : 0,
				};
			}
		}
	}
	const watermark = ( raw as { watermark?: unknown } )?.watermark;
	
	out.watermark =
		typeof watermark === 'string'
			? watermark.replace( /\s+/g, ' ' ).trim().slice( 0, 120 )
			: '';
	const sources = ( raw as { sources?: unknown } )?.sources;
	if ( sources && typeof sources === 'object' ) {
		for ( const [ id, value ] of Object.entries( sources ) ) {
			const source = /^\d+$/.test( id ) ? normalizeSource( value ) : null;
			if ( source ) {
				out.sources[ id ] = source;
			}
		}
	}
	const tokens = ( raw as { tokens?: unknown } )?.tokens;
	if ( tokens && typeof tokens === 'object' ) {
		for ( const [ id, value ] of Object.entries( tokens ) ) {
			const token = /^\d+$/.test( id ) ? normalizeToken( value ) : null;
			if ( token ) {
				out.tokens[ id ] = token;
			}
		}
	}
	return out;
}

let nonce: Promise< string > | null = null;

 
export function getNonce( settings: ProSettings ): Promise< string > {
	nonce ??= fetch( settings.nonceUrl, { credentials: 'same-origin' } )
		.then( ( response ) => ( response.ok ? response.text() : '' ) )
		.then( ( text ) =>
			/^[0-9a-f]{10}$/i.test( text.trim() ) ? text.trim() : ''
		)
		.catch( () => '' );
	return nonce;
}

let load: ( ( id: number ) => Promise< ViewerData > ) | null = null;







export function loadViewer(
	settings: ProSettings,
	id: number
): Promise< ViewerData > {
	if ( ! loggedIn() ) {
		return Promise.resolve( empty() );
	}
	load ??= batcher( async ( ids ) => {
		try {
			const token = await getNonce( settings );
			if ( ! token ) {
				return empty();
			}
			const response = await fetch(
				restUrl( settings.rest, 'viewer', { ids: ids.join( ',' ) } ),
				{
					credentials: 'same-origin',
					headers: { 'X-WP-Nonce': token },
				}
			);
			return response.ok
				? normalizeViewer( await response.json() )
				: empty();
		} catch {
			return empty();
		}
	} );
	return load( id );
}









export function sendProgress(
	settings: ProSettings,
	id: number,
	time: number,
	done: boolean
): void {
	if ( ! loggedIn() ) {
		return;
	}
	getNonce( settings ).then( ( token ) => {
		if ( ! token ) {
			return;
		}
		fetch( restUrl( settings.rest, 'viewer/progress' ), {
			method: 'POST',
			credentials: 'same-origin',
			
			keepalive: true,
			headers: { 'X-WP-Nonce': token },
			body: new URLSearchParams( {
				id: String( id ),
				time: String( Math.max( 0, time ) ),
				done: done ? '1' : '0',
			} ),
		} ).catch( () => {} );
	} );
}

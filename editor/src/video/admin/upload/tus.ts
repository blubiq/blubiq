










 
const VERSION = '1.0.0';

 
export class TusError extends Error {
	readonly status: number;

	constructor( status: number ) {
		super( `TUS ${ status }` );
		this.status = status;
	}
}

export interface TusRequest {
	 
	done: Promise< number >;
	abort: () => void;
}






export function base64( text: string ): string {
	let binary = '';
	new TextEncoder()
		.encode( text )
		.forEach( ( byte ) => ( binary += String.fromCharCode( byte ) ) );
	return window.btoa( binary );
}






export function encodeMetadata( metadata: Record< string, string > ): string {
	return Object.entries( metadata )
		.filter( ( [ key ] ) => /^[A-Za-z0-9_-]+$/.test( key ) )
		.map( ( [ key, value ] ) => `${ key } ${ base64( value ) }` )
		.join( ',' );
}










function send(
	method: 'POST' | 'HEAD' | 'PATCH',
	url: string,
	headers: Record< string, string >,
	body: Blob | null = null,
	onProgress?: ( loaded: number ) => void
): { xhr: XMLHttpRequest; done: Promise< XMLHttpRequest > } {
	const xhr = new XMLHttpRequest();
	const done = new Promise< XMLHttpRequest >( ( resolve, reject ) => {
		xhr.open( method, url );
		xhr.setRequestHeader( 'Tus-Resumable', VERSION );
		Object.entries( headers ).forEach( ( [ name, value ] ) =>
			xhr.setRequestHeader( name, value )
		);
		if ( onProgress ) {
			xhr.upload.onprogress = ( event ) => onProgress( event.loaded );
		}
		xhr.onload = () =>
			xhr.status >= 200 && xhr.status < 300
				? resolve( xhr )
				: reject( new TusError( xhr.status ) );
		xhr.onerror = () => reject( new TusError( 0 ) );
		xhr.ontimeout = () => reject( new TusError( 0 ) );
		xhr.onabort = () => reject( new TusError( 0 ) );
		xhr.send( body );
	} );
	return { xhr, done };
}









export async function tusCreate(
	endpoint: string,
	headers: Record< string, string >,
	size: number,
	metadata: Record< string, string >
): Promise< string > {
	const { done } = send( 'POST', endpoint, {
		...headers,
		'Upload-Length': String( size ),
		'Upload-Metadata': encodeMetadata( metadata ),
	} );
	const xhr = await done;
	const location = xhr.getResponseHeader( 'Location' );
	if ( ! location ) {
		throw new TusError( xhr.status );
	}
	return new URL( location, endpoint ).toString();
}








export async function tusOffset(
	location: string,
	headers: Record< string, string >
): Promise< number | null > {
	try {
		const { done } = send( 'HEAD', location, {
			...headers,
			'Cache-Control': 'no-store',
		} );
		const xhr = await done;
		const header = xhr.getResponseHeader( 'Upload-Offset' );
		const offset = null === header ? NaN : Number( header );
		if ( ! Number.isFinite( offset ) || offset < 0 ) {
			throw new TusError( xhr.status );
		}
		return offset;
	} catch ( error ) {
		if (
			error instanceof TusError &&
			( 404 === error.status || 410 === error.status )
		) {
			return null;
		}
		throw error;
	}
}










export function tusPatch(
	location: string,
	headers: Record< string, string >,
	offset: number,
	chunk: Blob,
	onProgress: ( loaded: number ) => void
): TusRequest {
	const { xhr, done } = send(
		'PATCH',
		location,
		{
			...headers,
			'Upload-Offset': String( offset ),
			'Content-Type': 'application/offset+octet-stream',
		},
		chunk,
		onProgress
	);
	return {
		done: done.then( ( reply ) => {
			const header = reply.getResponseHeader( 'Upload-Offset' );
			const next = null === header ? NaN : Number( header );
			onProgress( chunk.size );
			
			return Number.isFinite( next ) && next > offset
				? next
				: offset + chunk.size;
		} ),
		abort: () => xhr.abort(),
	};
}

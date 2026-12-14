





 
export class PutError extends Error {
	readonly status: number;

	constructor( status: number ) {
		super( `PUT ${ status }` );
		this.status = status;
	}
}

export interface PutRequest {
	 
	done: Promise< string | null >;
	abort: () => void;
}








export function putPart(
	url: string,
	body: Blob,
	onProgress: ( loaded: number ) => void
): PutRequest {
	const xhr = new XMLHttpRequest();
	const done = new Promise< string | null >( ( resolve, reject ) => {
		xhr.open( 'PUT', url );
		xhr.upload.onprogress = ( event ) => onProgress( event.loaded );
		xhr.onload = () => {
			if ( xhr.status >= 200 && xhr.status < 300 ) {
				onProgress( body.size );
				resolve( xhr.getResponseHeader( 'ETag' ) );
				return;
			}
			reject( new PutError( xhr.status ) );
		};
		xhr.onerror = () => reject( new PutError( 0 ) );
		xhr.ontimeout = () => reject( new PutError( 0 ) );
		xhr.onabort = () => reject( new PutError( 0 ) );
		xhr.send( body );
	} );
	return { done, abort: () => xhr.abort() };
}







 
export interface Thumbnail {
	start: number;
	end: number;
	 
	url: string;
	x: number;
	y: number;
	 
	w: number;
	h: number;
}

 
export function parseVttTime( text: string ): number {
	const match = /^(?:(\d+):)?(\d{1,2}):(\d{1,2}(?:[.,]\d+)?)$/.exec(
		text.trim()
	);
	if ( ! match ) {
		return NaN;
	}
	return (
		Number( match[ 1 ] ?? 0 ) * 3600 +
		Number( match[ 2 ] ) * 60 +
		Number( match[ 3 ].replace( ',', '.' ) )
	);
}

 
export function parseThumbnailsVtt( text: string, base: string ): Thumbnail[] {
	const lines = text.replace( /\r\n?/g, '\n' ).split( '\n' );
	const out: Thumbnail[] = [];
	for ( let i = 0; i < lines.length; i++ ) {
		const arrow = lines[ i ].indexOf( '-->' );
		if ( arrow < 0 ) {
			continue;
		}
		const start = parseVttTime( lines[ i ].slice( 0, arrow ) );
		
		const end = parseVttTime(
			lines[ i ]
				.slice( arrow + 3 )
				.trim()
				.split( /\s+/ )[ 0 ] ?? ''
		);
		const payload = ( lines[ i + 1 ] ?? '' ).trim();
		if ( Number.isNaN( start ) || Number.isNaN( end ) || ! payload ) {
			continue;
		}
		let url: URL;
		try {
			url = new URL( payload, base );
		} catch {
			continue;
		}
		const box = /xywh=(?:pixel:)?(\d+),(\d+),(\d+),(\d+)/.exec( url.hash );
		url.hash = '';
		out.push( {
			start,
			end,
			url: url.href,
			x: box ? Number( box[ 1 ] ) : 0,
			y: box ? Number( box[ 2 ] ) : 0,
			w: box ? Number( box[ 3 ] ) : 0,
			h: box ? Number( box[ 4 ] ) : 0,
		} );
		i++;
	}
	return out.sort( ( a, b ) => a.start - b.start );
}

 
export function thumbnailAt(
	thumbs: Thumbnail[],
	time: number
): Thumbnail | null {
	let low = 0;
	let high = thumbs.length - 1;
	let found: Thumbnail | null = null;
	while ( low <= high ) {
		const mid = Math.floor( ( low + high ) / 2 );
		if ( thumbs[ mid ].start <= time ) {
			found = thumbs[ mid ];
			low = mid + 1;
		} else {
			high = mid - 1;
		}
	}
	
	return found;
}

const cache = new Map< string, Promise< Thumbnail[] > >();

 
export function loadThumbnails( src: string ): Promise< Thumbnail[] > {
	const url = new URL( src, document.baseURI ).href;
	let request = cache.get( url );
	if ( ! request ) {
		request = fetch( url )
			.then( ( response ) => {
				if ( ! response.ok ) {
					throw new Error( String( response.status ) );
				}
				return response.text();
			} )
			.then( ( text ) => parseThumbnailsVtt( text, url ) );
		
		request.catch( () => cache.delete( url ) );
		cache.set( url, request );
	}
	return request;
}

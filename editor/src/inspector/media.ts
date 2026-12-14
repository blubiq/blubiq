




import { currentApiOrNone } from '../api/current';
import { currentHostOrNone } from '../host/current';
import type { MediaItem } from '../host/types';

 
export type MediaSelection = Pick< MediaItem, 'id' | 'url' | 'alt' >;

const selection = ( { id, url, alt }: MediaItem ): MediaSelection => ( {
	id,
	url,
	alt,
} );








export async function chooseMedia(
	title: string,
	type = 'image'
): Promise< MediaSelection | null > {
	const host = currentHostOrNone();
	if ( ! host ) {
		return null;
	}
	const list = await host.pickMedia( {
		title,
		types: [ type ],
		multiple: false,
	} );
	return list?.[ 0 ] ? selection( list[ 0 ] ) : null;
}







export async function chooseMediaList(
	title: string
): Promise< MediaSelection[] | null > {
	const host = currentHostOrNone();
	if ( ! host ) {
		return null;
	}
	const list = await host.pickMedia( {
		title,
		types: [ 'image' ],
		multiple: true,
	} );
	return list ? list.map( selection ) : null;
}







export async function mediaUrl( id: number ): Promise< string | null > {
	const media = currentApiOrNone()?.media;
	if ( ! media ) {
		return null;
	}
	try {
		return ( await media.url( id ) ) || null;
	} catch {
		return null;
	}
}

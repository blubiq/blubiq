




import { __, _n, sprintf } from '../i18n';
import type { BqVideoEditorConfig } from '../config';
import { editorConfig } from '../config';

 
export interface FoundVideo {
	id: number;
	title: string;
	 
	poster: string;
	 
	duration: number;
	



	badge?: string;
}

 
export const SEARCH_DELAY = 300;

 
export const PAGE_SIZE = 20;

 
export function bqvideoConfig(
	config: BqVideoEditorConfig | null | undefined = typeof window ===
	'undefined'
		? null
		: editorConfig()?.bqvideo
): BqVideoEditorConfig | null {
	return config && config.rest ? config : null;
}

const route = ( rest: string ) => '/' + rest.replace( /^\/+|\/+$/g, '' );

 
export function videosPath( rest: string, search: string ): string {
	const query = new URLSearchParams( {
		status: 'ready',
		per_page: String( PAGE_SIZE ),
	} );
	const text = search.trim();
	if ( text ) {
		query.set( 'search', text );
	}
	return `${ route( rest ) }?${ query.toString() }`;
}

 
export function videoPath( rest: string, id: number ): string {
	return `${ route( rest ) }/${ Math.max( 0, Math.floor( id ) ) }`;
}

 
export function foundVideo( raw: unknown ): FoundVideo | null {
	if ( ! raw || typeof raw !== 'object' ) {
		return null;
	}
	const v = raw as Record< string, unknown >;
	const id = Number( v.id );
	if ( ! Number.isInteger( id ) || id <= 0 ) {
		return null;
	}
	const duration = Number( v.duration );
	
	const first = Array.isArray( v.badges ) ? v.badges[ 0 ] : null;
	const badge =
		first && typeof first === 'object'
			? String( ( first as { label?: unknown } ).label ?? '' ).trim()
			: '';
	return {
		...( badge ? { badge } : {} ),
		id,
		title:
			typeof v.title === 'string' && v.title.trim()
				? v.title
				: sprintf(
						/* translators: %d: Video ID. */
						__( 'Video %d', 'blubiq' ),
						id
					),
		poster: typeof v.poster === 'string' ? v.poster : '',
		duration: Number.isFinite( duration ) && duration > 0 ? duration : 0,
	};
}

 
export function foundVideos( raw: unknown ): FoundVideo[] {
	const items =
		raw && typeof raw === 'object'
			? ( raw as { items?: unknown } ).items
			: null;
	return Array.isArray( items )
		? items.map( foundVideo ).filter( ( v ): v is FoundVideo => v !== null )
		: [];
}







export function videosStatus( count: number | null, search: string ): string {
	if ( count === null ) {
		return '';
	}
	if ( ! count ) {
		return search.trim()
			? __( 'No ready video with this name', 'blubiq' )
			: __( 'No ready video in the bqVideo library', 'blubiq' );
	}
	return sprintf(
		/* translators: %d: Number of videos. */
		_n( '%d ready video', '%d ready videos', count, 'blubiq' ),
		count
	);
}






export function videosError( error: unknown ): string {
	const code =
		error && typeof error === 'object'
			? ( error as { code?: unknown } ).code
			: '';
	return code === 'rest_forbidden'
		? __(
				'To choose a bqVideo video you need permission to upload files.',
				'blubiq'
			)
		: __(
				'The bqVideo library isn’t responding. Try again shortly.',
				'blubiq'
			);
}

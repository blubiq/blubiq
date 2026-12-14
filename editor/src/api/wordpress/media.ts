



import apiFetch from '@wordpress/api-fetch';
import type { MediaApi } from '../types';

export const wpMediaApi: MediaApi = {
	url: async ( id ) =>
		(
			await apiFetch< { source_url?: string } >( {
				path: `/wp/v2/media/${ id }?_fields=source_url`,
			} )
		).source_url ?? '',
	upload: async ( file ) => {
		const body = new FormData();
		body.append( 'file', file );
		const saved = await apiFetch< {
			source_url: string;
			alt_text?: string;
			media_details?: { width?: number; height?: number };
		} >( { path: '/wp/v2/media', method: 'POST', body } );
		return {
			url: saved.source_url,
			alt: saved.alt_text ?? '',
			width: saved.media_details?.width,
			height: saved.media_details?.height,
		};
	},
	info: async ( id ) => {
		const found = await apiFetch< {
			source_url?: string;
			title?: { rendered?: string };
			media_details?: { file?: string };
		} >( { path: `/wp/v2/media/${ id }?context=view` } );
		const file = ( found.media_details?.file ?? found.source_url ?? '' )
			.split( '/' )
			.pop();
		const title = new DOMParser().parseFromString(
			found.title?.rendered ?? '',
			'text/html'
		).body.textContent;
		return {
			url: found.source_url ?? '',
			name: title?.trim() || file || '',
		};
	},
};

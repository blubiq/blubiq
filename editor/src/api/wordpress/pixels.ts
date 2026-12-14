


import { request } from './request';
import type {
	PagePixels,
	PagePixelsResponse,
	PixelStatsResponse,
} from '../../pixels/types';
import type { DocumentId } from '../types';

export const wpPixelsApi = {
	get: ( postId: DocumentId ) =>
		request< PagePixelsResponse >( `/documents/${ postId }/pixels` ),
	 
	save: ( postId: DocumentId, patch: Partial< PagePixels > ) =>
		request< PagePixelsResponse >( `/documents/${ postId }/pixels`, {
			method: 'POST',
			data: patch,
		} ),
	 
	stats: ( postId: DocumentId, nodes: string[], days = 30 ) =>
		request< PixelStatsResponse >(
			`/documents/${ postId }/pixels/stats?` +
				new URLSearchParams( {
					days: String( days ),
					nodes: nodes.join( ',' ),
				} ).toString()
		),
};

 
export type PixelsApi = typeof wpPixelsApi;

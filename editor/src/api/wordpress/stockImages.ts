



import apiFetch from '@wordpress/api-fetch';
import type { StockSearch } from '../../inspector/StockImages';
import type { MediaSelection } from '../../inspector/media';

export const wpStockImagesApi = {
	search: (
		provider: string,
		search: string,
		page: number,
		signal?: AbortSignal
	) =>
		apiFetch< StockSearch >( {
			path: `/blubiq/v1/stock-images?provider=${ encodeURIComponent(
				provider
			) }&search=${ encodeURIComponent( search ) }&page=${ page }`,
			signal,
		} ),
	 
	import: ( provider: string, id: string ) =>
		apiFetch< MediaSelection >( {
			path: '/blubiq/v1/stock-images/import',
			method: 'POST',
			data: { provider, id },
		} ),
};

 
export type StockImagesApi = typeof wpStockImagesApi;

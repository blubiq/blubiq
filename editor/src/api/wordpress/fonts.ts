



import apiFetch from '@wordpress/api-fetch';

export const wpFontsApi = {
	 
	installGoogle: ( family: string ) =>
		apiFetch< { css: string } >( {
			path: '/blubiq/v1/fonts/google',
			method: 'POST',
			data: { family },
		} ),
};

 
export type FontsApi = typeof wpFontsApi;

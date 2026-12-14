



import apiFetch from '@wordpress/api-fetch';
import { __ } from '../../i18n';
import { ApiError } from '../types';

interface WpErrorBody {
	code?: string;
	message?: string;
	data?: { status?: number } & Record< string, unknown >;
}

 
export async function request< T >(
	path: string,
	options: {
		method?: string;
		data?: unknown;
		 
		body?: BodyInit;
		signal?: AbortSignal;
	} = {}
): Promise< T > {
	try {
		return await apiFetch< T >( {
			path: `blubiq/v1${ path }`,
			...options,
		} );
	} catch ( error ) {
		const body = error as WpErrorBody;
		
		if ( ! body.code || body.code === 'fetch_error' ) {
			throw new ApiError(
				'blubiq_network',
				__( 'Network error: check your connection.', 'blubiq' ),
				0
			);
		}
		throw new ApiError(
			body.code,
			body.message ?? body.code,
			body.data?.status ?? 0,
			body.data ?? {}
		);
	}
}

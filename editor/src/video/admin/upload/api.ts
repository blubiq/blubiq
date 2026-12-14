



import apiFetch from '@wordpress/api-fetch';
import type {
	CompletedPart,
	SignedParts,
	UploadCreated,
	UploadParts,
	Video,
} from '../types';

const BASE = '/bqvideo/v1/uploads';

export const uploadApi = {
	create: ( data: {
		name: string;
		size: number;
		type: string;
		 
		duration: number;
	} ) => apiFetch< UploadCreated >( { path: BASE, method: 'POST', data } ),
	sign: ( id: number, parts: number[] ) =>
		apiFetch< SignedParts >( {
			path: `${ BASE }/${ id }/sign`,
			method: 'POST',
			data: { parts },
		} ),
	parts: ( id: number ) =>
		apiFetch< UploadParts >( { path: `${ BASE }/${ id }/parts` } ),
	complete: ( id: number, parts: CompletedPart[] ) =>
		apiFetch< Video >( {
			path: `${ BASE }/${ id }/complete`,
			method: 'POST',
			data: { parts },
		} ),
	abort: ( id: number ) =>
		apiFetch< { deleted: boolean } >( {
			path: `${ BASE }/${ id }`,
			method: 'DELETE',
		} ),
};






export const httpStatus = ( error: unknown ): number =>
	Number( ( error as { data?: { status?: unknown } } )?.data?.status ) || 0;

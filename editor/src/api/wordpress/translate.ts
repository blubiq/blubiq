



import apiFetch from '@wordpress/api-fetch';
import type { StringsResponse } from '../../translate/editor/api';
import type { DocumentId } from '../types';

const BASE = '/blubiq/v1/translate/posts';

export const wpTranslateApi = {
	strings: ( id: DocumentId ) =>
		apiFetch< StringsResponse >( { path: `${ BASE }/${ id }/strings` } ),
	saveStrings: ( id: DocumentId, texts: Record< string, string > ) =>
		apiFetch< StringsResponse & { saved: number } >( {
			path: `${ BASE }/${ id }/strings`,
			method: 'PUT',
			data: { texts },
		} ),
	create: ( id: DocumentId, language: string ) =>
		apiFetch< { postId: number; editUrl: string } >( {
			path: `${ BASE }/${ id }/translations`,
			method: 'POST',
			data: { language },
		} ),
	auto: ( id: DocumentId ) =>
		apiFetch< { postId: number; saved: number; chars: number } >( {
			path: `${ BASE }/${ id }/auto`,
			method: 'POST',
		} ),
	link: ( id: DocumentId, action: 'detach' | 'attach' ) =>
		apiFetch( { path: `${ BASE }/${ id }/${ action }`, method: 'POST' } ),
};

 
export type TranslateApi = typeof wpTranslateApi;

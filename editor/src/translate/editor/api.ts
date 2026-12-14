


import { area } from '../../api/current';
import type { TranslateApi } from '../../api/wordpress/translate';
import type { TranslationRow } from './types';

export type { TranslateApi };

export interface StringsResponse {
	postId: number;
	language: string;
	progress: { total: number; translated: number; stale: number } | null;
	strings: TranslationRow[];
}

 
export const translateEditorApi = area( 'translate' );







export const errorText = ( error: unknown, fallback: string ): string =>
	( error as { message?: string } )?.message || fallback;

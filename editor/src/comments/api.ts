



import apiFetch from '@wordpress/api-fetch';
import type {
	CommentSettings,
	Report,
	SettingsResponse,
	TrainResult,
	WordPressRules,
} from './types';

const base = '/blubiq/v1/comments';

export const commentsApi = {
	 
	save: (
		settings: CommentSettings,
		wordpress: WordPressRules,
		agreement = ''
	) =>
		apiFetch< SettingsResponse >( {
			path: `${ base }/settings`,
			method: 'POST',
			data: agreement
				? { settings, wordpress, agreement }
				: { settings, wordpress },
		} ),
	report: () => apiFetch< Report >( { path: `${ base }/antispam` } ),
	train: () =>
		apiFetch< TrainResult >( {
			path: `${ base }/antispam/train`,
			method: 'POST',
		} ),
	forget: () =>
		apiFetch< Report >( {
			path: `${ base }/antispam/forget`,
			method: 'POST',
		} ),
};

 
export function errorMessage( error: unknown, fallback: string ): string {
	const message = ( error as { message?: unknown } | null )?.message;
	return typeof message === 'string' && message ? message : fallback;
}

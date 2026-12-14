




import { request } from '../../api/client';
import type { ChatSettings, ChatState } from './types';

export const chatAdminApi = {
	get: () => request< ChatState >( '/chat/settings' ),
	 
	save: ( changes: Partial< ChatSettings > ) =>
		request< { state: ChatState; warnings: string[] } >( '/chat/settings', {
			method: 'POST',
			data: changes,
		} ),
	 
	preview: ( draft: Partial< ChatSettings >, signal?: AbortSignal ) =>
		request< { html: string } >( '/chat/preview', {
			method: 'POST',
			data: draft,
			signal,
		} ),
};

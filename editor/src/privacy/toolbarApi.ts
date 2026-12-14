




import apiFetch from '@wordpress/api-fetch';
import type { ToolbarSettings } from './types';

export interface ToolbarPreviewData {
	 
	html: string;
	 
	css: string;
	 
	tokens: string;
	 
	fonts: string;
}

export const toolbarApi = {
	preview: ( toolbar: ToolbarSettings ) =>
		apiFetch< ToolbarPreviewData >( {
			path: '/blubiq/v1/accessibility/preview',
			method: 'POST',
			data: { toolbar },
		} ),
};

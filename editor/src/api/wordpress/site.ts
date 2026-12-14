




import apiFetch from '@wordpress/api-fetch';
import type { SiteIdentity, SiteSettingsKey } from '../types';
import type { DesignUsage } from '../../classes/usage';

const IDENTITY =
	'/wp/v2/settings?_fields=title,description,site_logo,site_icon';

export const wpSiteApi = {
	 
	settings: < S >( key: SiteSettingsKey ) =>
		apiFetch< S >( { path: `/blubiq/v1/${ key }` } ),
	 
	saveSettings: < S >( key: SiteSettingsKey, patch: unknown ) =>
		apiFetch< S >( {
			path: `/blubiq/v1/${ key }`,
			method: 'POST',
			data: patch,
		} ),
	 
	identity: () => apiFetch< SiteIdentity >( { path: IDENTITY } ),
	saveIdentity: ( fields: SiteIdentity ) =>
		apiFetch< SiteIdentity >( {
			path: IDENTITY,
			method: 'POST',
			data: fields,
		} ),
	 
	scrollTopPreview: ( icon: string ) =>
		apiFetch< { preview?: string } >( {
			path: `/blubiq/v1/scroll-top?icon=${ encodeURIComponent( icon ) }`,
		} ),
	 
	backgroundPreview: ( effect: unknown ) =>
		apiFetch< { html: string } >( {
			path: '/blubiq/v1/design/background-preview',
			method: 'POST',
			data: { effect },
		} ),
	 
	designUsage: () =>
		apiFetch< DesignUsage >( { path: '/blubiq/v1/design/usage' } ),
	 
	tokensCss: ( tokens: unknown ) =>
		apiFetch< { css: string } >( {
			path: '/blubiq/v1/tokens/css',
			method: 'POST',
			data: { tokens },
		} ),
};

 
export type SiteApi = typeof wpSiteApi;






import '../api/wordpressPage';
import apiFetch from '@wordpress/api-fetch';
import { createRoot } from 'react-dom/client';
import { applyDarkTheme, readDarkTheme } from '../ui/controls';
import { PrivacyApp } from './PrivacyApp';
import type { PrivacyAdminConfig } from './types';

import '../ui/fonts.css';
import '../ui/theme.css';
import '../ui/controls.css';
import '../ui/loading.css';
import '../onboarding/onboarding.css';

import '../pixels/admin/pixels-admin.css';
import '../cache/admin/cache-ui.css';
import './privacy.css';

declare global {
	interface Window {
		blubiqPrivacyAdmin?: PrivacyAdminConfig;
	}
}

const root = document.getElementById( 'zz-privacy-root' );
const config = window.blubiqPrivacyAdmin;

if ( root && config ) {
	apiFetch.use( apiFetch.createRootURLMiddleware( config.restRoot ) );
	apiFetch.use( apiFetch.createNonceMiddleware( config.nonce ) );
	
	applyDarkTheme( readDarkTheme(), false );
	createRoot( root ).render( <PrivacyApp config={ config } /> );
}

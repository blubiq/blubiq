




import '../../api/wordpressPage';
import apiFetch from '@wordpress/api-fetch';
import { createRoot } from 'react-dom/client';
import { applyDarkTheme, readDarkTheme } from '../../ui/controls';
import { SecurityApp } from './App';
import type { SecurityAdminConfig } from './types';

import '../../ui/fonts.css';
import '../../ui/theme.css';
import '../../ui/controls.css';
import '../../ui/loading.css';
import '../../ui/tags.css';

import '../../pixels/admin/pixels-admin.css';
import '../../admin/tool-pages.css';
import '../../cache/admin/cache-ui.css';
import './security-admin.css';

declare global {
	interface Window {
		blubiqSecurityAdmin?: SecurityAdminConfig;
	}
}

const root = document.getElementById( 'zz-security-root' );
const config = window.blubiqSecurityAdmin;

if ( root && config ) {
	apiFetch.use( apiFetch.createRootURLMiddleware( config.restRoot ) );
	apiFetch.use( apiFetch.createNonceMiddleware( config.nonce ) );
	
	applyDarkTheme( readDarkTheme(), false );
	createRoot( root ).render( <SecurityApp config={ config } /> );
}

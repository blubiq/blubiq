




import '../../api/wordpressPage';
import apiFetch from '@wordpress/api-fetch';
import { createRoot } from 'react-dom/client';
import { applyDarkTheme, readDarkTheme } from '../../ui/controls';
import { CacheApp } from './CacheApp';
import type { CacheAdminConfig } from './types';

import '../../ui/fonts.css';
import '../../ui/theme.css';
import '../../ui/controls.css';
import '../../ui/loading.css';
import '../../ui/tags.css';
import '../../pixels/admin/pixels-admin.css';
import '../../admin/tool-pages.css';
import './cache-admin.css';
import './cache-ui.css';

declare global {
	interface Window {
		blubiqCacheAdmin?: CacheAdminConfig;
	}
}

const root = document.getElementById( 'zz-cache-root' );
const config = window.blubiqCacheAdmin;

if ( root && config ) {
	apiFetch.use( apiFetch.createRootURLMiddleware( config.restRoot ) );
	apiFetch.use( apiFetch.createNonceMiddleware( config.nonce ) );
	
	applyDarkTheme( readDarkTheme(), false );
	createRoot( root ).render( <CacheApp config={ config } /> );
}

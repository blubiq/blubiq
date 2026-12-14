






import '../api/wordpressPage';
import apiFetch from '@wordpress/api-fetch';
import { createRoot } from 'react-dom/client';
import type { AccessAdminConfig } from './api';
import { AccessApp } from './AccessApp';
import '../ui/controls.css';
import '../ui/loading.css';
import './access-admin.css';

declare global {
	interface Window {
		blubiqAccessAdmin?: AccessAdminConfig;
	}
}

const root = document.getElementById( 'zz-access-root' );
const config = window.blubiqAccessAdmin;

if ( root && config ) {
	apiFetch.use( apiFetch.createRootURLMiddleware( config.restRoot ) );
	apiFetch.use( apiFetch.createNonceMiddleware( config.nonce ) );
	createRoot( root ).render( <AccessApp config={ config } /> );
}

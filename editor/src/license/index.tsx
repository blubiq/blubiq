






import '../api/wordpressPage';
import apiFetch from '@wordpress/api-fetch';
import { createRoot } from 'react-dom/client';
import type { LicenseAdminConfig } from './api';
import { LicenseApp } from './LicenseApp';
import '../ui/loading.css';
import './license-admin.css';

declare global {
	interface Window {
		blubiqLicenseAdmin?: LicenseAdminConfig;
	}
}

const root = document.getElementById( 'zz-license-root' );
const config = window.blubiqLicenseAdmin;

if ( root && config ) {
	apiFetch.use( apiFetch.createRootURLMiddleware( config.restRoot ) );
	apiFetch.use( apiFetch.createNonceMiddleware( config.nonce ) );
	createRoot( root ).render( <LicenseApp initial={ config.state } /> );
}

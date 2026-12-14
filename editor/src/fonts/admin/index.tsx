










import '../../api/wordpressPage';
import apiFetch from '@wordpress/api-fetch';
import { createRoot } from 'react-dom/client';
import type { CustomAdminConfig } from '../../custom/admin/api';
import { CustomApp } from '../../custom/admin/CustomApp';
import type { FontsAdminConfig } from './api';
import '../../ui/controls.css';
import '../../ui/loading.css';
import './fonts-admin.css';

declare global {
	interface Window {
		blubiqFontsAdmin?: FontsAdminConfig;
		blubiqCustomAdmin?: CustomAdminConfig;
	}
}

const root = document.getElementById( 'zz-fonts-root' );
const config = window.blubiqFontsAdmin;

if ( root && config ) {
	apiFetch.use( apiFetch.createRootURLMiddleware( config.restRoot ) );
	apiFetch.use( apiFetch.createNonceMiddleware( config.nonce ) );
	
	root.addEventListener( 'keydown', ( event ) => {
		if (
			event.key === 'Enter' &&
			( event.target as HTMLElement | null )?.tagName === 'INPUT'
		) {
			event.preventDefault();
		}
	} );
	createRoot( root ).render(
		<CustomApp
			fonts={ config }
			config={
				window.blubiqCustomAdmin ?? {
					view: '',
					svgUpload: {
						enabled: false,
						allowed: false,
						settingsUrl: '',
					},
					canCode: false,
					links: { pixel: '', legal: '', forms: '' },
				}
			}
		/>
	);
}

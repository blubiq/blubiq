




import '../api/wordpressPage';
import apiFetch from '@wordpress/api-fetch';
import { createRoot } from 'react-dom/client';
import { applyDarkTheme, readDarkTheme } from '../ui/controls';
import { StatsApp } from './StatsApp';
import type { StatsAdminConfig } from './types';

import '../ui/fonts.css';
import '../ui/theme.css';
import '../ui/controls.css';
import '../ui/loading.css';
import './stats.css';

declare global {
	interface Window {
		blubiqStatsAdmin?: StatsAdminConfig & { privacyUrl: string };
	}
}

const root = document.getElementById( 'zz-stats-root' );
const config = window.blubiqStatsAdmin;

if ( root && config ) {
	apiFetch.use( apiFetch.createRootURLMiddleware( config.restRoot ) );
	apiFetch.use( apiFetch.createNonceMiddleware( config.nonce ) );
	
	applyDarkTheme( readDarkTheme(), false );
	createRoot( root ).render( <StatsApp config={ config } /> );
}

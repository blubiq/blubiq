



import apiFetch from '@wordpress/api-fetch';
import { createRoot } from 'react-dom/client';
import { applyDarkTheme, readDarkTheme } from '../ui/controls';
import { CommentsApp } from './CommentsApp';
import type { CommentsAdminConfig } from './types';

import '../ui/fonts.css';
import '../ui/theme.css';
import '../ui/controls.css';
import '../ui/loading.css';
import '../ui/motion.css';
import './comments-admin.css';

import '../ui/loader.css';

declare global {
	interface Window {
		blubiqCommentsAdmin?: CommentsAdminConfig;
	}
}

const root = document.getElementById( 'zz-comments-root' );
const config = window.blubiqCommentsAdmin;

if ( root && config ) {
	apiFetch.use( apiFetch.createRootURLMiddleware( config.restRoot ) );
	apiFetch.use( apiFetch.createNonceMiddleware( config.nonce ) );
	
	applyDarkTheme( readDarkTheme(), false );
	createRoot( root ).render( <CommentsApp config={ config } /> );
}

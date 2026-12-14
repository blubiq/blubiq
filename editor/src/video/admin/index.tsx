




import apiFetch from '@wordpress/api-fetch';
import { createRoot } from 'react-dom/client';
import { applyDarkTheme, readDarkTheme } from '../../ui/controls';
import { VideoApp } from './App';

import '../../ui/fonts.css';
import '../../ui/theme.css';
import '../../ui/controls.css';
import '../../ui/loading.css';
import '../../ui/motion.css';

import '../../pixels/admin/pixels-admin.css';
import '../../admin/tool-pages.css';

import '../../admin/switch.css';
import './admin.css';

const root = document.getElementById( 'bqvideo-root' );
const config = window.bqVideoAdmin;

if ( root && config ) {
	apiFetch.use( apiFetch.createRootURLMiddleware( config.restRoot ) );
	apiFetch.use( apiFetch.createNonceMiddleware( config.nonce ) );
	
	
	
	applyDarkTheme( readDarkTheme(), false );
	createRoot( root ).render( <VideoApp config={ config } /> );
}

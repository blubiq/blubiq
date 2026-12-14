




import '../../api/wordpressPage';
import apiFetch from '@wordpress/api-fetch';
import { createRoot } from 'react-dom/client';
import { applyDarkTheme, readDarkTheme } from '../../ui/controls';
import { FastBuilderApp } from './App';

import '../../ui/fonts.css';
import '../../ui/theme.css';
import '../../ui/controls.css';
import '../../ui/loading.css';
import '../../ui/motion.css';
import '../../ui/confirm.css';

import '../../pixels/admin/pixels-admin.css';
import '../../admin/tool-pages.css';
import './fast-builder.css';

const root = document.getElementById( 'zz-fastbuild-root' );
const config = window.blubiqFastBuilder;

if ( root && config ) {
	apiFetch.use( apiFetch.createRootURLMiddleware( config.restRoot ) );
	apiFetch.use( apiFetch.createNonceMiddleware( config.nonce ) );
	
	applyDarkTheme( readDarkTheme(), false );
	createRoot( root ).render( <FastBuilderApp config={ config } /> );
}

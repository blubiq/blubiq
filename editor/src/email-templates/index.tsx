




import apiFetch from '@wordpress/api-fetch';
import { createRoot } from 'react-dom/client';
import { applyDarkTheme, readDarkTheme } from '../ui/controls';
import { setNamespace } from './api';
import { EmailTemplatesApp } from './App';
import '../ui/fonts.css';
import '../ui/theme.css';
import '../ui/controls.css';
import '../ui/loading.css';
import '../ui/motion.css';
import '../ui/confirm.css';
import '../ui/prompt.css';
import '../ui/color-picker.css';
import '../pixels/admin/pixels-admin.css';
import '../admin/tool-pages.css';
import './email-templates.css';

const root = document.getElementById( 'zz-email-templates-root' );
const config = window.blubiqEmailTemplates;

if ( root && config ) {
	apiFetch.use( apiFetch.createRootURLMiddleware( config.restRoot ) );
	apiFetch.use( apiFetch.createNonceMiddleware( config.nonce ) );
	setNamespace( config.namespace );
	applyDarkTheme( readDarkTheme(), false );
	createRoot( root ).render( <EmailTemplatesApp config={ config } /> );
}






import '../../api/wordpressPage';
import apiFetch from '@wordpress/api-fetch';
import { createRoot } from 'react-dom/client';
import { applyDarkTheme, readDarkTheme } from '../../ui/controls';
import { BackupApp } from './App';

import '../../ui/fonts.css';
import '../../ui/theme.css';
import '../../ui/controls.css';
import '../../ui/loading.css';
import '../../ui/tags.css';

import '../../pixels/admin/pixels-admin.css';
import '../../admin/tool-pages.css';
import '../../cache/admin/cache-ui.css';

import '../../onboarding/onboarding.css';
import './backup-admin.css';

const root = document.getElementById( 'zz-backup-root' );
const config = window.blubiqBackupAdmin;

if ( root && config ) {
	apiFetch.use( apiFetch.createRootURLMiddleware( config.restRoot ) );
	apiFetch.use( apiFetch.createNonceMiddleware( config.nonce ) );
	
	applyDarkTheme( readDarkTheme(), false );
	createRoot( root ).render( <BackupApp config={ config } /> );
}






import '../../api/wordpressPage';
import apiFetch from '@wordpress/api-fetch';
import { createRoot } from 'react-dom/client';
import { applyDarkTheme, readDarkTheme } from '../../ui/controls';
import { ChatApp } from './ChatApp';
import type { ChatAdminConfig } from './types';

import '../../ui/fonts.css';
import '../../ui/theme.css';
import '../../ui/controls.css';
import '../../ui/loading.css';
import '../../ui/tags.css';

import '../../ui/motion.css';
import '../../pixels/admin/pixels-admin.css';
import '../../admin/tool-pages.css';
import '../../cache/admin/cache-ui.css';

import '../../../../runtime/src/styles/chat.css';
import './chat-admin.css';

declare global {
	interface Window {
		blubiqChatAdmin?: ChatAdminConfig;
	}
}

const root = document.getElementById( 'zz-chat-root' );
const config = window.blubiqChatAdmin;

if ( root && config ) {
	apiFetch.use( apiFetch.createRootURLMiddleware( config.restRoot ) );
	apiFetch.use( apiFetch.createNonceMiddleware( config.nonce ) );
	
	applyDarkTheme( readDarkTheme(), false );
	createRoot( root ).render( <ChatApp config={ config } /> );
}

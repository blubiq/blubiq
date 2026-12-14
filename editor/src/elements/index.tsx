







import '../api/wordpressPage';
import apiFetch from '@wordpress/api-fetch';
import { createRoot } from 'react-dom/client';
import type { ElementsAdminConfig } from './api';
import { ElementsApp } from './ElementsApp';
import '../ui/controls.css';
import '../ui/loading.css';
import './elements.css';

declare global {
	interface Window {
		blubiqElementsAdmin?: ElementsAdminConfig;
	}
}

const root = document.getElementById( 'zz-elements-root' );
const config = window.blubiqElementsAdmin;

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
	createRoot( root ).render( <ElementsApp /> );
}

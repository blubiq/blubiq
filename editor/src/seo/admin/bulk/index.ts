



import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { BulkSeoApp } from './BulkSeoApp';
import '../../../ui/controls.css';
import '../../../ui/loading.css';
import './bulk.css';






export function initBulkSeo( root: HTMLElement ): void {
	const box = root.querySelector< HTMLElement >( '#zz-seo-bulk-root' );
	if ( box ) {
		createRoot( box ).render( createElement( BulkSeoApp ) );
	}
}

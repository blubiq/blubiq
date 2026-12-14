




import { createApi } from './api/client';
import { getConfig } from './config';
import { mountEditor } from './host';
import { wordpressHost } from './host/wordpress';

const root = document.getElementById( 'zz-editor-root' );

if ( root ) {
	const config = getConfig();
	mountEditor( root, {
		api: createApi( config.restRoot, config.nonce ),
		config,
		host: wordpressHost( {
			restRoot: config.restRoot,
			nonce: config.nonce,
			exitUrl: config.exitUrl,
			previewUrl: config.previewUrl,
		} ),
	} );
}

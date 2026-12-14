

















import '../../api/wordpressPage';
import { initSeoSettings } from './settings';
import { initSeoImport } from './import';
import { initEntity } from './entity';
import { initShareInfo } from './share';
import { initBulkSeo } from './bulk';
import { initRobotsExtra } from './robots';

const start = () => {
	const root = document.querySelector< HTMLElement >( '.zz-seo-page' );
	if ( ! root ) {
		return;
	}
	initSeoSettings( root );
	initSeoImport( root );
	initEntity( root );
	initShareInfo( root );
	initBulkSeo( root );
	initRobotsExtra( root );
};

if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', start );
} else {
	start();
}

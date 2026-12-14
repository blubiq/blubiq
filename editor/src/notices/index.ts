






import { layoutNotice } from '../admin/noticeLayout';
import '../ui/fonts.css';
import './notices.css';

const THEME_KEY = 'blubiq:theme';

document
	.querySelectorAll< HTMLElement >( '#wpbody-content .zz-bq-notice' )
	.forEach( layoutNotice );

window.addEventListener( 'storage', ( event ) => {
	if ( event.key === THEME_KEY ) {
		document.documentElement.classList.toggle(
			'zz-bq-dark',
			event.newValue === 'dark'
		);
	}
} );

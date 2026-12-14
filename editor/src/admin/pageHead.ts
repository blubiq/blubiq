








import '../ui/motion.css';
import '../ui/bq-mark.css';
import '../ui/theme-switch.css';
import './switch.css';
import '../ui/page-notices.css';
import './page-head.css';
import '../ui/page-loading.css';
import {
	isDarkTheme,
	switchTheme,
	THEME_EVENT,
	THEME_ICONS,
	themeToggleLabel,
} from '../ui/theme';
import { fillIcons } from './icons';
import { layoutNotice } from './noticeLayout';
import { initPageSwitches } from './pageSwitch';

export { layoutNotice };






export function themeToggleButton(): HTMLButtonElement {
	const button = document.createElement( 'button' );
	button.type = 'button';
	button.className = 'zz-theme-toggle';
	button.innerHTML = THEME_ICONS;
	const label = () => {
		const text = themeToggleLabel( isDarkTheme() );
		button.setAttribute( 'aria-label', text );
		button.title = text;
	};
	label();
	button.addEventListener( 'click', () => switchTheme( ! isDarkTheme() ) );
	document.addEventListener( THEME_EVENT, label );
	return button;
}

 
const NOTICES = ':scope > :is(div.notice, div.updated, div.error)';






function initNotices( head: HTMLElement ): void {
	
	const own = ! document.body.classList.contains( 'zz-admin-screen' );
	const apply = () =>
		head.querySelectorAll< HTMLElement >( NOTICES ).forEach( ( notice ) => {
			if ( own ) {
				notice.classList.add( 'zz-page-notice' );
			}
			layoutNotice( notice );
		} );
	apply();
	
	new MutationObserver( apply ).observe( head, { childList: true } );
}







export function initPageHead( switches = true ): boolean {
	const head = document.querySelector< HTMLElement >(
		'#wpbody-content .zz-page-head'
	);
	if ( ! head ) {
		markPageReady();
		return false;
	}
	const tools = head.querySelector< HTMLElement >( '[data-zz-page-tools]' );
	if ( tools && ! tools.querySelector( '.zz-theme-toggle' ) ) {
		tools.append( themeToggleButton() );
	}
	fillIcons( head );
	initNotices( head );
	if ( switches ) {
		initPageSwitches();
	}
	markPageReady();
	return true;
}








export function markPageReady(): void {
	const done = () =>
		window.requestAnimationFrame( () =>
			window.requestAnimationFrame( () => {
				document.body.classList.remove( 'zz-preparing' );
				document.body.classList.add( 'zz-page-ready' );
			} )
		);
	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', done, { once: true } );
	} else {
		done();
	}
}

 
export function bootPageHead(): void {
	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', () => initPageHead() );
	} else {
		initPageHead();
	}
}

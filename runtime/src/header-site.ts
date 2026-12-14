


import { initHeader } from './header';

document
	.querySelectorAll< HTMLElement >( '[data-zz-header]' )
	.forEach( ( el ) => initHeader( el, window ) );

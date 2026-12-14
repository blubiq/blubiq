


import { startBackgroundEffects } from './bg-fx';
import { startBackgroundLoops } from './bg-video';
import { startCarousels } from './carousel';
import { createRuntime, type Runtime } from './runtime';
import { startVideos } from './video';



import './styles/elements.css';
import './styles/header.css';
import './styles/shop.css';

declare global {
	interface Window {
		blubiq?: Runtime;
		
		zenzero?: Runtime;
	}
}

if ( ! window.blubiq ) {
	const runtime = createRuntime();
	window.blubiq = runtime;
	
	window.zenzero = runtime;

	const ready = () => {
		runtime.mount();
		
		startBackgroundLoops( document );
		startBackgroundEffects( document );
		
		startCarousels( document );
		
		startVideos( document );
		
		if (
			new URLSearchParams( window.location.search ).has(
				'blubiq-editor'
			) &&
			typeof MutationObserver !== 'undefined'
		) {
			let queued = 0;
			new MutationObserver( () => {
				if ( ! queued ) {
					queued = window.requestAnimationFrame( () => {
						queued = 0;
						startBackgroundEffects( document );
						startBackgroundLoops( document );
						startCarousels( document );
					} );
				}
			} ).observe( document.body, { childList: true, subtree: true } );
		}
	};
	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', ready );
	} else {
		ready();
	}
}

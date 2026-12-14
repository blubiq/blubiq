




import {
	createSmoothScroll,
	type SmoothConfig,
	type SmoothScroll,
	type View,
} from './smooth-scroll';

declare global {
	interface Window {
		blubiqSmoothConfig?: SmoothConfig;
		blubiqScroll?: SmoothScroll;
	}
}

if ( window.blubiqSmoothConfig && ! window.blubiqScroll ) {
	window.blubiqScroll = createSmoothScroll(
		window as View,
		window.blubiqSmoothConfig
	);
}

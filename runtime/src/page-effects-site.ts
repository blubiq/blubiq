



import { legacyGlobal } from './legacy';
import { type EffectsConfig, startEffects } from './page-effects';
import './styles/page-effects.css';
import './styles/lightbox.css';
import './styles/page-transition.css';
import './styles/page-glow.css';

declare global {
	interface Window {
		blubiqEffectsConfig?: EffectsConfig;
	}
}

const config = legacyGlobal< typeof window.blubiqEffectsConfig >(
	window,
	'blubiqEffectsConfig'
);
if ( config ) {
	startEffects( window, config );
}

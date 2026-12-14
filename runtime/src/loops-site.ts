





import { legacyGlobal } from './legacy';
import './styles/loops.css';
import { type LoopsConfig, startLoops } from './loops';

declare global {
	interface Window {
		blubiqLoops?: LoopsConfig;
	}
}

const config = legacyGlobal< typeof window.blubiqLoops >(
	window,
	'blubiqLoops'
);
if ( config ) {
	startLoops( window, config );
}

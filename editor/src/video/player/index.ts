









import './player.css';
import { normalizeConfig, readConfig } from './config';
import { createPlayer } from './player';
import { createPluginHost } from './plugins';
import type {
	PlayerApi,
	PlayerConfig,
	PlayerContext,
	PlayerHandle,
} from './types';

const handles = new WeakMap< HTMLElement, PlayerHandle >();
const plugins = createPluginHost< PlayerContext >();

function mount( element: HTMLElement, config?: PlayerConfig ): PlayerHandle {
	const known = handles.get( element );
	if ( known ) {
		return known;
	}
	const settings = config ? normalizeConfig( config ) : readConfig( element );
	
	let video = element.querySelector< HTMLVideoElement >(
		'video.bqvideo-player__video'
	);
	const created = ! video;
	if ( ! video ) {
		video = document.createElement( 'video' );
		video.className = 'bqvideo-player__video';
		video.preload = 'none';
		video.crossOrigin = 'anonymous';
		video.setAttribute( 'playsinline', '' );
		if ( settings.poster ) {
			video.poster = settings.poster;
		}
		if ( settings.title ) {
			video.setAttribute( 'aria-label', settings.title );
		}
		element.prepend( video );
	}
	const player = createPlayer( element, video, settings );
	const handle: PlayerHandle = {
		element,
		video,
		destroy: () => {
			handles.delete( element );
			
			plugins.detach( player.context );
			player.destroy();
			if ( created ) {
				video?.remove();
			}
		},
	};
	handles.set( element, handle );
	plugins.attach( player.context );
	return handle;
}

function mountAll( root: ParentNode = document ): PlayerHandle[] {
	const out: PlayerHandle[] = [];
	root.querySelectorAll< HTMLElement >( '[data-bqvideo-player]' ).forEach(
		( element ) => {
			try {
				out.push( mount( element ) );
			} catch {
				
			}
		}
	);
	return out;
}

const PLAYER = '[data-bqvideo-player]';

 
function playersIn( node: Node ): HTMLElement[] {
	if ( ! ( node instanceof HTMLElement ) ) {
		return [];
	}
	return node.matches( PLAYER )
		? [ node ]
		: Array.from( node.querySelectorAll< HTMLElement >( PLAYER ) );
}







function watch(): void {
	if ( typeof MutationObserver === 'undefined' || ! document.body ) {
		return;
	}
	new MutationObserver( ( records ) => {
		for ( const record of records ) {
			record.removedNodes.forEach( ( node ) =>
				playersIn( node ).forEach( ( figure ) => {
					if ( ! figure.isConnected ) {
						handles.get( figure )?.destroy();
					}
				} )
			);
			record.addedNodes.forEach( ( node ) =>
				playersIn( node ).forEach( ( figure ) => {
					try {
						mount( figure );
					} catch {
						
					}
				} )
			);
		}
	} ).observe( document.body, { childList: true, subtree: true } );
}


const first = ! window.bqVideoPlayer;
const api: PlayerApi = window.bqVideoPlayer ?? {
	mount,
	mountAll,
	use: plugins.use,
};
window.bqVideoPlayer = api;

const start = () => {
	api.mountAll();
	if ( first ) {
		watch();
	}
};
if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', start, { once: true } );
} else {
	start();
}

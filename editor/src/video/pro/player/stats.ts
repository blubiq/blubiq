
























import type { PlayerPlugin } from '../../player/types';
import { mountHeat } from './heat';
import {
	advance,
	createTracker,
	deviceKind,
	drain,
	drainProgress,
	qualityLabel,
	seek,
	type Payload,
} from './stats-core';
import { rememberToken, tokenFor } from './tokens';
import type { ProSettings } from './types';
import { getNonce, loadViewer, loggedIn, restUrl } from './viewer';

 
const EVERY = 60000;

 
const MAX_STEP = 2;

 
function optedOut(): boolean {
	const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
	return nav.doNotTrack === '1' || nav.globalPrivacyControl === true;
}

 
function device(): Payload[ 'd' ] {
	const touch =
		navigator.maxTouchPoints > 0 ||
		window.matchMedia?.( '(pointer: coarse)' ).matches;
	return deviceKind( window.screen.width, window.screen.height, touch );
}








function beacon( url: string, payload: Payload ): void {
	const body = JSON.stringify( payload );
	try {
		if (
			navigator.sendBeacon?.(
				url,
				new Blob( [ body ], { type: 'text/plain' } )
			)
		) {
			return;
		}
	} catch {
		
	}
	fetch( url, {
		method: 'POST',
		body,
		keepalive: true,
		credentials: 'omit',
		headers: { 'Content-Type': 'text/plain' },
	} ).catch( () => {} );
}

export function statsPlugin( settings: ProSettings ): PlayerPlugin {
	return ( ctx ) => {
		const { config, video, figure, signal } = ctx;
		const stats = settings.stats;
		const course = !! config.course;
		if ( ( ! stats?.enabled && ! course ) || config.id <= 0 ) {
			return;
		}
		
		const unmountHeat = config.heat
			? mountHeat( figure, config.heat )
			: null;
		
		const analytics =
			!! stats?.enabled && ! ( stats.respectDnt && optedOut() );
		if ( ! analytics && ! course ) {
			return unmountHeat ?? undefined;
		}
		const tracker = createTracker();
		const base = { v: config.id, p: config.page ?? 0, d: device() };
		const collect = restUrl( settings.rest, 'stats/collect' );
		const logged = loggedIn();
		if ( logged ) {
			
			getNonce( settings );
		}
		
		const guarded = !! ( config.restricted || config.drm );
		let asking = false;
		 
		const viewerToken = () => {
			const known = config.token || tokenFor( config.id );
			if ( ! known && guarded && logged && ! asking ) {
				asking = true;
				loadViewer( settings, config.id ).then( ( data ) => {
					asking = false;
					rememberToken(
						config.id,
						data.tokens[ String( config.id ) ] ?? null
					);
				} );
			}
			return known;
		};
		if ( guarded ) {
			viewerToken();
		}
		let playing = false;
		let lastWall = 0;
		let lastMedia = 0;
		let waitStart = 0;

		const duration = () => ctx.duration() || config.duration;
		const quality = () =>
			qualityLabel(
				video.videoWidth,
				video.videoHeight,
				config.qualities
			);

		 
		const step = () => {
			if ( ! playing ) {
				return;
			}
			const now = performance.now();
			const wall = Math.min( MAX_STEP, ( now - lastWall ) / 1000 );
			lastWall = now;
			const time = video.currentTime;
			advance( tracker, lastMedia, time, wall, duration(), quality() );
			lastMedia = time;
		};

		const startWait = () => {
			if ( ! waitStart && ! video.seeking ) {
				waitStart = performance.now();
				tracker.pending.waits++;
			}
		};
		const endWait = () => {
			if ( waitStart ) {
				tracker.pending.waitMs += performance.now() - waitStart;
				waitStart = 0;
			}
		};

		const flush = () => {
			step();
			endWait();
			
			const t = guarded ? viewerToken() : '';
			const payload =
				! analytics || ( guarded && ! t )
					? null
					: drain( tracker, base );
			if ( payload ) {
				beacon( collect, t ? { ...payload, t } : payload );
			}
			const progress = logged ? drainProgress( tracker ) : null;
			if ( progress ) {
				getNonce( settings ).then( ( token ) => {
					if ( ! token ) {
						return;
					}
					fetch( restUrl( settings.rest, 'viewer/watch' ), {
						method: 'POST',
						credentials: 'same-origin',
						keepalive: true,
						headers: { 'X-WP-Nonce': token },
						body: new URLSearchParams( {
							id: String( config.id ),
							pieces: progress.pieces,
							seconds: String(
								Math.min( 300, progress.seconds )
							),
						} ),
					} ).catch( () => {} );
				} );
			}
		};

		const on = (
			target: EventTarget,
			type: string,
			listener: () => void
		) => target.addEventListener( type, listener, { signal } );

		on( video, 'playing', () => {
			endWait();
			playing = true;
			lastWall = performance.now();
			lastMedia = video.currentTime;
		} );
		on( video, 'timeupdate', step );
		on( video, 'waiting', () => {
			step();
			playing = false;
			startWait();
		} );
		on( video, 'pause', () => {
			step();
			playing = false;
			flush();
		} );
		on( video, 'seeking', () => {
			step();
			seek( tracker );
			lastMedia = video.currentTime;
			lastWall = performance.now();
		} );
		on( video, 'ended', () => {
			step();
			playing = false;
			flush();
		} );
		on( figure, 'bqvideo:error', () => {
			endWait();
			tracker.pending.errors++;
			flush();
		} );
		on( document, 'visibilitychange', () => {
			if ( document.visibilityState === 'hidden' ) {
				flush();
			}
		} );
		on( window, 'pagehide', flush );
		const timer = window.setInterval( () => {
			if ( playing ) {
				flush();
			}
		}, EVERY );
		signal.addEventListener( 'abort', () => window.clearInterval( timer ) );

		return () => {
			
			flush();
			window.clearInterval( timer );
			unmountHeat?.();
		};
	};
}

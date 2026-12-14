





















import { __ } from '../../../i18n';
import type { PlayerPlugin } from '../../player/types';
import {
	atLiveEdge,
	clockSkew,
	countdown,
	countdownClock,
	countdownText,
	liveEdge,
	liveInfo,
	pollDelay,
	type LiveInfo,
} from './live-core';

const STATES = [ 'is-live-scheduled', 'is-live-live', 'is-live-ended' ];






const readBox = ( box: HTMLElement ): LiveInfo | null =>
	liveInfo( {
		id: box.dataset.liveId,
		state: box.dataset.liveState,
		starts: box.dataset.liveStarts,
		now: box.dataset.liveNow,
		poll: box.dataset.livePoll,
		record: box.dataset.liveRecord,
		backend: box.dataset.liveBackend,
		status: box.dataset.liveStatus,
	} );

export function livePlugin(): PlayerPlugin {
	return ( ctx ) => {
		const { figure, layer, signal, video } = ctx;
		const box = figure.querySelector< HTMLElement >( '.bqvideo-live' );
		const first = box ? readBox( box ) : null;
		if ( ! box || ! first ) {
			return;
		}
		const doc = figure.ownerDocument;
		const cls = figure.classList;
		let info = first;
		let skew = 0;
		let poller = 0;
		let ticker = 0;
		let lastSpoken = '';
		let waitingEnd = false;
		let release: ( () => void ) | null = null;

		layer.append( box );
		const panel =
			box.querySelector< HTMLElement >( '.bqvideo-live__panel' ) ?? box;
		const status = box.querySelector< HTMLElement >(
			'.bqvideo-live__status'
		);

		
		const count = doc.createElement( 'p' );
		count.className = 'bqvideo-live__count';
		count.setAttribute( 'role', 'timer' );
		const clock = doc.createElement( 'span' );
		clock.setAttribute( 'aria-hidden', 'true' );
		const spoken = doc.createElement( 'span' );
		spoken.className = 'bqvideo-player__sr';
		count.append( clock, spoken );
		panel.insertBefore( count, status );

		
		const onair = doc.createElement( 'button' );
		onair.type = 'button';
		onair.className = 'bqvideo-live__onair';
		const dot = doc.createElement( 'span' );
		dot.className = 'bqvideo-live__dot';
		dot.setAttribute( 'aria-hidden', 'true' );
		const onairText = doc.createElement( 'span' );
		onair.append( dot, onairText );
		layer.append( onair );

		
		const again = doc.createElement( 'button' );
		again.type = 'button';
		again.className = 'bqvideo-live__again';
		again.hidden = true;
		panel.append( again );

		const now = () => ( Date.now() + skew ) / 1000;

		const paintCount = () => {
			const left = info.starts - now();
			if ( 'scheduled' !== info.state ) {
				return;
			}
			if ( left <= 0 ) {
				clock.textContent = '';
				spoken.textContent = '';
				count.hidden = true;
				if ( status ) {
					status.textContent = __(
						'The live stream is about to start.',
						'blubiq'
					);
				}
				return;
			}
			count.hidden = false;
			const parts = countdown( left );
			clock.textContent = countdownClock( parts );
			
			const sentence = countdownText( parts );
			if ( sentence !== lastSpoken ) {
				lastSpoken = sentence;
				spoken.textContent = sentence;
			}
		};

		const stopTicking = () => {
			window.clearInterval( ticker );
			ticker = 0;
		};
		const tick = () => {
			stopTicking();
			if ( 'scheduled' !== info.state || doc.hidden ) {
				return;
			}
			paintCount();
			ticker = window.setInterval( () => {
				paintCount();
				
				if ( info.starts - now() <= 0 && info.starts - now() > -1.5 ) {
					poll();
				}
			}, 1000 );
		};

		const paintEdge = () => {
			const behind = ! atLiveEdge( ctx.currentTime(), ctx.duration() );
			onair.classList.toggle( 'is-behind', behind );
			onairText.textContent = behind
				? __( 'Back to live', 'blubiq' )
				: __( 'Live', 'blubiq' );
		};

		const showEnded = () => {
			waitingEnd = false;
			cls.remove( ...STATES );
			cls.add( 'is-live-ended' );
			count.hidden = true;
			if ( status ) {
				status.textContent = __(
					'The live stream has ended.',
					'blubiq'
				);
			}
			if ( ! info.recorded ) {
				
				box.remove();
				onair.remove();
				ctx.block( __( 'The live stream has ended.', 'blubiq' ) );
				return;
			}
			again.hidden = false;
			again.textContent =
				'fly' === info.backend
					? __( 'Watch from the start', 'blubiq' )
					: __( 'Watch the recording', 'blubiq' );
		};

		const apply = ( next: LiveInfo, announce: boolean ) => {
			const before = info.state;
			info = next;
			if ( 'ended' === next.state ) {
				release?.();
				release = null;
				stopTicking();
				
				if ( ! video.paused && ! video.ended && next.recorded ) {
					waitingEnd = true;
					return;
				}
				showEnded();
				if ( announce && 'ended' !== before ) {
					ctx.announce(
						__( 'The live stream has ended.', 'blubiq' )
					);
				}
				return;
			}
			cls.remove( ...STATES );
			cls.add( `is-live-${ next.state }` );
			if ( 'live' === next.state ) {
				stopTicking();
				release?.();
				release = null;
				paintEdge();
				if ( announce && 'live' !== before ) {
					ctx.announce(
						__( 'The live stream has started.', 'blubiq' )
					);
				}
				return;
			}
			
			if ( ! release ) {
				ctx.hold(
					new Promise< void >( ( resolve ) => {
						release = resolve;
					} )
				);
			}
			tick();
		};

		const schedule = () => {
			window.clearTimeout( poller );
			const delay = pollDelay( info.poll, doc.hidden );
			if ( delay > 0 && info.status ) {
				poller = window.setTimeout( poll, delay );
			}
		};
		function poll() {
			window.clearTimeout( poller );
			if ( ! info.status || signal.aborted ) {
				return;
			}
			fetch( info.status, { credentials: 'omit', signal } )
				.then( ( response ) =>
					response.ok ? response.json() : null
				)
				.then( ( data: Record< string, unknown > | null ) => {
					const next = data
						? liveInfo( { ...data, status: info.status } )
						: null;
					if ( ! next || next.id !== info.id ) {
						return;
					}
					skew = clockSkew( next.now, Date.now() );
					if (
						next.state !== info.state ||
						next.recorded !== info.recorded
					) {
						apply( next, true );
					} else {
						info = next;
					}
				} )
				.catch( () => {
					
				} )
				.finally( () => {
					if ( ! signal.aborted ) {
						schedule();
					}
				} );
		}

		onair.addEventListener(
			'click',
			() => {
				ctx.seek( liveEdge( ctx.duration() ) );
				if ( video.paused ) {
					ctx.play();
				}
				paintEdge();
			},
			{ signal }
		);
		again.addEventListener(
			'click',
			() => {
				if ( 'stream' === info.backend ) {
					
					window.location.reload();
					return;
				}
				again.hidden = true;
				cls.remove( 'is-live-ended' );
				box.hidden = true;
				ctx.seek( 0 );
				ctx.play();
			},
			{ signal }
		);
		video.addEventListener(
			'timeupdate',
			() => 'live' === info.state && paintEdge(),
			{ signal }
		);
		video.addEventListener(
			'ended',
			() => {
				if ( waitingEnd || 'ended' === info.state ) {
					showEnded();
				} else if ( 'live' === info.state ) {
					
					poll();
				}
			},
			{ signal }
		);
		doc.addEventListener(
			'visibilitychange',
			() => {
				if ( doc.hidden ) {
					stopTicking();
					return;
				}
				tick();
				poll();
			},
			{ signal }
		);

		apply( first, false );
		
		if ( 'ended' !== first.state ) {
			poll();
		}

		return () => {
			stopTicking();
			window.clearTimeout( poller );
			onair.remove();
		};
	};
}

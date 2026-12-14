













import { __, sprintf } from '../../../i18n';
import { formatTime, spokenTime } from '../../player/format';
import { icon } from '../../player/icons';
import type { PlayerPlugin } from '../../player/types';
import {
	latest,
	progressAction,
	readStore,
	resumePoint,
	shouldSync,
	storageKey,
	toPoint,
	withPoint,
	type SavedPoint,
} from './resume-core';
import type { ProSettings } from './types';
import { loadViewer, loggedIn, sendProgress } from './viewer';

 
function storage(): Storage | null {
	try {
		return window.localStorage;
	} catch {
		return null;
	}
}

export function resumePlugin( settings: ProSettings ): PlayerPlugin {
	const key = storageKey( settings.site );
	const readLocal = () => {
		try {
			return readStore( storage()?.getItem( key ) ?? null );
		} catch {
			return {};
		}
	};
	const writeLocal = ( id: number, point: SavedPoint | null ) => {
		try {
			storage()?.setItem(
				key,
				JSON.stringify( withPoint( readLocal(), id, point ) )
			);
		} catch {
			
		}
	};

	return ( ctx ) => {
		const { config, figure, layer, signal } = ctx;
		if (
			! settings.resume.enabled ||
			config.id <= 0 ||
			! config.controls ||
			config.autoplay ||
			config.loop ||
			
			figure.classList.contains( 'is-live' )
		) {
			return;
		}
		const id = config.id;
		const cls = figure.classList;
		const server = loggedIn();
		let started = false;
		let box: HTMLElement | null = null;
		let resumeText: HTMLElement | null = null;
		let offered = -1;
		let lastSync = 0;
		let lastSent = -1;

		const duration = () => ctx.duration() || config.duration;
		const valid = ( saved: SavedPoint | null ) =>
			saved
				? resumePoint(
						saved.time,
						duration(),
						config.start,
						config.end
					)
				: null;

		const clear = () => {
			box?.remove();
			box = null;
			resumeText = null;
			cls.remove( 'has-bqvideo-resume' );
		};

		const button = ( names: string, label: string, svg: string ) => {
			const node = document.createElement( 'button' );
			node.type = 'button';
			node.className = `bqvideo-pro-resume__button ${ names }`.trim();
			
			node.innerHTML = svg;
			const text = document.createElement( 'span' );
			text.textContent = label;
			node.append( text );
			box?.append( node );
			return { node, text };
		};

		const choose = ( time: number ) => {
			started = true;
			clear();
			ctx.seek( time );
			ctx.play();
		};

		 
		const ask = ( time: number ) => {
			
			const label = sprintf(
				/* translators: %s: Time, e.g. 3:24. */
				__( 'Resume from %s', 'blubiq' ),
				formatTime( time )
			);
			if ( resumeText ) {
				resumeText.textContent = label;
				return;
			}
			box = document.createElement( 'div' );
			box.className = 'bqvideo-pro-resume';
			box.setAttribute( 'role', 'group' );
			box.setAttribute( 'aria-label', __( 'Resume watching', 'blubiq' ) );
			const primary = button( 'is-primary', label, icon( 'play' ) );
			resumeText = primary.text;
			primary.node.addEventListener( 'click', () => choose( offered ), {
				signal,
			} );
			button(
				'',
				__( 'From the start', 'blubiq' ),
				icon( 'replay' )
			).node.addEventListener( 'click', () => choose( config.start ), {
				signal,
			} );
			layer.append( box );
			cls.add( 'has-bqvideo-resume' );
			ctx.announce(
				sprintf(
					/* translators: %s: Spoken time. */
					__(
						'You have already watched part of this video: you can resume from %s or start over.',
						'blubiq'
					),
					spokenTime( time )
				)
			);
		};

		 
		const auto = ( time: number ) => {
			ctx.seek( time );
			if ( ! box ) {
				box = document.createElement( 'div' );
				box.className = 'bqvideo-pro-resume is-note';
				layer.append( box );
			}
			box.textContent = sprintf(
				/* translators: %s: Time, e.g. 3:24. */
				__( 'Resumes from %s', 'blubiq' ),
				formatTime( time )
			);
		};

		
		const moved = () => {
			const at = ctx.currentTime();
			return (
				Math.abs( at - config.start ) > 0.5 &&
				( offered < 0 || Math.abs( at - offered ) > 0.5 )
			);
		};

		const offer = ( saved: SavedPoint | null ) => {
			const time = valid( saved );
			if (
				time === null ||
				time === offered ||
				started ||
				! cls.contains( 'is-fresh' ) ||
				moved()
			) {
				return;
			}
			offered = time;
			if ( settings.resume.mode === 'auto' ) {
				auto( time );
			} else {
				ask( time );
			}
		};

		 
		const save = ( force: boolean, done = false ) => {
			if ( ! started ) {
				return;
			}
			const time = ctx.currentTime();
			const action = done
				? 'forget'
				: progressAction( time, duration(), config.start, config.end );
			if ( action === 'skip' ) {
				return;
			}
			const now = Date.now();
			writeLocal( id, action === 'save' ? { time, at: now } : null );
			if ( ! server ) {
				return;
			}
			const sent = action === 'save' ? Math.round( time * 10 ) / 10 : 0;
			if (
				sent === lastSent ||
				( action === 'save' && ! shouldSync( lastSync, now, force ) )
			) {
				return;
			}
			lastSync = now;
			lastSent = sent;
			sendProgress( settings, id, sent, action === 'forget' );
		};

		const on = ( type: string, listener: () => void ) =>
			figure.addEventListener( type, listener, { signal } );
		on( 'bqvideo:play', () => {
			started = true;
			clear();
		} );
		on( 'bqvideo:timeupdate', () => save( false ) );
		on( 'bqvideo:pause', () => save( true ) );
		on( 'bqvideo:ended', () => save( true, true ) );
		window.addEventListener( 'pagehide', () => save( true ), { signal } );

		
		let best = toPoint( readLocal()[ String( id ) ] );
		offer( best );
		loadViewer( settings, id ).then( ( data ) => {
			if ( signal.aborted ) {
				return;
			}
			const next = latest(
				best,
				toPoint( data.positions[ String( id ) ] )
			);
			if ( next !== best ) {
				best = next;
				offer( best );
			}
		} );

		return () => {
			
			save( true );
			clear();
		};
	};
}

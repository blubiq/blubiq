












import type { PlayerPlugin } from '../../player/types';
import type { ProSettings } from './types';
import { loadViewer, loggedIn } from './viewer';
import {
	FADE,
	MOVE_EVERY,
	nextSpot,
	opacityFor,
	scaleFor,
	spotStyle,
	type Spot,
} from './watermark-core';

const reducedMotion = () =>
	typeof matchMedia === 'function' &&
	matchMedia( '(prefers-reduced-motion: reduce)' ).matches;

export function watermarkPlugin( settings: ProSettings ): PlayerPlugin {
	return ( ctx ) => {
		const look = settings.watermark;
		
		
		if (
			! look?.enabled ||
			! ctx.config.controls ||
			( look.restricted && ! ctx.config.restricted ) ||
			! loggedIn()
		) {
			return;
		}
		let mark: HTMLElement | null = null;
		let spot: Spot = nextSpot( Math.random );
		let timer = 0;
		let swap = 0;

		const place = () => {
			if ( mark ) {
				Object.assign( mark.style, spotStyle( spot ) );
			}
		};

		loadViewer( settings, ctx.config.id ).then( ( data ) => {
			if ( ctx.signal.aborted || ! data.watermark ) {
				return;
			}
			mark = document.createElement( 'div' );
			mark.className = 'bqvideo-pro-watermark';
			mark.setAttribute( 'aria-hidden', 'true' );
			mark.textContent = data.watermark;
			mark.style.setProperty(
				'--bqvideo-watermark-opacity',
				String( opacityFor( look.opacity ) )
			);
			mark.style.setProperty(
				'--bqvideo-watermark-scale',
				String( scaleFor( look.size ) )
			);
			place();
			
			ctx.layer.prepend( mark );
			if ( reducedMotion() ) {
				return;
			}
			timer = window.setInterval( () => {
				if ( ! mark || document.hidden ) {
					return;
				}
				mark.classList.add( 'is-moving' );
				swap = window.setTimeout( () => {
					spot = nextSpot( Math.random, spot );
					place();
					mark?.classList.remove( 'is-moving' );
				}, FADE );
			}, MOVE_EVERY );
		} );

		return () => {
			window.clearInterval( timer );
			window.clearTimeout( swap );
			mark?.remove();
			mark = null;
		};
	};
}














import { __ } from '../../../i18n';
import type { PlayerPlugin } from '../../player/types';
import type { ProSettings } from './types';
import { rememberToken } from './tokens';
import { loadViewer } from './viewer';

 
const EARLY = 10 * 60 * 1000;

 
const MIN_WAIT = 60 * 1000;







export function refreshIn( expires: number, now: number ): number {
	if ( ! expires ) {
		return 0;
	}
	return Math.max( MIN_WAIT, expires - now - EARLY );
}

export function accessPlugin( settings: ProSettings ): PlayerPlugin {
	return ( ctx ) => {
		if ( ctx.config.access !== 'viewer' ) {
			return;
		}
		let timer = 0;
		const id = String( ctx.config.id );
		const apply = ( first: boolean ) =>
			loadViewer( settings, ctx.config.id ).then( ( data ) => {
				if ( ctx.signal.aborted ) {
					return;
				}
				rememberToken( ctx.config.id, data.tokens[ id ] ?? null );
				const source = data.sources[ id ];
				if ( ! source ) {
					
					if ( first ) {
						ctx.block(
							ctx.config.lockedMessage ||
								__( 'You can’t watch this video.', 'blubiq' )
						);
					}
					return;
				}
				ctx.setSource( source );
				const wait = refreshIn( source.expires, Date.now() );
				if ( wait > 0 ) {
					window.clearTimeout( timer );
					timer = window.setTimeout(
						() => void apply( false ),
						wait
					);
				}
			} );
		ctx.hold( apply( true ) );
		return () => window.clearTimeout( timer );
	};
}

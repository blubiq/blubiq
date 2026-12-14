


import { __, sprintf } from '../../i18n';
import type { VideoStatus } from './types';






export function formatDuration( seconds: number ): string {
	const total = Math.max( 0, Math.round( seconds ) );
	const hours = Math.floor( total / 3600 );
	const minutes = Math.floor( ( total % 3600 ) / 60 );
	const rest = total % 60;
	const pad = ( value: number ) => String( value ).padStart( 2, '0' );
	return hours > 0
		? `${ hours }:${ pad( minutes ) }:${ pad( rest ) }`
		: `${ minutes }:${ pad( rest ) }`;
}






export function formatGigabytes( bytes: number ): string {
	const gb = Math.max( 0, bytes ) / 1e9;
	const number = ( value: number ) =>
		value.toLocaleString( undefined, {
			minimumFractionDigits: 2,
			maximumFractionDigits: 2,
		} );
	if ( gb > 0 && gb < 0.01 ) {
		/* translators: %s: 0.01 in the language's format. */
		return sprintf( __( '< %s GB', 'blubiq' ), number( 0.01 ) );
	}
	/* translators: %s: Size in gigabytes. */
	return sprintf( __( '%s GB', 'blubiq' ), number( gb ) );
}






const oneDecimal = ( value: number ) =>
	value.toLocaleString( undefined, {
		minimumFractionDigits: 1,
		maximumFractionDigits: 1,
	} );






export function formatMegabytes( bytes: number ): string {
	/* translators: %s: Size in megabytes. */
	return sprintf( __( '%s MB', 'blubiq' ), oneDecimal( bytes / 1e6 ) );
}






export function formatSpeed( bytesPerSecond: number ): string {
	return sprintf(
		/* translators: %s: Megabytes per second. */
		__( '%s MB/s', 'blubiq' ),
		oneDecimal( bytesPerSecond / 1e6 )
	);
}






export function formatRemaining( seconds: number ): string {
	const total = Math.max( 1, Math.ceil( seconds ) );
	if ( total < 60 ) {
		/* translators: %d: Seconds. */
		return sprintf( __( 'about %d s left', 'blubiq' ), total );
	}
	const minutes = Math.ceil( total / 60 );
	if ( minutes < 60 ) {
		/* translators: %d: Minutes. */
		return sprintf( __( 'about %d min left', 'blubiq' ), minutes );
	}
	return sprintf(
		/* translators: 1: Hours, 2: Minutes. */
		__( 'about %1$d h %2$d min left', 'blubiq' ),
		Math.floor( minutes / 60 ),
		minutes % 60
	);
}






export function statusTone( status: VideoStatus ): 'ok' | 'warn' | 'error' {
	if ( 'ready' === status ) {
		return 'ok';
	}
	return 'error' === status ? 'error' : 'warn';
}

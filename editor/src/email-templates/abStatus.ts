



import { __ } from '../i18n';
import type { AbTestSummary } from './types';

 
export const percent = ( rate: number ): string =>
	`${ ( Math.round( rate * 1000 ) / 10 ).toLocaleString() }%`;

 
export function abStatusLabel( status: AbTestSummary[ 'status' ] ): string {
	if ( status === 'running' ) {
		return __( 'Running', 'blubiq' );
	}
	return status === 'stopped'
		? __( 'Still', 'blubiq' )
		: __( 'To turn on', 'blubiq' );
}

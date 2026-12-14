



import { useEffect, useState } from 'react';
import { __, sprintf } from '../../i18n';
import { confirmMessage, type ConfirmOptions } from '../../ui/confirm';
import { errorText } from '../../pixels/admin/ui';
import type { SaveResult } from '../../pixels/admin/types';
import { cacheApi } from './api';
import type { CacheState } from './types';
import { uiLocale } from '../../ui/locale';







export function useDraft< T >(
	initial: T,
	onDirty: ( dirty: boolean ) => void
) {
	const [ draft, setDraft ] = useState( initial );
	useEffect( () => setDraft( initial ), [ initial ] );
	const dirty = JSON.stringify( draft ) !== JSON.stringify( initial );
	useEffect( () => onDirty( dirty ), [ dirty, onDirty ] );
	return [ draft, setDraft, dirty ] as const;
}








export function useSave(
	onState: ( state: CacheState ) => void,
	okText: string
) {
	const [ busy, setBusy ] = useState( false );
	const [ result, setResult ] = useState< SaveResult | null >( null );
	const save = async ( changes: Record< string, unknown > ) => {
		setBusy( true );
		setResult( null );
		try {
			const response = await cacheApi.save( changes );
			onState( response.state );
			setResult( {
				status: response.warnings.length ? 'warning' : 'success',
				messages: [ okText, ...response.warnings ],
			} );
			return response.state;
		} catch ( error ) {
			setResult( { status: 'error', messages: [ errorText( error ) ] } );
			return null;
		} finally {
			setBusy( false );
		}
	};
	return { busy, result, save, setResult };
}




export function useAction() {
	const [ busy, setBusy ] = useState( '' );
	const [ result, setResult ] = useState< SaveResult | null >( null );
	const run = async < T, >(
		key: string,
		action: () => Promise< T >,
		ok: ( value: T ) => string
	): Promise< T | null > => {
		setBusy( key );
		setResult( null );
		try {
			const value = await action();
			setResult( { status: 'success', messages: [ ok( value ) ] } );
			return value;
		} catch ( error ) {
			setResult( { status: 'error', messages: [ errorText( error ) ] } );
			return null;
		} finally {
			setBusy( '' );
		}
	};
	return { busy, result, run, setResult };
}

 
export const BATCHES = [ 3, 5, 10, 20 ];

 
export const lines = ( values: string[] ): string => values.join( '\n' );






export const fromLines = ( text: string ): string[] =>
	text
		.split( /[\r\n]+/ )
		.map( ( line ) => line.trim() )
		.filter( Boolean );








export const whole = ( text: string, min: number, max: number ): number =>
	Math.max( min, Math.min( max, parseInt( text, 10 ) || min ) );

const locale = (): string => uiLocale();






export const number = ( value: number ): string =>
	new Intl.NumberFormat( locale() ).format( value );






export const duration = ( ms: number ): string =>
	ms >= 1000
		? sprintf(
				/* translators: %s: Seconds. */
				__( '%s s', 'blubiq' ),
				new Intl.NumberFormat( locale(), {
					maximumFractionDigits: 1,
				} ).format( ms / 1000 )
			)
		: sprintf(
				/* translators: %s: Milliseconds. */
				__( '%s ms', 'blubiq' ),
				number( ms )
			);








export function change( before: number, after: number ): number {
	if ( before <= 0 ) {
		return 0;
	}
	const percent = Math.round( ( ( after - before ) / before ) * 100 );
	return after > 0 ? Math.max( -99, percent ) : percent;
}






export function bytes( value: number ): string {
	const units = [ 'B', 'KB', 'MB', 'GB' ];
	let size = value;
	let unit = 0;
	while ( size >= 1024 && unit < units.length - 1 ) {
		size /= 1024;
		unit++;
	}
	return `${ new Intl.NumberFormat( locale(), {
		maximumFractionDigits: unit > 1 ? 1 : 0,
	} ).format( size ) } ${ units[ unit ] }`;
}






export function ago( time: number ): string {
	if ( ! time ) {
		return __( 'never', 'blubiq' );
	}
	const seconds = Math.round( time - Date.now() / 1000 );
	const format = new Intl.RelativeTimeFormat( locale(), { numeric: 'auto' } );
	const steps: [ number, Intl.RelativeTimeFormatUnit ][] = [
		[ 60, 'second' ],
		[ 3600, 'minute' ],
		[ 86400, 'hour' ],
		[ 86400 * 30, 'day' ],
		[ 86400 * 365, 'month' ],
	];
	let divisor = 1;
	for ( const [ limit, unit ] of steps ) {
		if ( Math.abs( seconds ) < limit ) {
			return format.format( Math.round( seconds / divisor ), unit );
		}
		divisor = limit;
	}
	return format.format( Math.round( seconds / ( 86400 * 365 ) ), 'year' );
}






export const dateTime = ( time: number ): string =>
	new Intl.DateTimeFormat( locale(), {
		dateStyle: 'medium',
		timeStyle: 'short',
	} ).format( new Date( time * 1000 ) );







export const hitRate = ( hits: number, stored: number ): number =>
	hits + stored > 0 ? Math.round( ( hits / ( hits + stored ) ) * 100 ) : 0;









export const ask = (
	message: string,
	options: Partial< ConfirmOptions > = {}
): Promise< boolean > => confirmMessage( message, options );

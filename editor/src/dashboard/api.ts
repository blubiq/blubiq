





import apiFetch from '@wordpress/api-fetch';
import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from './parts';
import type { Bulletins, Overview, SecurityOverview } from './types';

export const dashboardApi = {
	bulletins: () =>
		apiFetch< Bulletins >( { path: '/blubiq/v1/dashboard/bulletins' } ),
	readBulletin: ( id: string ) =>
		apiFetch< Bulletins >( {
			path: '/blubiq/v1/dashboard/bulletins/read',
			method: 'POST',
			data: { id },
		} ),
	overview: () =>
		apiFetch< Overview >( { path: '/blubiq/v1/dashboard/overview' } ),
	security: () =>
		apiFetch< SecurityOverview >( {
			path: '/blubiq/v1/dashboard/security',
		} ),
};









export function useRemote< T >(
	load: () => Promise< T >,
	key: string
): {
	data: T | null;
	loading: boolean;
	error: string;
	retry: () => Promise< unknown >;
} {
	const [ data, setData ] = useState< T | null >( null );
	const [ loading, setLoading ] = useState( true );
	const [ error, setError ] = useState( '' );
	const loadRef = useRef( load );
	loadRef.current = load;
	const current = useRef( 0 );

	const run = useCallback( () => {
		const id = ++current.current;
		setLoading( true );
		return loadRef
			.current()
			.then( ( next ) => {
				if ( id === current.current ) {
					setData( next );
					setError( '' );
				}
			} )
			.catch( ( reason: unknown ) => {
				if ( id === current.current ) {
					setError( errorMessage( reason ) );
				}
			} )
			.finally( () => {
				if ( id === current.current ) {
					setLoading( false );
				}
			} );
	}, [] );

	useEffect( () => {
		run();
	}, [ key, run ] );

	return { data, loading, error, retry: run };
}

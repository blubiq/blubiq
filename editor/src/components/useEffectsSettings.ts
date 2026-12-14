





import { useEffect, useState } from 'react';
import { area } from '../api/current';
import { __ } from '../i18n';

type Settings = Record< string, Record< string, unknown > >;

let loading: Promise< Settings > | null = null;






export function useEffectsSettings(): [ Settings | null, string | null ] {
	const [ settings, setSettings ] = useState< Settings | null >( null );
	const [ error, setError ] = useState< string | null >( null );
	useEffect( () => {
		let alive = true;
		loading ??= Promise.resolve()
			.then( () =>
				area( 'site' ).settings< { settings: Settings } >( 'effects' )
			)
			.then( ( response ) => response.settings );
		loading
			.then( ( loaded ) => alive && setSettings( loaded ) )
			.catch( ( e ) => {
				loading = null;
				if ( alive ) {
					setError(
						( e as { message?: string } )?.message ||
							__( 'Network error: try again.', 'blubiq' )
					);
				}
			} );
		return () => {
			alive = false;
		};
	}, [] );
	return [ settings, error ];
}

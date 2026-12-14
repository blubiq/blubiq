







import { useEffect, useRef } from 'react';
import { area } from '../api/current';

 
const WAIT = 250;

export function useThemeCss(): {
	 
	preview: ( tokens: unknown, onCss: ( css: string ) => void ) => void;
	 
	cancel: () => void;
} {
	const timer = useRef< ReturnType< typeof setTimeout > >( undefined );
	const round = useRef( 0 );
	useEffect( () => () => clearTimeout( timer.current ), [] );
	const cancel = () => {
		clearTimeout( timer.current );
		round.current++;
	};
	const preview = ( tokens: unknown, onCss: ( css: string ) => void ) => {
		clearTimeout( timer.current );
		const mine = ++round.current;
		timer.current = setTimeout( () => {
			Promise.resolve()
				.then( () => area( 'site' ).tokensCss( tokens ) )
				.then( ( result ) => {
					if ( mine === round.current ) {
						onCss( result.css );
					}
				} )
				
				.catch( () => undefined );
		}, WAIT );
	};
	return { preview, cancel };
}

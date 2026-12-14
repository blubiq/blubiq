





import { useEffect } from 'react';

 
const STYLE_ID = 'zz-fonts-admin-faces';






const SERVER_STYLE_ID = 'blubiq-custom-fonts-inline-css';







export function useFontFaces( css: string | undefined, kitUrls: string[] ) {
	useEffect( () => {
		if ( css === undefined ) {
			return;
		}
		let style = document.getElementById( STYLE_ID );
		if ( ! style ) {
			style = document.createElement( 'style' );
			style.id = STYLE_ID;
			document.head.append( style );
		}
		style.textContent = css;
		document.getElementById( SERVER_STYLE_ID )?.remove();
	}, [ css ] );

	const key = kitUrls.join( '\n' );
	useEffect( () => {
		
		const present = Array.from(
			document.querySelectorAll< HTMLLinkElement >(
				'link[rel="stylesheet"]'
			),
			( link ) => link.href
		);
		for ( const url of key ? key.split( '\n' ) : [] ) {
			if ( ! present.includes( url ) ) {
				const link = document.createElement( 'link' );
				link.rel = 'stylesheet';
				link.href = url;
				document.head.append( link );
			}
		}
	}, [ key ] );
}

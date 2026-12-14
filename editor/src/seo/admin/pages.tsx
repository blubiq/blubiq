







import { createElement, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { __ } from '../../i18n';
import { PagePicker, type SitePage } from '../../ui/PagePicker';

 
function parse< T >( text: string | undefined, fallback: T ): T {
	try {
		return text ? ( JSON.parse( text ) as T ) : fallback;
	} catch {
		return fallback;
	}
}






export function pageIds( pages: SitePage[] ): string {
	return pages
		.map( ( page ) => page.id )
		.filter( ( id ) => id > 0 )
		.join( ', ' );
}











function Field( {
	input,
	id,
	start,
	max,
	label,
}: {
	input: HTMLInputElement;
	id: string;
	start: SitePage[];
	max: number;
	label: string;
} ) {
	const [ pages, setPages ] = useState( start );
	return (
		<PagePicker
			id={ id }
			hideLabel
			label={ label }
			
			accept={ ( page ) => page.id > 0 }
			max={ max }
			value={ pages }
			onChange={ ( next ) => {
				setPages( next );
				input.value = pageIds( next );
				
				input.dispatchEvent( new Event( 'input', { bubbles: true } ) );
				input.dispatchEvent( new Event( 'change', { bubbles: true } ) );
			} }
		/>
	);
}






export function initPagePicker( root: HTMLElement ): void {
	root.querySelectorAll< HTMLElement >( '[data-zz-seo-pages]' ).forEach(
		( box ) => {
			const input =
				box.querySelector< HTMLInputElement >( 'input[name]' );
			if ( ! input ) {
				return;
			}
			const id = input.id;
			input.removeAttribute( 'id' );
			input.type = 'hidden';
			const host = document.createElement( 'div' );
			box.append( host );
			createRoot( host ).render(
				createElement( Field, {
					input,
					id,
					start: parse< SitePage[] >( box.dataset.zzSeoPages, [] ),
					max: Number( box.dataset.max ) || 50,
					label: box.dataset.label || __( 'More pages', 'blubiq' ),
				} )
			);
		}
	);
}

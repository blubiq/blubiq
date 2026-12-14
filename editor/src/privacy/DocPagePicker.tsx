






import { useMemo } from 'react';
import { __ } from '../i18n';
import { PagePicker, type SitePage } from '../ui/PagePicker';

 
const pageKey = ( id: number ): string => `#page-${ id }`;











export function DocPagePicker( {
	label,
	hideLabel = false,
	pageId,
	pages,
	onPick,
}: {
	label: string;
	hideLabel?: boolean;
	pageId: number;
	pages: Array< { id: number; title: string } >;
	onPick: ( id: number | null ) => void;
} ) {
	const list = useMemo< SitePage[] >(
		() =>
			pages.map( ( page ) => ( {
				id: page.id,
				title: page.title,
				url: pageKey( page.id ),
				type: __( 'Page', 'blubiq' ),
			} ) ),
		[ pages ]
	);
	const current = list.find( ( page ) => page.id === pageId );
	return (
		<PagePicker
			label={ label }
			hideLabel={ hideLabel }
			max={ 1 }
			pages={ list }
			placeholder={ __( 'Search for an existing page…', 'blubiq' ) }
			value={ pageId && current ? [ current ] : [] }
			onChange={ ( next ) => {
				const picked = next.find( ( page ) => page.id !== pageId );
				if ( picked ) {
					onPick( picked.id );
				} else if ( ! next.length ) {
					onPick( null );
				}
			} }
		/>
	);
}

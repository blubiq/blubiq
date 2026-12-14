import { __, _x } from '../i18n';
import type { SectionSummary } from '../api/types';

 
export function categoryLabels(): [ string, string ][] {
	return [
		
		[ 'email', __( 'Email', 'blubiq' ) ],
		[ 'header', __( 'Header', 'blubiq' ) ],
		[ 'hero', __( 'Hero', 'blubiq' ) ],
		[ 'page-header', __( 'Page headers', 'blubiq' ) ],
		[ 'content', _x( 'Content', 'plural, content items', 'blubiq' ) ],
		[ 'about', __( 'About us', 'blubiq' ) ],
		[ 'team', __( 'Team', 'blubiq' ) ],
		[ 'features', __( 'Services', 'blubiq' ) ],
		[ 'process', __( 'Method', 'blubiq' ) ],
		[ 'pricing', __( 'Pricing', 'blubiq' ) ],
		[ 'menu', __( 'Price lists and menus', 'blubiq' ) ],
		[ 'events', __( 'Events', 'blubiq' ) ],
		[ 'video', __( 'Video', 'blubiq' ) ],
		[ 'cards', __( 'Card', 'blubiq' ) ],
		[ 'blog', __( 'Blog', 'blubiq' ) ],
		[ 'shop', __( 'Shop', 'blubiq' ) ],
		[ 'stats', __( 'Numbers', 'blubiq' ) ],
		[ 'testimonials', __( 'Testimonials', 'blubiq' ) ],
		[ 'logos', __( 'Logos', 'blubiq' ) ],
		[ 'gallery', __( 'Gallery', 'blubiq' ) ],
		[ 'faq', _x( 'FAQ', 'acronym, category name', 'blubiq' ) ],
		[ 'cta', __( 'Call to action', 'blubiq' ) ],
		[ 'contact', __( 'Contacts', 'blubiq' ) ],
		[ 'booking', __( 'Bookings', 'blubiq' ) ],
		[ 'form', __( 'Form', 'blubiq' ) ],
		[ 'footer', __( 'Footer', 'blubiq' ) ],
		[ 'popup', __( 'Popup', 'blubiq' ) ],
		[ 'maintenance', __( 'Maintenance and coming soon', 'blubiq' ) ],
		[ 'not-found', __( 'Page not found (404)', 'blubiq' ) ],
	];
}

export interface SectionGroup {
	key: string;
	title: string;
	variants: SectionSummary[];
}

 
export function groupSections(
	sections: SectionSummary[],
	query = ''
): { category: string; label: string; groups: SectionGroup[] }[] {
	const q = query.trim().toLowerCase();
	const matches = ( s: SectionSummary ) =>
		! q ||
		[ s.title, s.variant ?? '', s.category, ...s.tags ].some( ( text ) =>
			text.toLowerCase().includes( q )
		);

	const labels = categoryLabels();
	const known = new Set( labels.map( ( [ key ] ) => key ) );
	const extra = [ ...new Set( sections.map( ( s ) => s.category ) ) ]
		.filter( ( c ) => ! known.has( c ) )
		.map( ( c ): [ string, string ] => [ c, c ] );

	return [ ...labels, ...extra ]
		.map( ( [ category, label ] ) => {
			const groups = new Map< string, SectionGroup >();
			for ( const section of sections.filter(
				( s ) => s.category === category && matches( s )
			) ) {
				const key = section.group ?? section.name;
				if ( ! groups.has( key ) ) {
					groups.set( key, {
						key,
						title: section.title,
						variants: [],
					} );
				}
				groups.get( key )!.variants.push( section );
			}
			return { category, label, groups: [ ...groups.values() ] };
		} )
		.filter( ( c ) => c.groups.length );
}

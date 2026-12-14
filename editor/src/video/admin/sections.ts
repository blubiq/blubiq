











import { useEffect, useState } from 'react';
import type { AdminSection } from './types';

export const SECTIONS_EVENT = 'bqvideo:admin-sections';

 
type Tab = AdminSection[ 'tab' ];

 
type SectionOf< T extends Tab > = Extract< AdminSection, { tab: T } >;







export function sectionsFor< T extends Tab >(
	list: unknown,
	tab: T
): SectionOf< T >[] {
	const byKey = new Map< string, SectionOf< T > >();
	for ( const item of Array.isArray( list ) ? list : [] ) {
		const section = item as Partial< AdminSection > | null;
		if (
			section &&
			section.tab === tab &&
			typeof section.key === 'string' &&
			section.key !== '' &&
			typeof section.Component === 'function'
		) {
			byKey.set( section.key, section as SectionOf< T > );
		}
	}
	return Array.from( byKey.values() ).sort(
		( a, b ) => ( a.order ?? 10 ) - ( b.order ?? 10 )
	);
}






export function addSection( section: AdminSection ): void {
	( window.bqVideoAdminSections ??= [] ).push( section );
	window.dispatchEvent( new Event( SECTIONS_EVENT ) );
}






export function useSections< T extends Tab >( tab: T ): SectionOf< T >[] {
	const [ list, setList ] = useState( () =>
		sectionsFor( window.bqVideoAdminSections, tab )
	);
	useEffect( () => {
		const update = () =>
			setList( sectionsFor( window.bqVideoAdminSections, tab ) );
		update();
		window.addEventListener( SECTIONS_EVENT, update );
		return () => window.removeEventListener( SECTIONS_EVENT, update );
	}, [ tab ] );
	return list;
}

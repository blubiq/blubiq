


import { pageSections } from './liveInsert';
export interface DropTarget {
	 
	index: number;
	 
	top: number;
}





export function dropTarget( doc: Document, y: number ): DropTarget | null {
	const page = doc.querySelector< HTMLElement >( '[data-zz-type="page"]' );
	if ( ! page ) {
		return null;
	}
	
	
	const sections = pageSections( page );
	for ( let i = 0; i < sections.length; i++ ) {
		const rect = sections[ i ].getBoundingClientRect();
		if ( y < rect.top + rect.height / 2 ) {
			return { index: i, top: rect.top };
		}
	}
	const last = sections[ sections.length - 1 ]?.getBoundingClientRect();
	return {
		index: sections.length,
		top: last ? last.bottom : page.getBoundingClientRect().top,
	};
}






import type { ComponentSummary, SectionSummary } from '../api/types';
import type { EditorConfig } from '../config';
import { editorConfig } from '../config';

 
const SHOP = 'shop';

 
const SHOP_SECTIONS = [ 'zz/header-shop' ];





export function hasShop(
	config: Pick< EditorConfig, 'queryTypes' > | undefined = editorConfig()
): boolean {
	return !! config?.queryTypes?.some( ( type ) => type.name === 'product' );
}

 
export function shopSections< T extends SectionSummary >(
	sections: T[],
	shop: boolean
): T[] {
	return shop
		? sections
		: sections.filter(
				( section ) =>
					section.category !== SHOP &&
					! SHOP_SECTIONS.includes( section.name )
			);
}

 
export function shopComponents< T extends ComponentSummary >(
	components: T[],
	shop: boolean
): T[] {
	return shop
		? components
		: components.filter( ( component ) => component.category !== SHOP );
}

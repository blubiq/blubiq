





import type { ComponentSummary, DocNode } from '../api/types';
import { productRef } from '../inspector/product';

 
function pageProductProps(
	node: DocNode,
	components: ComponentSummary[]
): string[] {
	if ( node.type !== 'component' || ! node.component ) {
		return [];
	}
	const definition = components.find(
		( c ) => `${ c.name }@${ c.version }` === node.component
	);
	return Object.entries( definition?.props ?? {} )
		.filter(
			( [ key, def ] ) =>
				def.type === 'product' &&
				'source' in productRef( node.props?.[ key ] ?? def.default )
		)
		.map( ( [ key ] ) => key );
}

 
export function usesPageProduct(
	node: DocNode,
	components: ComponentSummary[]
): boolean {
	return (
		pageProductProps( node, components ).length > 0 ||
		!! node.children?.some( ( child ) =>
			usesPageProduct( child, components )
		)
	);
}

export function fillProduct(
	node: DocNode,
	components: ComponentSummary[],
	productId: number | null | undefined
): DocNode {
	if ( ! productId ) {
		return node;
	}
	const walk = ( current: DocNode ): DocNode => {
		const keys = pageProductProps( current, components );
		const next = keys.length
			? {
					...current,
					props: {
						...current.props,
						...Object.fromEntries(
							keys.map( ( key ) => [ key, { id: productId } ] )
						),
					},
				}
			: current;
		return current.children
			? { ...next, children: current.children.map( walk ) }
			: next;
	};
	return walk( node );
}

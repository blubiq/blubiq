





import type { ComponentSummary, DocNode } from '../api/types';

export function fillMenus(
	node: DocNode,
	components: ComponentSummary[],
	menuId: number | undefined
): DocNode {
	if ( ! menuId ) {
		return node;
	}
	const walk = ( current: DocNode ): DocNode => {
		let next = current;
		if ( current.type === 'component' && current.component ) {
			const definition = components.find(
				( c ) => `${ c.name }@${ c.version }` === current.component
			);
			const missing = Object.entries( definition?.props ?? {} )
				.filter(
					( [ key, def ] ) =>
						def.type === 'menu' && ! current.props?.[ key ]
				)
				.map( ( [ key ] ) => key );
			if ( missing.length ) {
				next = {
					...current,
					props: {
						...current.props,
						...Object.fromEntries(
							missing.map( ( key ) => [ key, { id: menuId } ] )
						),
					},
				};
			}
		}
		return current.children
			? { ...next, children: current.children.map( walk ) }
			: next;
	};
	return walk( node );
}

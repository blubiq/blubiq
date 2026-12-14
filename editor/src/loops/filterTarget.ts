





import { __, _x } from '../i18n';
import type { DocNode, PropDef } from '../api/types';
import { isLoop } from './query';

 
export const FILTER_COMPONENT = 'zz/loop-filter';

 
export const TARGET_TYPE = 'loopTarget';

export interface LoopInfo {
	id: string;
	label?: string;
	source: string;
}

 
export const isFilter = ( node: DocNode ): boolean =>
	node.type === 'component' &&
	( node.component ?? '' ).startsWith( `${ FILTER_COMPONENT }@` );

 
export { isLoop };

 
function paths(
	root: DocNode
): Map< string, { node: DocNode; path: string[] } > {
	const out = new Map< string, { node: DocNode; path: string[] } >();
	const walk = ( node: DocNode, parent: string[] ) => {
		const path = [ ...parent, node.id ];
		out.set( node.id, { node, path } );
		( node.children ?? [] ).forEach( ( child ) => walk( child, path ) );
	};
	walk( root, [] );
	return out;
}

 
export function loopsOf( root: DocNode | undefined ): LoopInfo[] {
	if ( ! root ) {
		return [];
	}
	return [ ...paths( root ).values() ]
		.filter( ( { node } ) => isLoop( node ) )
		.map( ( { node } ) => ( {
			id: node.id,
			label: node.label,
			source: String(
				( node.props?.query as { source?: string } ).source ?? 'posts'
			),
		} ) );
}









export function resolveTarget(
	root: DocNode | undefined,
	filterId: string,
	target: string
): string {
	if ( target || ! root ) {
		return target;
	}
	const all = paths( root );
	const mine = all.get( filterId )?.path ?? [];
	let best = '';
	let near = Infinity;
	for ( const { node, path } of all.values() ) {
		if ( ! isLoop( node ) ) {
			continue;
		}
		let common = 0;
		while (
			common < Math.min( mine.length, path.length ) &&
			mine[ common ] === path[ common ]
		) {
			common++;
		}
		const distance = mine.length + path.length - 2 * common;
		if ( distance < near ) {
			near = distance;
			best = node.id;
		}
	}
	return best;
}

 
export function linkedFilters(
	root: DocNode | undefined,
	loopId: string
): string[] {
	if ( ! root ) {
		return [];
	}
	return [ ...paths( root ).values() ]
		.filter(
			( { node } ) =>
				isFilter( node ) &&
				resolveTarget(
					root,
					node.id,
					String( node.props?.target ?? '' )
				) === loopId
		)
		.map( ( { node } ) => node.id );
}

 
export function loopName( loop: LoopInfo ): string {
	const sources: Record< string, string > = {
		posts: _x( 'Content', 'plural, content items', 'blubiq' ),
		current: __( 'Open archive', 'blubiq' ),
		related: __( 'Related', 'blubiq' ),
		users: __( 'Users', 'blubiq' ),
		terms: __( 'Terms', 'blubiq' ),
		field: __( 'Rows of a field', 'blubiq' ),
		products: __( 'Products', 'blubiq' ),
	};
	const name = loop.label?.trim() || sources[ loop.source ] || loop.source;
	return `${ name } (${ loop.id })`;
}








export function withLoopTarget(
	component: string | undefined,
	fields: Record< string, PropDef >
): Record< string, PropDef > {
	if (
		! ( component ?? '' ).startsWith( `${ FILTER_COMPONENT }@` ) ||
		fields.target?.type !== 'text'
	) {
		return fields;
	}
	return { ...fields, target: { ...fields.target, type: TARGET_TYPE } };
}

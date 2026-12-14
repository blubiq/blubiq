



import type { DocNode } from '../api/types';
import { hostIcon } from '../host/hostWidgets';







const KINDS: Record< string, [ string, string ] > = {
	page: [ 'var(--zz-lime)', 'panels-top-left' ],
	section: [ 'var(--zz-mint)', 'section' ],
	container: [ 'var(--zz-mint)', 'square-dashed' ],
	spacer: [ 'var(--zz-mint)', 'move-vertical' ],
	divider: [ 'var(--zz-mint)', 'separator-horizontal' ],
	heading: [ 'var(--zz-violet)', 'heading' ],
	text: [ 'var(--zz-violet)', 'text-align-start' ],
	image: [ 'var(--zz-violet)', 'image' ],
	button: [ 'var(--zz-violet)', 'mouse-pointer-click' ],
	icon: [ 'var(--zz-violet)', 'star' ],
	video: [ 'var(--zz-violet)', 'square-play' ],
	form: [ 'var(--zz-peach)', 'text-cursor-input' ],
	html: [ 'var(--zz-peach)', 'code-xml' ],
	global: [ 'var(--zz-aqua)', 'globe' ],
	component: [ 'var(--zz-aqua)', 'puzzle' ],
};

export interface NodeKind {
	tint: string;
	icon: string;
}






export function nodeKind(
	node: DocNode,
	components: Array< {
		name: string;
		version: number | string;
		icon?: string;
	} >,
	isRoot = false
): NodeKind {
	const [ tint, icon ] = KINDS[ isRoot ? 'page' : node.type ] ?? [
		'var(--zz-mint)',
		'square-dashed',
	];
	if ( isRoot ) {
		return { tint, icon };
	}
	if ( node.type === 'component' ) {
		const component = components.find(
			( c ) => `${ c.name }@${ c.version }` === node.component
		);
		
		return { tint, icon: hostIcon( node ) ?? component?.icon ?? icon };
	}
	
	
	const layout = node.props?.layout;
	if (
		node.type === 'container' &&
		( layout === 'grid' ||
			( layout === 'row' &&
				!! node.children?.length &&
				node.children.every(
					( child ) => child.type === 'container'
				) ) )
	) {
		return { tint, icon: 'columns-2' };
	}
	return { tint, icon };
}

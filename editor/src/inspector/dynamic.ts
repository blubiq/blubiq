



import type { DocNode, Operation } from '../api/types';

 
export type TagReturns = 'text' | 'html' | 'url' | 'image' | 'any';

export interface DynamicTag {
	name: string;
	label: string;
	group: string;
	returns: TagReturns;
	 
	key: boolean;
}

export interface DynamicBinding {
	tag: string;
	key?: string;
}

export interface DynamicConfig {
	tags: DynamicTag[];
	 
	native: Record< string, Record< string, string > >;
	 
	keys?: { meta: string[]; acf: string[] };
}

 
const ACCEPTS: Record< string, TagReturns[] > = {
	text: [ 'text', 'url', 'any' ],
	textarea: [ 'text', 'url', 'any' ],
	richtext: [ 'text', 'html', 'url', 'any' ],
	image: [ 'image', 'any' ],
	link: [ 'url', 'any' ],
};





export function canBind(
	node: DocNode,
	name: string,
	fieldType: string,
	config: DynamicConfig | undefined
): boolean {
	if ( ! config || ! ( fieldType in ACCEPTS ) ) {
		return false;
	}
	return node.type === 'component' || !! config.native[ node.type ]?.[ name ];
}

 
export function tagsFor( fieldType: string, tags: DynamicTag[] ): DynamicTag[] {
	const accepts = ACCEPTS[ fieldType ] ?? [];
	return tags.filter( ( tag ) => accepts.includes( tag.returns ) );
}

 
export function groupTags( tags: DynamicTag[] ): [ string, DynamicTag[] ][] {
	const groups = new Map< string, DynamicTag[] >();
	for ( const tag of tags ) {
		groups.set( tag.group, [ ...( groups.get( tag.group ) ?? [] ), tag ] );
	}
	return Array.from( groups );
}

export const bindingOf = (
	node: DocNode,
	name: string
): DynamicBinding | undefined => node.dynamic?.[ `props.${ name }` ];

 
export function bindOperation(
	nodeId: string,
	name: string,
	binding: DynamicBinding | null
): Operation {
	const path = `dynamic.props.${ name }`;
	return binding
		? {
				op: 'update',
				nodeId,
				set: {
					[ path ]: binding.key
						? { tag: binding.tag, key: binding.key }
						: { tag: binding.tag },
				},
			}
		: { op: 'update', nodeId, unset: [ path ] };
}

 
export const isValidKey = ( key: string ) =>
	/^[A-Za-z0-9-][A-Za-z0-9_-]{0,99}$/.test( key );

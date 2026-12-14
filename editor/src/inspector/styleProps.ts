





import type { DocNode, PropDef } from '../api/types';





const NATIVE: Record< string, string[] > = {};

 
const CONTENT_TYPES = new Set( [ 'repeater', 'richtext', 'text', 'link' ] );

export function styleProp( node: DocNode, key: string, def: PropDef ): boolean {
	if ( CONTENT_TYPES.has( def.type ) ) {
		return false;
	}
	if ( node.type === 'component' ) {
		return def.level === 'design';
	}
	return NATIVE[ node.type ]?.includes( key ) ?? false;
}









import type { DocNode, ZzDocument } from '../api/types';
import { abilitiesOf, can, type Ability } from '../permissions';
import { atLeast, type Level } from './levels';
import { locate } from './tree';
import { canTranslate } from '../translate/editor/mode';

 
export type Requirement = Level | Ability;







export function meets( level: Level, required: Requirement ): boolean {
	return isLevel( required )
		? abilitiesOf( required ).every( ( ability ) => can( ability, level ) )
		: can( required, level );
}

 
export const propAbility = ( level: Level ): Ability => {
	if ( level === 'design' ) {
		return 'markup';
	}
	return level === 'layout' ? 'layout_props' : 'texts';
};

 
export const styleAbility = ( base: Level ): Ability => {
	if ( base === 'design' ) {
		return 'code';
	}
	return base === 'layout' ? 'tokens' : 'texts';
};

 
export const structureAbility = ( level: Level ): Ability =>
	level === 'layout' ? 'sections' : 'elements';

const LEVELS: Level[] = [ 'content', 'layout', 'design' ];
const isLevel = ( value: unknown ): value is Level =>
	LEVELS.includes( value as Level );

 
export function lockFor( node: DocNode, path: string ): Level | null {
	let found: Level | null = null;
	let best = -1;
	for ( const [ prefix, level ] of Object.entries( node.locks ?? {} ) ) {
		const covers = path === prefix || path.startsWith( `${ prefix }.` );
		if ( covers && prefix.length > best && isLevel( level ) ) {
			found = level;
			best = prefix.length;
		}
	}
	return found;
}





export function lockBelow( node: DocNode, path: string ): Level | null {
	let found: Level | null = null;
	for ( const [ prefix, level ] of Object.entries( node.locks ?? {} ) ) {
		if (
			prefix.startsWith( `${ path }.` ) &&
			isLevel( level ) &&
			( ! found || ! atLeast( found, level ) )
		) {
			found = level;
		}
	}
	return found;
}







export type Access = 'edit' | 'locked' | 'hidden';

export function access(
	level: Level,
	base: Requirement,
	lock: Level | null,
	below: Level | null = null
): Access {
	const own: Requirement = lock ?? base;
	
	const extra =
		below && ! ( isLevel( own ) && atLeast( own, below ) ) ? below : null;
	if ( meets( level, own ) && ( ! extra || meets( level, extra ) ) ) {
		return 'edit';
	}
	return ( lock || below ) && meets( level, base ) ? 'locked' : 'hidden';
}










export function propRequirement(
	node: DocNode,
	key: string,
	def: { level?: string }
): Ability {
	const level = isLevel( def.level ) ? def.level : 'content';
	if ( node.type === 'page' && level !== 'content' ) {
		return 'seo';
	}
	if ( node.type === 'html' && key.split( '.' )[ 0 ] === 'html' ) {
		return 'code';
	}
	return propAbility( level );
}

 
export const propAccess = (
	level: Level,
	node: DocNode,
	key: string,
	def: { level?: string }
): Access => {
	const result = access(
		level,
		propRequirement( node, key, def ),
		lockFor( node, `props.${ key }` ),
		lockBelow( node, `props.${ key }` )
	);
	
	return 'edit' === result && ! canTranslate( node.id, `props.${ key }` )
		? 'locked'
		: result;
};

 
export const styleAccess = (
	level: Level,
	node: DocNode,
	key: string,
	base: Level
): Access =>
	access(
		level,
		styleAbility( base ),
		lockFor( node, `style.${ key }` ),
		lockBelow( node, `style.${ key }` )
	);





export const insertLevel = ( parentType: string ): Level =>
	parentType === 'page' ? 'layout' : 'design';





export function structureLevel(
	document: ZzDocument | null,
	id: string | null
): Level | null {
	const found = locate( document, id );
	return found?.parent ? insertLevel( found.parent.type ) : null;
}

 
export const canChangeStructure = (
	level: Level,
	document: ZzDocument | null,
	id: string | null
): boolean => {
	const required = structureLevel( document, id );
	return !! required && can( structureAbility( required ), level );
};









import type { Level } from './document/levels';

export type Ability =
	| 'texts'
	| 'sections'
	| 'elements'
	| 'tokens'
	| 'free_values'
	| 'layout_props'
	| 'markup'
	| 'code'
	| 'seo'
	| 'page_settings'
	| 'locks';

const ALL: Ability[] = [
	'texts',
	'sections',
	'elements',
	'tokens',
	'free_values',
	'layout_props',
	'markup',
	'code',
	'seo',
	'page_settings',
	'locks',
];

 
export const abilitiesOf = ( level: Level ): Ability[] => {
	if ( level === 'design' ) {
		return ALL;
	}
	return level === 'layout'
		? [
				'texts',
				'sections',
				'tokens',
				'layout_props',
				'seo',
				'page_settings',
			]
		: [ 'texts' ];
};

 
let custom: Ability[] | null = null;








export function setAbilities( abilities: string[] | undefined, level: Level ) {
	const list = ( abilities ?? [] ).filter( ( item ): item is Ability =>
		( ALL as string[] ).includes( item )
	);
	const base = abilitiesOf( level );
	const same =
		list.length === base.length &&
		base.every( ( item ) => list.includes( item ) );
	custom = abilities && ! same ? list : null;
}








export function can(
	ability: Ability,
	level: Level,
	list: Ability[] | null = custom
): boolean {
	return ( list ?? abilitiesOf( level ) ).includes( ability );
}

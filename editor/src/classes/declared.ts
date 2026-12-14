






import type { DesignVariable, GlobalClass, TokensState } from '../api/types';
import { type ClassMap, freeName, newClassId } from './classes';
import type { VariableMap } from '../variables/variables';

type TokenSet = TokensState[ 'tokens' ];

 
function stable( value: unknown ): string {
	return JSON.stringify( value ?? null, ( _key, each: unknown ) =>
		each && typeof each === 'object' && ! Array.isArray( each )
			? Object.fromEntries(
					Object.entries( each as Record< string, unknown > ).sort(
						( [ a ], [ b ] ) => ( a < b ? -1 : 1 )
					)
				)
			: each
	);
}

const classLook = ( each: GlobalClass ) =>
	stable( {
		type: each.type ?? null,
		style: each.style ?? null,
		states: each.states ?? null,
	} );

const variableLook = ( each: DesignVariable ) =>
	stable( { type: each.type, value: each.value } );

 
const sameName = ( wanted: string, name: string ) =>
	name === wanted ||
	new RegExp(
		`^${ wanted.replace( /[.*+?^${}()|[\]\\]/g, '\\$&' ) }-\\d+$`
	).test( name );










export function withDeclared(
	tokens: TokenSet,
	declared: { classes?: ClassMap; variables?: VariableMap },
	random: () => number = Math.random
): TokenSet {
	const variables: VariableMap = { ...( tokens.variables ?? {} ) };
	const classes: ClassMap = { ...( tokens.classes ?? {} ) };
	const keys: Record< string, string > = {};
	for ( const [ key, variable ] of Object.entries(
		declared.variables ?? {}
	) ) {
		const look = variableLook( variable );
		let found = Object.keys( variables ).find(
			( each ) =>
				sameName( key, each ) &&
				variableLook( variables[ each ] ) === look
		);
		if ( ! found ) {
			found = key;
			for ( let i = 2; found in variables; i++ ) {
				found = `${ key.slice( 0, 36 ).replace( /-+$/, '' ) }-${ i }`;
			}
			variables[ found ] = JSON.parse( JSON.stringify( variable ) );
		}
		keys[ key ] = found;
	}
	for ( const [ id, value ] of Object.entries( declared.classes ?? {} ) ) {
		const each = JSON.parse(
			JSON.stringify( value ).replace(
				/var\(--zz-v-([a-z][a-z0-9-]{0,39})\)/g,
				( ref, key: string ) =>
					keys[ key ] ? `var(--zz-v-${ keys[ key ] })` : ref
			)
		) as GlobalClass;
		const look = classLook( each );
		const same =
			( classes[ id ] && classLook( classes[ id ] ) === look ) ||
			Object.values( classes ).some(
				( site ) =>
					sameName( each.name, site.name ) &&
					classLook( site ) === look
			);
		if ( same ) {
			continue;
		}
		const newId = id in classes ? newClassId( classes, random ) : id;
		classes[ newId ] = { ...each, name: freeName( each.name, classes ) };
	}
	const next: TokenSet = { ...tokens };
	if ( Object.keys( classes ).length ) {
		next.classes = classes;
	}
	if ( Object.keys( variables ).length ) {
		next.variables = variables;
	}
	return next;
}

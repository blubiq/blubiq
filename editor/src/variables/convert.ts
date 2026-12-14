





import type { DocNode, Operation, VariableType } from '../api/types';
import { isColorLiteral, isLength } from '../inspector/freeValues';
import { refKey } from './variables';

 
export type ConvertKind = 'length' | 'color';

 
export interface ConvertField {
	type: string;
	keys?: Record< string, string >;
}

 
const NESTED =
	/^(desktop|laptop|tablet|largeMobile|mobile|slim|ultraSlim|wide|ultraWide|x-[a-z0-9-]+|top|right|bottom|left)$/;










export function convertKind(
	type: string,
	value: unknown
): ConvertKind | null {
	if ( typeof value !== 'string' || value === '' || refKey( value ) ) {
		return null;
	}
	if ( type === 'color' ) {
		return isColorLiteral( value ) ? 'color' : null;
	}
	if ( [ 'measure', 'box', 'radius' ].includes( type ) ) {
		
		return isLength( value ) && /\d/.test( value ) ? 'length' : null;
	}
	return null;
}








export function variableTypeFor(
	kind: ConvertKind,
	key: string
): VariableType {
	if ( kind === 'color' ) {
		return 'color';
	}
	return /^(padding|margin|gap|rowGap|columnGap)\b/.test( key )
		? 'spacing'
		: 'size';
}














export function replaceEverywhere(
	root: DocNode,
	literal: string,
	ref: string,
	kind: ConvertKind,
	fields: ( type: string ) => Record< string, ConvertField >,
	skip: Record< string, string[] > = {}
): { operations: Operation[]; count: number } {
	const operations: Operation[] = [];
	let count = 0;
	const walk = ( node: DocNode ) => {
		const set: Record< string, unknown > = {};
		const style = ( node.style ?? {} ) as Record< string, unknown >;
		for ( const [ key, field ] of Object.entries( fields( node.type ) ) ) {
			if ( kindOf( field.type ) !== kind ) {
				continue;
			}
			const keys = field.keys ? Object.values( field.keys ) : [ key ];
			for ( const each of keys ) {
				collect( valueAt( style, each ), `style.${ each }`, set );
			}
		}
		for ( const path of skip[ node.id ] ?? [] ) {
			delete set[ path ];
		}
		if ( Object.keys( set ).length ) {
			count += Object.keys( set ).length;
			operations.push( { op: 'update', nodeId: node.id, set } );
		}
		node.children?.forEach( walk );
	};
	






	const collect = (
		value: unknown,
		path: string,
		set: Record< string, unknown >
	) => {
		if ( value === literal ) {
			set[ path ] = ref;
			return;
		}
		if ( value && typeof value === 'object' && ! Array.isArray( value ) ) {
			for ( const [ key, child ] of Object.entries( value ) ) {
				if ( NESTED.test( key ) ) {
					collect( child, `${ path }.${ key }`, set );
				}
			}
		}
	};
	walk( root );
	return { operations, count };
}






function kindOf( type: string ): ConvertKind | null {
	if ( type === 'color' ) {
		return 'color';
	}
	return [ 'measure', 'box', 'radius' ].includes( type ) ? 'length' : null;
}







function valueAt( source: unknown, path: string ): unknown {
	return path
		.split( '.' )
		.reduce< unknown >(
			( value, key ) =>
				value && typeof value === 'object'
					? ( value as Record< string, unknown > )[ key ]
					: undefined,
			source
		);
}

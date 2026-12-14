





import type { DocNode, PropDef } from '../../api/types';
import { translatableBelow } from './mode';
import { getAt } from './texts';

export type Bag = Record< string, unknown >;

 
const FORM_DEFAULTS = [ 'submitText', 'successMessage' ];









export function textPaths(
	node: DocNode,
	defs: Record< string, PropDef >,
	skip: string[]
): string[] {
	const values = ( node.props ?? {} ) as Bag;
	const steps =
		node.type === 'form' &&
		( ( values.fields as Bag[] | undefined ) ?? [] ).some(
			( field ) => field.type === 'step'
		);
	return translatableBelow( node.id, 'props' )
		.map( ( path ) => path.slice( 'props.'.length ) )
		.filter( ( path ) => ! skip.includes( path ) )
		.filter( ( path ) => {
			if ( typeof valueAt( values, defs, path ) === 'string' ) {
				return true;
			}
			if ( node.type !== 'form' ) {
				return false;
			}
			return (
				FORM_DEFAULTS.includes( path ) ||
				( steps && [ 'stepPrevious', 'stepNext' ].includes( path ) )
			);
		} );
}








export function valueAt(
	values: Bag,
	defs: Record< string, PropDef >,
	path: string
): unknown {
	const [ top, ...rest ] = path.split( '.' );
	const base = values[ top ] ?? defs[ top ]?.default;
	return rest.length ? getAt( base, rest.join( '.' ) ) : base;
}

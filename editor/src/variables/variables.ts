





import { __ } from '../i18n';
import type { DesignVariable, VariableType } from '../api/types';
import { isColorLiteral, isLength } from '../inspector/freeValues';

export type VariableMap = Record< string, DesignVariable >;

 
export const VARIABLE_KEY = /^[a-z][a-z0-9-]{0,39}$/;

 
const REF = /^var\(--zz-v-([a-z][a-z0-9-]{0,39})\)$/;

 
export const VARIABLE_TYPES: VariableType[] = [
	'size',
	'spacing',
	'number',
	'percentage',
	'color',
	'string',
	'duration',
	'font',
];

 
export const RESPONSIVE_TYPES: VariableType[] = [
	'size',
	'spacing',
	'number',
	'percentage',
];

 
export const typeLabel = ( type: VariableType ): string =>
	( {
		size: __( 'Metric', 'blubiq' ),
		spacing: __( 'Spacing', 'blubiq' ),
		number: __( 'Number', 'blubiq' ),
		percentage: __( 'Percentage', 'blubiq' ),
		color: __( 'Color', 'blubiq' ),
		string: __( 'Text', 'blubiq' ),
		duration: __( 'Duration (ms)', 'blubiq' ),
		font: __( 'Font', 'blubiq' ),
	} )[ type ];

 
export const varRef = ( key: string ): string => `var(--zz-v-${ key })`;






export function refKey( value: unknown ): string | null {
	return typeof value === 'string'
		? ( REF.exec( value )?.[ 1 ] ?? null )
		: null;
}








export function freeKey( wanted: string, variables: VariableMap ): string {
	let base = wanted
		.normalize( 'NFD' )
		.replace( /[̀-ͯ]/g, '' )
		.toLowerCase()
		.replace( /[^a-z0-9]+/g, '-' )
		.replace( /^-+|-+$/g, '' );
	if ( ! /^[a-z]/.test( base ) ) {
		base = base ? `v-${ base }` : 'variabile';
	}
	base = base.slice( 0, 36 ).replace( /-+$/, '' );
	let key = base;
	for ( let i = 2; key in variables; i++ ) {
		key = `${ base }-${ i }`;
	}
	return key;
}

 
const FONT = /^[A-Za-z0-9 ,'"_-]{1,200}$/;







export function isValidValue( type: VariableType, value: unknown ): boolean {
	switch ( type ) {
		case 'size':
		case 'spacing':
			return (
				typeof value === 'string' &&
				isLength( value ) &&
				refKey( value ) === null
			);
		case 'number':
		case 'percentage':
		case 'duration':
			return (
				( typeof value === 'number' && Number.isFinite( value ) ) ||
				( typeof value === 'string' &&
					value.trim() !== '' &&
					Number.isFinite( Number( value ) ) )
			);
		case 'color':
			return (
				typeof value === 'string' &&
				refKey( value ) === null &&
				( /^[a-z0-9][a-z0-9-]*$/.test( value ) ||
					isColorLiteral( value ) ||
					value === 'currentColor' )
			);
		case 'font':
			return typeof value === 'string' && FONT.test( value );
		case 'string':
			return typeof value === 'string' && value.length <= 300;
	}
	return false;
}






export function variableError( variable: DesignVariable ): string | null {
	const { type, value } = variable;
	if ( value !== null && typeof value === 'object' ) {
		if ( ! RESPONSIVE_TYPES.includes( type ) ) {
			return __( 'This type has a single value.', 'blubiq' );
		}
		const values = Object.values( value );
		return values.length &&
			values.every( ( each ) => isValidValue( type, each ) )
			? null
			: __( 'A value for a device is not valid.', 'blubiq' );
	}
	return isValidValue( type, value )
		? null
		: __( 'Value not valid for this type.', 'blubiq' );
}






export function defaultValue( type: VariableType ): string | number {
	switch ( type ) {
		case 'size':
			return '320px';
		case 'spacing':
			return '24px';
		case 'number':
			return 1;
		case 'percentage':
			return 50;
		case 'color':
			return 'primary';
		case 'string':
			return '→';
		case 'duration':
			return 300;
		case 'font':
			return 'Georgia, serif';
	}
	return '';
}






export function displayValue( variable: DesignVariable ): string {
	const one =
		variable.value !== null && typeof variable.value === 'object'
			? ( variable.value.desktop ??
				Object.values( variable.value )[ 0 ] ??
				'' )
			: variable.value;
	switch ( variable.type ) {
		case 'percentage':
			return `${ one }%`;
		case 'duration':
			return `${ one } ms`;
		case 'string':
			return `“${ one }”`;
	}
	return String( one );
}








export function variablesFor(
	variables: VariableMap | undefined,
	kind: 'length' | 'color'
): { value: string; label: string; key: string }[] {
	const types: VariableType[] =
		kind === 'color' ? [ 'color' ] : [ 'size', 'spacing', 'percentage' ];
	return Object.entries( variables ?? {} )
		.filter( ( [ , variable ] ) => types.includes( variable.type ) )
		.map( ( [ key, variable ] ) => ( {
			key,
			value: varRef( key ),
			label: variable.label?.trim() || key,
		} ) );
}







export function countRefs( value: unknown ): Record< string, number > {
	const counts: Record< string, number > = {};
	const text = JSON.stringify( value ?? null );
	for ( const match of text.matchAll(
		/var\(--zz-v-([a-z][a-z0-9-]{0,39})\)/g
	) ) {
		counts[ match[ 1 ] ] = ( counts[ match[ 1 ] ] ?? 0 ) + 1;
	}
	return counts;
}






export function exportVariables( variables: VariableMap ): string {
	return JSON.stringify(
		{ format: 'blubiq-variables', version: 1, variables },
		null,
		'\t'
	);
}











export function importVariables(
	variables: VariableMap,
	text: string,
	replace = false
): { variables: VariableMap; changed: number } {
	const data = JSON.parse( text ) as {
		format?: string;
		variables?: Record< string, DesignVariable >;
	};
	if (
		data.format !== 'blubiq-variables' ||
		! data.variables ||
		typeof data.variables !== 'object'
	) {
		throw new Error( 'format' );
	}
	const next = { ...variables };
	let changed = 0;
	for ( const [ key, variable ] of Object.entries( data.variables ) ) {
		if (
			! VARIABLE_KEY.test( key ) ||
			! VARIABLE_TYPES.includes( variable?.type ) ||
			variableError( variable ) !== null ||
			( key in next && ! replace )
		) {
			continue;
		}
		next[ key ] = JSON.parse( JSON.stringify( variable ) );
		changed++;
	}
	return { variables: next, changed };
}

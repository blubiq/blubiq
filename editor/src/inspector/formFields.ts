



import { __, sprintf } from '../i18n';

export interface FormField {
	name: string;
	type: string;
	label?: string;
	placeholder?: string;
	help?: string;
	required?: boolean;
	options?: string[];
	default?: string;
	width?: 'full' | 'half';
	maxLength?: number;
	 
	picker?: 'custom' | 'native';
	 
	min?: string;
	max?: string;
	 
	step?: number;
}

 
export const isDateTime = ( type: string ) =>
	type === 'date' || type === 'time';

 
export function fieldTypes(): { value: string; label: string }[] {
	return [
		{ value: 'text', label: __( 'Text', 'blubiq' ) },
		{ value: 'email', label: __( 'Email', 'blubiq' ) },
		{ value: 'tel', label: __( 'Phone', 'blubiq' ) },
		{ value: 'textarea', label: __( 'Text area', 'blubiq' ) },
		{ value: 'select', label: __( 'Dropdown menu', 'blubiq' ) },
		{ value: 'radio', label: __( 'Single choice', 'blubiq' ) },
		{ value: 'checkbox', label: __( 'Checkboxes', 'blubiq' ) },
		{ value: 'date', label: __( 'Date', 'blubiq' ) },
		{ value: 'time', label: __( 'Time', 'blubiq' ) },
		{ value: 'number', label: __( 'Number', 'blubiq' ) },
		{
			value: 'consent',
			label: __( 'Privacy consent', 'blubiq' ),
		},
		{ value: 'hidden', label: __( 'Hidden', 'blubiq' ) },
		
		{ value: 'step', label: __( 'Step', 'blubiq' ) },
	];
}

 
export const isStep = ( field: Pick< FormField, 'type' > ) =>
	field.type === 'step';







export function stepNumbers( fields: FormField[] ): number[] {
	let current = fields[ 0 ] && isStep( fields[ 0 ] ) ? 0 : 1;
	return fields.map( ( field ) => ( isStep( field ) ? ++current : 0 ) );
}

export const hasOptions = ( type: string ) =>
	[ 'select', 'radio', 'checkbox' ].includes( type );

 
export function slugName( label: string ): string {
	const slug = label
		.normalize( 'NFD' )
		.replace( /[̀-ͯ]/g, '' )
		.toLowerCase()
		.replace( /<[^>]*>/g, '' )
		.replace( /[^a-z0-9]+/g, '_' )
		.replace( /^_+|_+$/g, '' )
		.replace( /^[^a-z]+/, '' )
		.slice( 0, 40 );
	return slug || 'campo';
}

 
export function uniqueName(
	base: string,
	fields: FormField[],
	except = -1
): string {
	const taken = new Set(
		fields.filter( ( _, i ) => i !== except ).map( ( f ) => f.name )
	);
	let name = base;
	for ( let i = 2; taken.has( name ); i++ ) {
		name = `${ base.slice( 0, 36 ) }_${ i }`;
	}
	return name;
}

 
export function newField( type: string, fields: FormField[] ): FormField {
	if ( type === 'step' ) {
		
		const numbers = stepNumbers( [ ...fields, { name: '', type } ] );
		const number = numbers[ numbers.length - 1 ];
		return {
			type,
			name: uniqueName( `passo_${ number }`, fields ),
			label: sprintf(
				/* translators: %d: Step number. */
				__( 'Step %d', 'blubiq' ),
				number
			),
		};
	}
	const defaults: Record< string, Partial< FormField > > = {
		email: { label: __( 'Email', 'blubiq' ), required: true },
		tel: { label: __( 'Phone', 'blubiq' ) },
		textarea: { label: __( 'Message', 'blubiq' ) },
		select: {
			label: __( 'Choose an option', 'blubiq' ),
			options: [ __( 'Option 1', 'blubiq' ), __( 'Option 2', 'blubiq' ) ],
		},
		radio: {
			label: __( 'Choose an option', 'blubiq' ),
			options: [ __( 'Option 1', 'blubiq' ), __( 'Option 2', 'blubiq' ) ],
		},
		checkbox: {
			label: __( 'Subscribe me to the newsletter', 'blubiq' ),
		},
		date: { label: __( 'Date', 'blubiq' ) },
		time: { label: __( 'Time', 'blubiq' ) },
		number: { label: __( 'Number', 'blubiq' ) },
		consent: {
			label: __(
				'I have read the <a href="/privacy">privacy policy</a>',
				'blubiq'
			),
			required: true,
		},
		hidden: { label: __( 'Source', 'blubiq' ), default: '' },
	};
	const field: FormField = {
		type,
		label: __( 'New field', 'blubiq' ),
		name: '',
		...defaults[ type ],
	};
	const base =
		type === 'consent' ? 'privacy' : slugName( field.label ?? type );
	return { ...field, name: uniqueName( base, fields ) };
}








export function moveFieldTo(
	fields: FormField[],
	from: number,
	to: number
): FormField[] {
	if ( from === to || ! fields[ from ] || to < 0 || to >= fields.length ) {
		return fields;
	}
	const next = [ ...fields ];
	const [ field ] = next.splice( from, 1 );
	next.splice( to, 0, field );
	return next;
}

 
export const optionsFromText = ( text: string ): string[] =>
	text
		.split( '\n' )
		.map( ( line ) => line.trim() )
		.filter( Boolean )
		.slice( 0, 50 );

 
export function nameError(
	name: string,
	fields: FormField[],
	index: number
): string | null {
	if ( ! /^[a-z][a-z0-9_]{0,39}$/.test( name ) ) {
		return __(
			'Use lowercase letters, numbers and _, starting with a letter (e.g. company_name).',
			'blubiq'
		);
	}
	if ( fields.some( ( f, i ) => i !== index && f.name === name ) ) {
		return __( 'Another field already has this name.', 'blubiq' );
	}
	return null;
}






export function clean( field: FormField, touched: string[] ): FormField {
	const next: Record< string, unknown > = { ...field };
	for ( const key of touched ) {
		const value = next[ key ];
		if (
			value === undefined ||
			value === '' ||
			value === false ||
			( Array.isArray( value ) && ! value.length )
		) {
			delete next[ key ];
		}
	}
	if ( touched.includes( 'type' ) && ! hasOptions( field.type ) ) {
		delete next.options;
	}
	if ( touched.includes( 'type' ) && isStep( field ) ) {
		
		return { name: field.name, type: field.type, label: field.label };
	}
	if ( touched.includes( 'type' ) && field.type === 'hidden' ) {
		delete next.required;
		delete next.placeholder;
	}
	
	if ( touched.includes( 'type' ) ) {
		delete next.min;
		delete next.max;
		delete next.step;
		if ( ! isDateTime( field.type ) ) {
			delete next.picker;
		}
	}
	next.name = field.name;
	next.type = field.type;
	return next as unknown as FormField;
}

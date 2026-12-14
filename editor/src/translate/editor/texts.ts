



import { __, sprintf } from '../../i18n';
import type { PropDef } from '../../api/types';

type Bag = Record< string, unknown >;

 
const plain = ( value: unknown ): string =>
	String( value ?? '' )
		.replace( /<[^>]+>/g, '' )
		.replace( /&nbsp;/g, ' ' )
		.replace( /\s+/g, ' ' )
		.trim()
		.slice( 0, 40 );







export function getAt( value: unknown, path: string ): unknown {
	let current: unknown = value;
	for ( const part of path.split( '.' ) ) {
		if ( current === null || typeof current !== 'object' ) {
			return undefined;
		}
		current = ( current as Bag )[ part ];
	}
	return current;
}










export function setAt( value: unknown, path: string, next: unknown ): unknown {
	const copy: unknown = structuredClone( value ?? {} );
	const parts = path.split( '.' );
	const last = parts.pop() as string;
	let current = copy as Bag;
	for ( const part of parts ) {
		let child = current[ part ];
		if ( child === undefined || child === null ) {
			if ( Array.isArray( current ) || /^\d+$/.test( part ) ) {
				return undefined;
			}
			child = {};
			current[ part ] = child;
		}
		if ( typeof child !== 'object' ) {
			return undefined;
		}
		current = child as Bag;
	}
	current[ last ] = next;
	return copy;
}

 
const NATIVE_NAMES = (): Record< string, string > => ( {
	submitText: __( 'Submit button text', 'blubiq' ),
	stepPrevious: __( '“Back” button', 'blubiq' ),
	stepNext: __( '“Next” button', 'blubiq' ),
	successMessage: __( 'Message after submitting', 'blubiq' ),
	'actions.autoReply.subject': __( 'Auto-reply: subject', 'blubiq' ),
	'actions.autoReply.message': __( 'Auto-reply: message', 'blubiq' ),
	'link.title': __( 'Link title', 'blubiq' ),
	'image.alt': __( 'Image alt text', 'blubiq' ),
	caption: __( 'Caption', 'blubiq' ),
	label: __( 'Label', 'blubiq' ),
	text: __( 'Text', 'blubiq' ),
} );

 
const FIELD_NAMES = (): Record< string, string > => ( {
	label: __( 'label', 'blubiq' ),
	placeholder: __( 'placeholder text', 'blubiq' ),
	help: __( 'help', 'blubiq' ),
} );








export function textLabel(
	path: string,
	defs: Record< string, PropDef >,
	values: Bag
): string {
	const native = NATIVE_NAMES()[ path ];
	if ( native ) {
		return native;
	}
	const [ top, ...rest ] = path.split( '.' );
	
	if ( top === 'fields' && rest.length >= 2 ) {
		const index = Number( rest[ 0 ] );
		const field = ( values.fields as Bag[] | undefined )?.[ index ];
		const name = plain( field?.label ) || String( field?.name ?? '' );
		const what =
			rest[ 1 ] === 'options'
				? sprintf(
						/* translators: %d: Choice number. */
						__( 'choice %d', 'blubiq' ),
						Number( rest[ 2 ] ) + 1
					)
				: ( FIELD_NAMES()[ rest[ 1 ] ] ?? rest[ 1 ] );
		return sprintf(
			/* translators: 1: Field number, 2: Field name, 3: Which text. */
			__( 'Field %1$d “%2$s” · %3$s', 'blubiq' ),
			index + 1,
			name,
			what
		);
	}
	const def = defs[ top ];
	const base = def?.label ?? top;
	if ( ! rest.length ) {
		return base;
	}
	if ( def?.type === 'repeater' && /^\d+$/.test( rest[ 0 ] ) ) {
		const index = Number( rest[ 0 ] );
		const item = ( values[ top ] as Bag[] | undefined )?.[ index ];
		const title =
			( def.itemLabel && plain( item?.[ def.itemLabel ] ) ) ||
			sprintf(
				/* translators: %d: Item number. */
				__( 'Item %d', 'blubiq' ),
				index + 1
			);
		const field = def.fields?.[ rest[ 1 ] ];
		const sub = rest.slice( 2 ).join( '.' );
		let name = field?.label ?? rest[ 1 ] ?? '';
		if ( sub === 'title' ) {
			name = sprintf(
				/* translators: %s: Link name. */
				__( '%s: link title', 'blubiq' ),
				name
			);
		} else if ( sub === 'alt' ) {
			name = sprintf(
				/* translators: %s: Image name. */
				__( '%s: alt text', 'blubiq' ),
				name
			);
		}
		return `${ title } · ${ name }`;
	}
	if ( rest.join( '.' ) === 'title' ) {
		return sprintf(
			/* translators: %s: Link name. */
			__( '%s: link title', 'blubiq' ),
			base
		);
	}
	if ( rest.join( '.' ) === 'alt' ) {
		return sprintf(
			/* translators: %s: Image name. */
			__( '%s: alt text', 'blubiq' ),
			base
		);
	}
	return `${ base } · ${ rest.join( ' › ' ) }`;
}

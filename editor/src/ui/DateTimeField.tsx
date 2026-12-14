








import { useId, useLayoutEffect, useRef } from 'react';
import {
	DatePicker,
	digitsOf,
	isoFromDigits,
	parseTime,
	textFromIso,
	timeDigits,
	TimePicker,
} from '../../../runtime/src/picker';
import '../../../runtime/src/styles/picker.css';
import './picker.css';
import { pickerText } from './pickerText';
import { FieldLabel } from './InfoTip';

 
export function displayOf( kind: 'date' | 'time', value: string ): string {
	if ( ! value ) {
		return '';
	}
	return kind === 'date' ? textFromIso( value, 'dmy' ) : value;
}

 
export function valueOf( kind: 'date' | 'time', text: string ): string | null {
	if ( kind === 'date' ) {
		return isoFromDigits( digitsOf( text ), 'dmy' );
	}
	const digits = timeDigits( text );
	const { hour, minute } = parseTime( digits );
	if ( digits.length !== 4 || hour === null || minute === null ) {
		return null;
	}
	const pad = ( n: number ) => String( n ).padStart( 2, '0' );
	return `${ pad( hour ) }:${ pad( minute ) }`;
}

interface Props {
	kind: 'date' | 'time';
	label: string;
	help?: React.ReactNode;
	 
	info?: string;
	 
	value: string;
	onChange: ( value: string | undefined ) => void;
	 
	min?: string;
	max?: string;
	 
	step?: number;
	 
	disabled?: boolean;
	 
	hideLabel?: boolean;
}

function PickerField( {
	kind,
	label,
	help,
	info,
	value,
	onChange,
	min,
	max,
	step,
	disabled = false,
	hideLabel = false,
}: Props ) {
	const id = useId();
	const host = useRef< HTMLDivElement >( null );
	const input = useRef< HTMLInputElement | null >( null );
	const picker = useRef< DatePicker | TimePicker | null >( null );
	const change = useRef( onChange );
	change.current = onChange;

	
	useLayoutEffect( () => {
		const wrapper = document.createElement( 'div' );
		wrapper.className = `zz-picker zz-picker--${ kind }`;
		const field = document.createElement( 'input' );
		field.id = `${ id }-input`;
		field.type = 'text';
		field.inputMode = 'numeric';
		field.autocomplete = 'off';
		field.className = 'components-text-control__input zz-picker__input';
		field.placeholder = kind === 'date' ? 'GG/MM/AAAA' : 'HH:MM';
		field.dataset.zzPicker = kind;
		field.dataset.zzOrder = 'dmy';
		field.value = displayOf( kind, value );
		
		if ( step && step > 1 ) {
			field.dataset.zzStep = String( step );
		}
		if ( help ) {
			field.setAttribute( 'aria-describedby', `${ id }-help` );
		}
		wrapper.append( field );
		host.current?.append( wrapper );
		input.current = field;
		picker.current =
			kind === 'date'
				? new DatePicker( field, pickerText() )
				: new TimePicker( field, pickerText() );
		
		const update = () => {
			const next = valueOf( kind, field.value );
			if ( field.value === '' ) {
				change.current( undefined );
			} else if ( next !== null ) {
				change.current( next );
			}
		};
		field.addEventListener( 'change', update );
		return () => {
			picker.current?.hide();
			field.removeEventListener( 'change', update );
			wrapper.remove();
			picker.current = null;
		};
		
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [] );

	
	useLayoutEffect( () => {
		const field = input.current;
		if ( ! field ) {
			return;
		}
		const set = ( key: 'zzMin' | 'zzMax', next?: string ) => {
			if ( next ) {
				field.dataset[ key ] = next;
			} else {
				delete field.dataset[ key ];
			}
		};
		set( 'zzMin', min );
		set( 'zzMax', max );
		field.disabled = disabled;
		const text = displayOf( kind, value );
		if (
			field.ownerDocument.activeElement !== field &&
			field.value !== text
		) {
			field.value = text;
			if ( picker.current ) {
				picker.current.committed = text;
			}
		}
	} );

	return (
		<div className="zz-field zz-picker-field">
			{ info && ! hideLabel ? (
				<FieldLabel
					label={ label }
					info={ info }
					htmlFor={ `${ id }-input` }
				/>
			) : (
				<label
					className={
						hideLabel ? 'screen-reader-text' : 'zz-field__label'
					}
					htmlFor={ `${ id }-input` }
				>
					{ label }
				</label>
			) }
			<div ref={ host } />
			{ help && (
				<p id={ `${ id }-help` } className="zz-field__help">
					{ help }
				</p>
			) }
		</div>
	);
}

 
export function DateField( props: Omit< Props, 'kind' | 'step' > ) {
	return <PickerField kind="date" { ...props } />;
}

 
export function TimeField(
	props: Omit< Props, 'kind' | 'min' | 'max' > & {
		min?: string;
		max?: string;
	}
) {
	return <PickerField kind="time" { ...props } />;
}

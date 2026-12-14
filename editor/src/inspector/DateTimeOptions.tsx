





import { useState } from 'react';
import { TextControl } from '../ui/TextControl';
import { LabelWithHelp } from '../ui/InfoTip';
import { __, sprintf, _x } from '../i18n';
import type { FormField } from './formFields';
import { resolveDateLimit } from '../../../runtime/src/dates';
import { Select } from '../ui/Select';
import { DateField, TimeField } from '../ui/DateTimeField';

interface Props {
	field: FormField;
	onChange: ( patch: Partial< FormField > ) => void;
}

type Mode = 'none' | 'today' | 'days' | 'date';

 
export function limitMode( value: string | undefined ): Mode {
	if ( ! value ) {
		return 'none';
	}
	if ( value === 'today' ) {
		return 'today';
	}
	return value.startsWith( 'today' ) ? 'days' : 'date';
}

 
export const limitDays = ( value: string | undefined ): number =>
	Math.abs( Number( /^today([+-]\d+)$/.exec( value ?? '' )?.[ 1 ] ?? 1 ) );

 
export const isPastLimit = ( value: string | undefined ): boolean =>
	/^today-\d+$/.test( value ?? '' );

 
export function limitsConflict( field: FormField, now = new Date() ): boolean {
	if ( ! field.min || ! field.max ) {
		return false;
	}
	if ( field.type === 'time' ) {
		return field.min > field.max;
	}
	const min = resolveDateLimit( field.min, now );
	const max = resolveDateLimit( field.max, now );
	return !! min && !! max && min > max;
}

function DateLimit( {
	kind,
	value,
	onChange,
}: {
	kind: 'min' | 'max';
	value: string | undefined;
	onChange: ( value: string | undefined ) => void;
} ) {
	
	const [ wanted, setWanted ] = useState< Mode | null >( null );
	const mode = value ? limitMode( value ) : ( wanted ?? 'none' );
	const first = kind === 'min';
	return (
		<>
			<Select
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={
					first
						? __( 'Earliest possible date', 'blubiq' )
						: __( 'Latest possible date', 'blubiq' )
				}
				value={ mode }
				options={ [
					{
						value: 'none',
						label: __( 'No limit', 'blubiq' ),
					},
					{
						value: 'today',
						label: first
							? __( 'From today', 'blubiq' )
							: __( 'Until today', 'blubiq' ),
					},
					{
						value: 'days',
						label: first
							? __( 'From a number of days from today', 'blubiq' )
							: __(
									'Until a number of days from today',
									'blubiq'
								),
					},
					{
						value: 'date',
						label: first
							? __( 'From a specific date', 'blubiq' )
							: __( 'Until a specific date', 'blubiq' ),
					},
				] }
				onChange={ ( next ) => {
					const values: Record< string, string | undefined > = {
						none: undefined,
						today: 'today',
						
						days: 'today+1',
						date: undefined,
					};
					setWanted( next as Mode );
					onChange( values[ next ] );
				} }
			/>
			{ mode === 'days' && (
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					type="number"
					min={ 1 }
					max={ 3650 }
					label={
						<LabelWithHelp
							label={
								isPastLimit( value )
									? __( 'Days before today', 'blubiq' )
									: __( 'Days from today', 'blubiq' )
							}
							help={
								first
									? __(
											'1 = from tomorrow. The calendar updates itself every day.',
											'blubiq'
										)
									: undefined
							}
						/>
					}
					value={ String( limitDays( value ) ) }
					onChange={ ( days ) => {
						const n = Math.max(
							1,
							Math.min( 3650, Math.round( Number( days ) || 1 ) )
						);
						
						onChange(
							`today${ isPastLimit( value ) ? '-' : '+' }${ n }`
						);
					} }
				/>
			) }
			{ mode === 'date' && (
				<DateField
					label={
						first
							? __( 'From the day', 'blubiq' )
							: __( 'Until the day', 'blubiq' )
					}
					value={ value ?? '' }
					onChange={ ( date ) => onChange( date ) }
				/>
			) }
		</>
	);
}

 
function stepLabel( step: number ): string {
	if ( step === 1 ) {
		return __( 'Every minute', 'blubiq' );
	}
	if ( step === 60 ) {
		return __( 'Whole hours only', 'blubiq' );
	}
	/* translators: %d: Interval in minutes. */
	return sprintf( __( 'Every %d minutes', 'blubiq' ), step );
}

export function DateTimeOptions( { field, onChange }: Props ) {
	const isTime = field.type === 'time';
	return (
		<>
			{ limitsConflict( field ) && (
				<p className="zz-field__help is-error" role="alert">
					{ isTime
						? __(
								'"From" comes after "To": no time can be chosen and the form can’t be submitted.',
								'blubiq'
							)
						: __(
								'The earliest date comes after the latest: no date can be chosen and the form can’t be submitted.',
								'blubiq'
							) }
				</p>
			) }
			<Select
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Picker', 'blubiq' ) }
				help={
					field.picker === 'native'
						? __(
								'The browser’s own: it looks different from one browser to another and doesn’t follow the site’s colors.',
								'blubiq'
							)
						: __(
								'blubiq’s own: you can type just the digits and it opens a calendar (or hour and minute columns) with the site’s colors.',
								'blubiq'
							)
				}
				value={ field.picker === 'native' ? 'native' : 'custom' }
				options={ [
					{
						value: 'custom',
						label: __( 'blubiq (recommended)', 'blubiq' ),
					},
					{
						value: 'native',
						label: __( 'Browser’s', 'blubiq' ),
					},
				] }
				onChange={ ( picker ) =>
					onChange( {
						picker: picker === 'native' ? 'native' : undefined,
					} )
				}
			/>
			{ ! isTime && (
				<>
					<DateLimit
						kind="min"
						value={ field.min }
						onChange={ ( min ) => onChange( { min } ) }
					/>
					<DateLimit
						kind="max"
						value={ field.max }
						onChange={ ( max ) => onChange( { max } ) }
					/>
				</>
			) }
			{ isTime && (
				<>
					<TimeField
						label={ _x(
							'From',
							'time start, feminine plural',
							'blubiq'
						) }
						value={ field.min ?? '' }
						onChange={ ( min ) => onChange( { min } ) }
					/>
					<TimeField
						label={ _x(
							'To',
							'time end, feminine plural',
							'blubiq'
						) }
						value={ field.max ?? '' }
						onChange={ ( max ) => onChange( { max } ) }
					/>
					<Select
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Suggested minutes', 'blubiq' ) }
						value={ String( field.step ?? 1 ) }
						options={ [ 1, 5, 10, 15, 30, 60 ].map( ( step ) => ( {
							value: String( step ),
							label: stepLabel( step ),
						} ) ) }
						onChange={ ( step ) =>
							onChange( {
								step: step === '1' ? undefined : Number( step ),
							} )
						}
					/>
				</>
			) }
		</>
	);
}

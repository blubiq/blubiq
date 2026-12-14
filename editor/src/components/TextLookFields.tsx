





import { __, _x } from '../i18n';
import { ResponsiveField } from './DeviceMark';
import type { Device } from '../../../schema/breakpoints';
import { UnitSlider } from '../inspector/Dimensions';
import { weightOptions } from '../inspector/styleFields';
import { Choice } from '../ui/controls';
import { Select } from '../ui/Select';

type Measure = number | string;
export type Responsive< T > = T | Partial< Record< Device, T > >;

 
export interface TextLook {
	weight?: number;
	lineHeight?: Responsive< Measure >;
	letterSpacing?: Responsive< string >;
	wordSpacing?: Responsive< string >;
	transform?: string;
	style?: string;
	decoration?: string;
}

 
export const RESPONSIVE_LOOK = [
	'lineHeight',
	'letterSpacing',
	'wordSpacing',
] as const;







export function atDevice< T >(
	value: Responsive< T > | undefined,
	device: Device = 'desktop'
): T | undefined {
	if ( value === undefined || value === null ) {
		return undefined;
	}
	if ( typeof value === 'object' ) {
		return ( value as Partial< Record< Device, T > > )[ device ];
	}
	return device === 'desktop' ? ( value as T ) : undefined;
}









export function withDevice< T >(
	value: Responsive< T > | undefined,
	device: Device,
	next: T | undefined
): Responsive< T > | undefined {
	
	if ( typeof next === 'string' && /^clamp\(/i.test( next ) ) {
		return next;
	}
	let map: Partial< Record< Device, T > > = {};
	if ( value !== undefined && value !== null ) {
		map =
			typeof value === 'object'
				? { ...( value as Partial< Record< Device, T > > ) }
				: { desktop: value as T };
	}
	if ( next === undefined || next === '' ) {
		delete map[ device ];
	} else {
		map[ device ] = next;
	}
	const keys = Object.keys( map );
	if ( ! keys.length ) {
		return undefined;
	}
	return keys.length === 1 && map.desktop !== undefined ? map.desktop : map;
}











export function TextLookFields( {
	value,
	device,
	placeholder = {},
	onChange,
}: {
	value: TextLook;
	device?: Device;
	placeholder?: Partial< Record< keyof TextLook, string > >;
	onChange: ( field: keyof TextLook, next: unknown ) => void;
} ) {
	const measure = ( field: ( typeof RESPONSIVE_LOOK )[ number ] ) =>
		device
			? atDevice( value[ field ] as Responsive< Measure >, device )
			: ( value[ field ] as Measure | undefined );
	const setMeasure = (
		field: ( typeof RESPONSIVE_LOOK )[ number ],
		next: Measure | undefined
	) =>
		onChange(
			field,
			device
				? withDevice(
						value[ field ] as Responsive< Measure >,
						device,
						next
					)
				: next
		);
	return (
		<div className="zz-text-look">
			<Select
				label={ __( 'Size', 'blubiq' ) }
				value={ value.weight ? String( value.weight ) : '' }
				options={ [
					{
						value: '',
						label: placeholder.weight ?? __( 'Default', 'blubiq' ),
					},
					...weightOptions().map( ( o ) => ( {
						value: String( o.value ),
						label: o.label,
					} ) ),
				] }
				onChange={ ( next ) =>
					onChange( 'weight', next ? Number( next ) : undefined )
				}
			/>
			<ResponsiveField active={ !! device }>
				<UnitSlider
					label={ __( 'Line height', 'blubiq' ) }
					help={ __(
						'The space between lines. Without a unit it’s a multiple of the text size (1.5 = one and a half times): this way it stays right on every device.',
						'blubiq'
					) }
					units={ [ 'none', 'px', 'em', 'rem' ] }
					ranges={ {
						none: { min: 0.8, max: 3, step: 0.05 },
						px: { min: 8, max: 200, step: 1 },
						em: { min: 0.8, max: 3, step: 0.05 },
						rem: { min: 0.5, max: 10, step: 0.05 },
					} }
					value={ measure( 'lineHeight' ) }
					placeholder={ placeholder.lineHeight }
					custom
					fluidAnywhere={ ! device }
					onChange={ ( next ) => setMeasure( 'lineHeight', next ) }
				/>
			</ResponsiveField>
			<ResponsiveField active={ !! device }>
				<UnitSlider
					label={ __( 'Letter spacing', 'blubiq' ) }
					units={ [ 'px', 'em' ] }
					ranges={ {
						px: { min: -5, max: 20, step: 0.1 },
						em: { min: -0.2, max: 1, step: 0.01 },
					} }
					value={ measure( 'letterSpacing' ) }
					placeholder={ placeholder.letterSpacing }
					custom
					fluidAnywhere={ ! device }
					onChange={ ( next ) =>
						setMeasure(
							'letterSpacing',
							next === undefined ? undefined : String( next )
						)
					}
				/>
			</ResponsiveField>
			<ResponsiveField active={ !! device }>
				<UnitSlider
					label={ __( 'Word spacing', 'blubiq' ) }
					units={ [ 'px', 'em' ] }
					ranges={ {
						px: { min: -10, max: 40, step: 0.5 },
						em: { min: -0.5, max: 2, step: 0.05 },
					} }
					value={ measure( 'wordSpacing' ) }
					placeholder={ placeholder.wordSpacing }
					custom
					fluidAnywhere={ ! device }
					onChange={ ( next ) =>
						setMeasure(
							'wordSpacing',
							next === undefined ? undefined : String( next )
						)
					}
				/>
			</ResponsiveField>
			<Select
				label={ __( 'Transform', 'blubiq' ) }
				value={ value.transform ?? '' }
				options={ [
					{
						value: '',
						label:
							placeholder.transform ?? __( 'Default', 'blubiq' ),
					},
					{ value: 'none', label: __( 'As written', 'blubiq' ) },
					{
						value: 'uppercase',
						label: __( 'ALL UPPERCASE', 'blubiq' ),
					},
					{
						value: 'lowercase',
						label: __( 'all lowercase', 'blubiq' ),
					},
					{
						value: 'capitalize',
						label: __( 'Capitalize Each Word', 'blubiq' ),
					},
				] }
				onChange={ ( next ) =>
					onChange( 'transform', next || undefined )
				}
			/>
			<Choice
				label={ __( 'Style', 'blubiq' ) }
				variant="segmented"
				options={ [
					{ value: 'normal', label: __( 'Normal', 'blubiq' ) },
					{ value: 'italic', label: __( 'Italic', 'blubiq' ) },
					
					{ value: 'oblique', label: __( 'Oblique', 'blubiq' ) },
				] }
				value={ value.style ?? '' }
				onChange={ ( next ) => onChange( 'style', next || undefined ) }
			/>
			<Select
				label={ __( 'Decoration', 'blubiq' ) }
				value={ value.decoration ?? '' }
				options={ [
					{
						value: '',
						label:
							placeholder.decoration ??
							_x(
								'Default',
								'feminine, language or icon',
								'blubiq'
							),
					},
					{
						value: 'none',
						label: _x( 'None', 'feminine', 'blubiq' ),
					},
					{
						value: 'underline',
						label: __( 'Underline', 'blubiq' ),
					},
					{ value: 'overline', label: __( 'Overline', 'blubiq' ) },
					{
						value: 'line-through',
						label: __( 'Strikethrough', 'blubiq' ),
					},
				] }
				onChange={ ( next ) =>
					onChange( 'decoration', next || undefined )
				}
			/>
		</div>
	);
}

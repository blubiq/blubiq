











import { useId, useState } from 'react';
import { Button } from '../ui/Button';
import { __, sprintf, _x } from '../i18n';
import type { Device } from '../../../schema/breakpoints';
import type { FontToken } from '../design/fonts';
import { editedFont, FontChoiceField } from '../inspector/FontField';
import { UnitSlider } from '../inspector/Dimensions';
import { getEditorStore, useEditorStore } from '../store';
import { Collapse } from '../ui/Collapse';
import { Icon } from '../ui/Icon';
import { LabelWithHelp } from '../ui/InfoTip';
import { Tooltip } from '../ui/Tooltip';
import { ResponsiveField } from './DeviceMark';
import {
	atDevice,
	type Responsive,
	type TextLook,
	TextLookFields,
	withDevice,
} from './TextLookFields';

 
export type Typography = TextLook & {
	font?: string;
	size?: Responsive< string >;
};

type Fonts = Record< string, FontToken >;

export function TypographyControl( {
	label,
	help,
	value,
	tokens,
	inherited,
	fontRequired = false,
	onChange,
	onFont,
}: {
	label: string;
	help?: string;
	value: Typography;
	 
	tokens: unknown;
	 
	inherited?: string;
	 
	fontRequired?: boolean;
	 
	onChange: ( field: keyof Typography, next: unknown ) => void;
	



	onFont: ( key: string | undefined, fonts: Fonts ) => void;
} ) {
	const [ open, setOpen ] = useState( false );
	const id = useId();
	const device = useEditorStore( ( s ) => s.device ) as Device;
	const fonts =
		( tokens as { typography?: { fonts?: Fonts } } | undefined )?.typography
			?.fonts ?? {};
	const own = Object.entries( value ).filter(
		( [ field, each ] ) =>
			each !== undefined && ! ( fontRequired && field === 'font' )
	).length;
	
	
	const global = fontRequired || own === 0;
	
	const family = value.font ? fonts[ value.font ]?.family : inherited;
	const size = atDevice( value.size, device );
	let using = '';
	if ( family ) {
		using = size
			? sprintf(
					/* translators: 1: Font family, 2: Size, e.g. 1rem. */
					__( 'In use: %1$s · %2$s', 'blubiq' ),
					family,
					size
				)
			: sprintf(
					/* translators: %s: Font family. */
					__( 'In use: %s', 'blubiq' ),
					family
				);
	}
	return (
		<div className="zz-field zz-effect-field zz-typography-field">
			<div className="zz-color__row">
				<span className="zz-field__label">
					<LabelWithHelp label={ label } help={ help } />
				</span>
				<div className="zz-color__controls">
					<Tooltip
						text={
							global
								? __(
										'Use the site typography: Global fonts',
										'blubiq'
									)
								: __( 'Open Global fonts', 'blubiq' )
						}
					>
						<Button
							size="small"
							className={ `zz-color__globe${
								global ? ' is-active' : ''
							}` }
							icon={ <Icon name="globe" size={ 16 } /> }
							aria-label={ __( 'Global fonts', 'blubiq' ) }
							onClick={ () =>
								getEditorStore()
									.getState()
									.openSiteSettings( 'fonts' )
							}
						/>
					</Tooltip>
					<Tooltip text={ __( 'Edit', 'blubiq' ) }>
						<Button
							size="small"
							className={ `zz-effect-field__edit${
								own ? ' is-set' : ''
							}` }
							icon={ <Icon name="pencil" size={ 15 } /> }
							aria-label={ sprintf(
								/* translators: %s: Field name, e.g. Typography. */
								__( 'Edit: %s', 'blubiq' ),
								label
							) }
							aria-expanded={ open }
							aria-controls={ id }
							isPressed={ open }
							onClick={ () => setOpen( ! open ) }
						/>
					</Tooltip>
				</div>
			</div>
			{ using && <p className="zz-color__note">{ using }</p> }
			<Collapse open={ open } id={ id }>
				<div className="zz-effect-field__panel zz-stagger">
					<FontChoiceField
						label={ __( 'Typeface', 'blubiq' ) }
						value={ value.font }
						tokens={ tokens }
						inherited={ inherited }
						inheritedNote={ __( 'Like the site text', 'blubiq' ) }
						required={ fontRequired }
						onChoose={ ( key, token ) =>
							onFont(
								key,
								token && key ? { [ key ]: token } : {}
							)
						}
						onEditGlobal={ ( key, font ) =>
							onFont( value.font, {
								[ key ]: editedFont( fonts[ key ], font ),
							} )
						}
					/>
					<ResponsiveField active>
						<UnitSlider
							label={ _x(
								'Size',
								'typography, font size',
								'blubiq'
							) }
							units={ [ 'px', 'rem', 'em', 'vw' ] }
							ranges={ {
								px: { min: 8, max: 120, step: 1 },
								rem: { min: 0.5, max: 8, step: 0.05 },
								em: { min: 0.5, max: 8, step: 0.05 },
								vw: { min: 0.5, max: 12, step: 0.1 },
							} }
							custom
							value={ atDevice( value.size, device ) }
							onChange={ ( next ) =>
								onChange(
									'size',
									withDevice(
										value.size,
										device,
										next === undefined
											? undefined
											: String( next )
									)
								)
							}
						/>
					</ResponsiveField>
					<TextLookFields
						value={ value }
						device={ device }
						onChange={ ( field, next ) => onChange( field, next ) }
					/>
				</div>
			</Collapse>
		</div>
	);
}

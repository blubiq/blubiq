






import { useEffect, useState } from 'react';
import { HexAlphaColorPicker, HexColorPicker } from 'react-colorful';
import { colord } from 'colord';
import { __ } from '../i18n';
import { CopyButton } from './CopyButton';
import './base-control.css';

export type ColorFormat = 'hex' | 'rgb' | 'hsl';








export function colorText(
	color: string,
	format: ColorFormat,
	alpha: boolean
): string {
	const parsed = colord( color );
	if ( ! parsed.isValid() ) {
		return color;
	}
	const value = alpha ? parsed : parsed.alpha( 1 );
	if ( format === 'rgb' ) {
		return value.toRgbString();
	}
	if ( format === 'hsl' ) {
		return value.toHslString();
	}
	return value.toHex();
}







export function parseColor( text: string, alpha: boolean ): string | null {
	const raw = text.trim();
	const parsed = colord( /^[0-9a-f]{3,8}$/i.test( raw ) ? `#${ raw }` : raw );
	if ( ! parsed.isValid() ) {
		return null;
	}
	return ( alpha ? parsed : parsed.alpha( 1 ) ).toHex();
}

export function ColorPicker( {
	color = '#000000',
	enableAlpha = false,
	copyFormat = 'hex',
	onChange,
	className,
}: {
	color?: string;
	enableAlpha?: boolean;
	copyFormat?: ColorFormat;
	onChange: ( hex: string ) => void;
	className?: string;
} ) {
	const hex = parseColor( color, enableAlpha ) ?? '#000000';
	const shown = colorText( hex, copyFormat, enableAlpha );
	const [ text, setText ] = useState( shown );
	
	useEffect( () => setText( shown ), [ shown ] );
	const Picker = enableAlpha ? HexAlphaColorPicker : HexColorPicker;
	return (
		<div
			className={ [ 'components-color-picker zz-color-picker', className ]
				.filter( Boolean )
				.join( ' ' ) }
		>
			<Picker color={ hex } onChange={ onChange } />
			<div>
				<div className="components-flex">
					<div className="components-input-control components-input-base">
						<div className="components-input-control__container">
							<input
								className="components-input-control__input"
								value={ text }
								spellCheck={ false }
								aria-label={ __( 'Color', 'blubiq' ) }
								onChange={ ( event ) => {
									setText( event.target.value );
									const next = parseColor(
										event.target.value,
										enableAlpha
									);
									if ( next ) {
										onChange( next );
									}
								} }
								onBlur={ () => setText( shown ) }
							/>
							<span
								className="components-input-control__backdrop"
								aria-hidden
							/>
						</div>
					</div>
				</div>
				<div className="components-h-stack">
					<CopyButton
						value={ shown }
						label={ __( 'Copy color', 'blubiq' ) }
					/>
				</div>
			</div>
		</div>
	);
}








export function ColorIndicator( {
	colorValue,
	className,
}: {
	colorValue?: string;
	className?: string;
} ) {
	return (
		<span
			className={ [ 'component-color-indicator', className ]
				.filter( Boolean )
				.join( ' ' ) }
			style={ { background: colorValue } }
		/>
	);
}

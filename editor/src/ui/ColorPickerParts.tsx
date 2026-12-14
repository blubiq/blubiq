







import { useEffect, useId, useState } from 'react';
import { ColorPicker } from './ColorPicker';
import { __ } from '../i18n';
import { Select } from './Select';
import { CopyButton } from './CopyButton';
import { baseHex, cmykText, cmykToHex, hexToCmyk, type Cmyk } from './cmyk';
import { Tooltip } from './Tooltip';
import './color-picker.css';

 
export interface ColorDot {
	key: string;
	color: string;
	label: string;
}

 
type ColorFormat = 'hex' | 'rgb' | 'hsl' | 'cmyk';









export function ColorDots( {
	colors,
	selected,
	onPick,
}: {
	colors: ColorDot[];
	selected?: ( key: string ) => boolean;
	onPick: ( key: string ) => void;
} ) {
	return (
		<div className="zz-colorpick__dots">
			{ colors.map( ( item ) => (
				<Tooltip key={ item.key } text={ item.label }>
					<button
						type="button"
						className="zz-colorpick__dot"
						style={ { background: item.color } }
						aria-label={ item.label }
						aria-pressed={
							selected ? selected( item.key ) : undefined
						}
						
						onMouseDown={ ( event ) => event.preventDefault() }
						onClick={ () => onPick( item.key ) }
					/>
				</Tooltip>
			) ) }
		</div>
	);
}













export function ColorFree( {
	color,
	onChange,
	enableAlpha = false,
	label = __( 'Custom color', 'blubiq' ),
	headClass = 'zz-colorpick__label',
}: {
	color: string;
	onChange: ( color: string ) => void;
	enableAlpha?: boolean;
	label?: string;
	headClass?: string;
} ) {
	const [ format, setFormat ] = useState< ColorFormat >( 'hex' );
	return (
		<div
			className={ `zz-colorpick__free${
				format === 'cmyk' ? ' is-cmyk' : ''
			}` }
		>
			<div className="zz-colorpick__head">
				<p className={ headClass }>{ label }</p>
				<div className="zz-colorpick__format">
					<Select
						compact
						aria-label={ __( 'Color format', 'blubiq' ) }
						hideLabelFromVision
						search="off"
						value={ format }
						options={ [
							{ value: 'hex', label: 'Hex' },
							{ value: 'rgb', label: 'RGB' },
							{ value: 'hsl', label: 'HSL' },
							{ value: 'cmyk', label: 'CMYK' },
						] }
						onChange={ ( next ) =>
							setFormat( next as ColorFormat )
						}
					/>
				</div>
			</div>
			<ColorPicker
				key={ format }
				color={ color }
				enableAlpha={ enableAlpha }
				copyFormat={ format === 'cmyk' ? 'hex' : format }
				onChange={ ( next ) => onChange( next.toLowerCase() ) }
			/>
			{ format === 'cmyk' && (
				<CmykFields color={ color } onChange={ onChange } />
			) }
		</div>
	);
}









function CmykFields( {
	color,
	onChange,
}: {
	color: string;
	onChange: ( color: string ) => void;
} ) {
	const id = useId();
	const [ draft, setDraft ] = useState< Cmyk >( () => hexToCmyk( color ) );
	
	useEffect( () => {
		if ( baseHex( color ) !== cmykToHex( draft ) ) {
			setDraft( hexToCmyk( color ) );
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ color ] );
	const alpha = color.trim().replace( /^#/, '' ).slice( 6, 8 );
	const set = ( key: keyof Cmyk, raw: string ) => {
		const value = Math.max( 0, Math.min( 100, parseInt( raw, 10 ) || 0 ) );
		const next = { ...draft, [ key ]: value };
		setDraft( next );
		onChange( cmykToHex( next ) + alpha );
	};
	const names: [ keyof Cmyk, string, string ][] = [
		[ 'c', 'C', __( 'Cyan (%)', 'blubiq' ) ],
		[ 'm', 'M', __( 'Magenta (%)', 'blubiq' ) ],
		[ 'y', 'Y', __( 'Yellow (%)', 'blubiq' ) ],
		[ 'k', 'K', __( 'Black (%)', 'blubiq' ) ],
	];
	return (
		<div className="zz-colorpick__cmyk">
			{ names.map( ( [ key, short, name ] ) => (
				<label
					key={ key }
					className="zz-colorpick__cmyk-field"
					htmlFor={ `${ id }-${ key }` }
				>
					<span aria-hidden="true">{ short }</span>
					<input
						id={ `${ id }-${ key }` }
						type="number"
						min={ 0 }
						max={ 100 }
						value={ draft[ key ] }
						aria-label={ name }
						onChange={ ( event ) => set( key, event.target.value ) }
					/>
				</label>
			) ) }
			<CopyButton
				value={ cmykText( draft ) }
				label={ __( 'Copy the CMYK code', 'blubiq' ) }
			/>
		</div>
	);
}

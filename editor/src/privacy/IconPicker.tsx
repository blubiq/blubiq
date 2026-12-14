





import { useState } from 'react';
import { __, _x } from '../i18n';
import { BuilderIcon, IconPickerModal } from '../inspector/IconField';
import { Choice } from '../ui/controls';
import { PvSwitch } from './AppearanceControls';
import { PIcon } from './icons';

 
export interface OwnIcon {
	value: string;
	label: string;
}










export function IconPicker( {
	value,
	onChange,
	options,
	label = __( 'Icon', 'blubiq' ),
}: {
	value: string;
	onChange: ( icon: string ) => void;
	options: OwnIcon[];
	label?: string;
} ) {
	const own = options.map( ( item ) => item.value );
	const custom = ! own.includes( value );
	const [ mode, setMode ] = useState< 'default' | 'custom' >(
		custom ? 'custom' : 'default'
	);
	const [ picking, setPicking ] = useState( false );
	return (
		<div className="zz-field zz-pv-toolbar__icon">
			<span className="zz-field__label">{ label }</span>
			<PvSwitch
				items={ [
					[
						'default',
						_x( 'Default', 'feminine, language or icon', 'blubiq' ),
					],
					[ 'custom', _x( 'Custom', 'feminine', 'blubiq' ) ],
				] }
				value={ mode }
				onChange={ ( next ) => {
					setMode( next );
					if ( next === 'default' && custom ) {
						onChange( own[ 0 ] );
					}
					if ( next === 'custom' && ! custom ) {
						setPicking( true );
					}
				} }
				label={ __( 'Default or custom icon', 'blubiq' ) }
			/>
			{ mode === 'default' && options.length > 1 && (
				<Choice
					label={ __( 'Suggested icon', 'blubiq' ) }
					hideLabel
					variant="segmented"
					allowUnset={ false }
					value={ custom ? '' : value }
					options={ options }
					onChange={ onChange }
				/>
			) }
			{ mode === 'custom' && (
				<button
					type="button"
					className="zz-pv-toolbar__own zz-glow"
					onClick={ () => setPicking( true ) }
				>
					<span
						className="zz-pv-toolbar__own-icon"
						aria-hidden="true"
					>
						{ custom ? (
							<BuilderIcon name={ value } />
						) : (
							<PIcon name="plus" size={ 20 } />
						) }
					</span>
					<span>
						{ custom
							? __( 'Change the icon', 'blubiq' )
							: __( 'Choose an icon', 'blubiq' ) }
					</span>
				</button>
			) }
			{ picking && (
				<IconPickerModal
					value={ custom ? value : '' }
					onPick={ ( icon ) => {
						onChange( icon );
						setPicking( false );
					} }
					onClose={ () => {
						setPicking( false );
						if ( ! custom ) {
							setMode( 'default' );
						}
					} }
				/>
			) }
		</div>
	);
}

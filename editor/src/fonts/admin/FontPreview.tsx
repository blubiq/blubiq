









import { createContext, useContext, useId, useMemo, useState } from 'react';
import { __, sprintf, _x } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { Select } from '../../ui/Select';
import { Switch } from '../../ui/Switch';
import { Tooltip } from '../../ui/Tooltip';
import { Pill } from './parts';
import {
	type Face,
	faceWeights,
	type FontStyle,
	hasStyle,
	nearestWeight,
	weightName,
} from './weights';

 
export const SIZE_MIN = 12;
export const SIZE_MAX = 120;
const SIZE_DEFAULT = 44;

 
export const defaultSample = (): string =>
	__( 'The quick brown fox jumps over the lazy dog. 0123456789', 'blubiq' );

interface PreviewSettings {
	text: string;
	size: number;
	setText: ( text: string ) => void;
	setSize: ( size: number ) => void;
}

const PreviewContext = createContext< PreviewSettings | null >( null );







export function PreviewProvider( { children }: { children: React.ReactNode } ) {
	const [ text, setText ] = useState( defaultSample );
	const [ size, setSize ] = useState( SIZE_DEFAULT );
	const value = useMemo(
		() => ( { text, size, setText, setSize } ),
		[ text, size ]
	);
	return (
		<PreviewContext.Provider value={ value }>
			{ children }
		</PreviewContext.Provider>
	);
}

 
function useSettings(): PreviewSettings {
	const shared = useContext( PreviewContext );
	const [ text, setText ] = useState( defaultSample );
	const [ size, setSize ] = useState( SIZE_DEFAULT );
	return shared ?? { text, size, setText, setSize };
}







export function FontPreview( {
	family,
	faces,
	note,
}: {
	family: string;
	faces: Face[];
	note?: React.ReactNode;
} ) {
	const id = useId();
	const { text, size, setText, setSize } = useSettings();
	const [ style, setStyle ] = useState< FontStyle >( 'normal' );
	const [ weight, setWeight ] = useState( 400 );

	
	const both = hasStyle( faces, 'normal' ) && hasStyle( faces, 'italic' );
	let shownStyle = style;
	if ( faces.length && ! hasStyle( faces, style ) ) {
		shownStyle = style === 'normal' ? 'italic' : 'normal';
	}
	const weights = faceWeights( faces, shownStyle );
	const shownWeight = weights.includes( weight )
		? weight
		: nearestWeight( weights, weight );
	const sample = defaultSample();

	return (
		<div className="zz-fonts-preview">
			<div className="zz-fonts-preview__controls">
				<div className="zz-fonts-preview__field">
					<label
						className="zz-field__label"
						htmlFor={ `${ id }-text` }
					>
						{ __( 'Preview text', 'blubiq' ) }
					</label>
					<div className="zz-fonts-preview__text">
						<input
							id={ `${ id }-text` }
							type="text"
							value={ text }
							placeholder={ sample }
							autoComplete="off"
							onChange={ ( event ) =>
								setText( event.target.value )
							}
						/>
						{ text !== sample && (
							<Tooltip text={ __( 'Default text', 'blubiq' ) }>
								<button
									type="button"
									className="zz-fonts-icon-button"
									aria-label={ __(
										'Back to the default text',
										'blubiq'
									) }
									onClick={ () => setText( sample ) }
								>
									<Icon name="undo" size={ 16 } />
								</button>
							</Tooltip>
						) }
					</div>
				</div>
				<div className="zz-fonts-preview__field zz-fonts-preview__size">
					<div className="zz-fonts-preview__size-head">
						<label
							className="zz-field__label"
							htmlFor={ `${ id }-size` }
						>
							{ _x( 'Size', 'typography, font size', 'blubiq' ) }
						</label>
						<output htmlFor={ `${ id }-size` }>
							{ sprintf(
								/* translators: %d: Text size in pixels. */
								__( '%d px', 'blubiq' ),
								size
							) }
						</output>
					</div>
					<input
						id={ `${ id }-size` }
						type="range"
						min={ SIZE_MIN }
						max={ SIZE_MAX }
						step={ 1 }
						value={ size }
						onChange={ ( event ) =>
							setSize( Number( event.target.value ) )
						}
					/>
				</div>
			</div>

			<div className="zz-fonts-preview__options">
				<Select
					className="zz-fonts-preview__weight"
					label={ __( 'Size', 'blubiq' ) }
					search="off"
					options={ ( weights.length
						? weights
						: [ shownWeight ]
					).map( ( each ) => ( {
						value: String( each ),
						label: weightName( each ),
					} ) ) }
					value={ String( shownWeight ) }
					onChange={ ( value ) => setWeight( Number( value ) ) }
				/>
				{ both && (
					<div className="zz-fonts-preview__italic">
						<span id={ `${ id }-italic` }>
							{ __( 'Italic', 'blubiq' ) }
						</span>
						<Switch
							checked={ shownStyle === 'italic' }
							onChange={ ( on ) =>
								setStyle( on ? 'italic' : 'normal' )
							}
							labelledBy={ `${ id }-italic` }
						/>
					</div>
				) }
				{ ! both && shownStyle === 'italic' && (
					<Pill tone="info">{ __( 'Italic only', 'blubiq' ) }</Pill>
				) }
			</div>

			<div
				className="zz-fonts-preview__sample"
				style={ {
					fontFamily: family,
					fontSize: `${ size }px`,
					fontWeight: shownWeight,
					fontStyle: shownStyle,
				} }
			>
				{ text.trim() ? text : sample }
			</div>
			{ note && <p className="zz-fonts-preview__note">{ note }</p> }
		</div>
	);
}

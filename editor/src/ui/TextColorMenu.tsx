








import { useState } from 'react';
import { Button } from './Button';
import { __ } from '../i18n';
import { colorName } from '../design/colorChoices';
import { ColorDots, ColorFree } from './ColorPickerParts';
import './text-color.css';

 
export interface RichTextColor {
	key: string;
	color: string;
	label: string;
}






export function tokenTextColors(
	tokens?: {
		colors?: Record< string, string >;
		labels?: { colors?: Record< string, string > };
	} | null
): RichTextColor[] {
	return Object.entries( tokens?.colors ?? {} )
		.filter( ( [ , color ] ) => typeof color === 'string' && color !== '' )
		.map( ( [ key, color ] ) => ( {
			key,
			color,
			label: tokens?.labels?.colors?.[ key ]?.trim() || colorName( key ),
		} ) );
}










export function TextColorMenu( {
	colors,
	onPick,
	initial = '#5b3f8c',
	remove = __( 'Remove the color', 'blubiq' ),
}: {
	colors: RichTextColor[];
	onPick: ( color: string ) => void;
	initial?: string;
	remove?: string;
} ) {
	const [ free, setFree ] = useState( initial );
	return (
		<div className="zz-textcolor">
			{ colors.length > 0 && (
				<>
					<p className="zz-textcolor__head">
						{ __( 'Site colors', 'blubiq' ) }
					</p>
					<ColorDots
						colors={ colors }
						onPick={ ( key ) =>
							onPick( `var(--zz-color-${ key })` )
						}
					/>
				</>
			) }
			<ColorFree
				color={ free }
				onChange={ setFree }
				headClass="zz-textcolor__head"
			/>
			<div className="zz-textcolor__actions">
				<Button
					variant="tertiary"
					size="compact"
					onMouseDown={ ( event: React.MouseEvent ) =>
						event.preventDefault()
					}
					onClick={ () => onPick( '' ) }
				>
					{ remove }
				</Button>
				<Button
					variant="primary"
					size="compact"
					onMouseDown={ ( event: React.MouseEvent ) =>
						event.preventDefault()
					}
					onClick={ () => onPick( free ) }
				>
					{ __( 'Apply', 'blubiq' ) }
				</Button>
			</div>
		</div>
	);
}

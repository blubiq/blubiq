






import { useId, useState } from 'react';
import { Button } from '../ui/Button';
import { __, sprintf, _x } from '../i18n';
import { Collapse } from '../ui/Collapse';
import { Choice } from '../ui/controls';
import { Icon } from '../ui/Icon';
import { LabelWithHelp } from '../ui/InfoTip';
import { Tooltip } from '../ui/Tooltip';
import { ColorControl } from './ColorControl';
import { UnitSlider } from './Dimensions';
import {
	FILTERS,
	type Filters,
	parseShadow,
	SHADOW_START,
	type ShadowParts,
	shadowCss,
	withFilter,
} from './shadowValue';












function EditorRow( {
	label,
	help,
	summary,
	set,
	onReset,
	children,
}: {
	label: string;
	help?: string;
	summary?: string;
	set: boolean;
	onReset: () => void;
	children: React.ReactNode;
} ) {
	const [ open, setOpen ] = useState( false );
	const id = useId();
	return (
		<div className="zz-field zz-effect-field">
			<div className="zz-color__row">
				<span className="zz-field__label">
					<LabelWithHelp label={ label } help={ help } />
					{ summary && (
						<span className="zz-effect-field__summary">
							{ summary }
						</span>
					) }
				</span>
				<div className="zz-color__controls">
					{ set && (
						<Tooltip text={ __( 'Reset', 'blubiq' ) }>
							<Button
								size="small"
								icon={ <Icon name="undo" size={ 15 } /> }
								aria-label={ sprintf(
									/* translators: %s: Field name, e.g. Shadow. */
									__( 'Reset: %s', 'blubiq' ),
									label
								) }
								onClick={ onReset }
							/>
						</Tooltip>
					) }
					<Tooltip text={ __( 'Edit', 'blubiq' ) }>
						<Button
							size="small"
							className={ `zz-effect-field__edit${
								set ? ' is-set' : ''
							}` }
							icon={ <Icon name="pencil" size={ 15 } /> }
							aria-label={ sprintf(
								/* translators: %s: Field name, e.g. Shadow. */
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
			<Collapse open={ open } id={ id }>
				<div className="zz-effect-field__panel zz-stagger">
					{ children }
				</div>
			</Collapse>
		</div>
	);
}












export function ShadowControl( {
	label,
	help,
	value,
	tokens,
	free,
	onChange,
}: {
	label: string;
	help?: string;
	value: unknown;
	tokens: { value: string | number; label: string }[];
	free: boolean;
	onChange: ( value: string | undefined ) => void;
} ) {
	const token = tokens.find( ( t ) => String( t.value ) === value );
	const parts = parseShadow( value ) ?? SHADOW_START;
	const change = ( patch: Partial< ShadowParts > ) =>
		onChange( shadowCss( { ...parts, ...patch } ) );
	const slider = (
		key: 'x' | 'y' | 'blur' | 'spread',
		text: string,
		min: number,
		max: number
	) => (
		<UnitSlider
			label={ text }
			units={ [ 'none' ] }
			ranges={ { none: { min, max, step: 1 } } }
			value={ parts[ key ] }
			onChange={ ( next ) =>
				change( { [ key ]: next === undefined ? 0 : Number( next ) } )
			}
		/>
	);
	return (
		<EditorRow
			label={ label }
			help={ help }
			summary={
				token
					? sprintf(
							/* translators: %s: Site shadow name, e.g. m. */
							__( 'site: %s', 'blubiq' ),
							token.label
						)
					: undefined
			}
			set={ value !== undefined && value !== '' }
			onReset={ () => onChange( undefined ) }
		>
			{ tokens.length > 0 && (
				<Choice
					label={ __( 'Site shadows', 'blubiq' ) }
					variant="segmented"
					options={ tokens.map( ( t ) => ( {
						value: String( t.value ),
						label: t.label,
					} ) ) }
					value={ token ? String( token.value ) : '' }
					onChange={ ( next ) => onChange( next || undefined ) }
				/>
			) }
			{ free && (
				<>
					<ColorControl
						label={ __( 'Color', 'blubiq' ) }
						value={ parts.color }
						free
						required
						onChange={ ( color ) => color && change( { color } ) }
					/>
					{ slider( 'x', __( 'Horizontal', 'blubiq' ), -100, 100 ) }
					{ slider( 'y', __( 'Vertical', 'blubiq' ), -100, 100 ) }
					{ slider(
						'blur',
						_x( 'Blur', 'verb, effect control', 'blubiq' ),
						0,
						100
					) }
					{ slider( 'spread', __( 'Spread', 'blubiq' ), -100, 100 ) }
					<Choice
						label={ __( 'Position', 'blubiq' ) }
						variant="segmented"
						allowUnset={ false }
						options={ [
							{
								value: 'outline',
								label: __( 'Outline', 'blubiq' ),
							},
							{ value: 'inset', label: __( 'Inset', 'blubiq' ) },
						] }
						value={ parts.inset ? 'inset' : 'outline' }
						onChange={ ( next ) =>
							change( { inset: next === 'inset' } )
						}
					/>
				</>
			) }
		</EditorRow>
	);
}

 
const filterLabels = (): Record< keyof Filters, string > => ( {
	blur: __( 'Blur', 'blubiq' ),
	brightness: __( 'Brightness', 'blubiq' ),
	contrast: __( 'Contrast', 'blubiq' ),
	saturate: __( 'Saturation', 'blubiq' ),
	hue: __( 'Hue', 'blubiq' ),
} );










export function FiltersControl( {
	label,
	help,
	value,
	onChange,
}: {
	label: string;
	help?: string;
	value: unknown;
	onChange: ( value: Filters | undefined ) => void;
} ) {
	const filters = (
		value && typeof value === 'object' ? value : undefined
	) as Filters | undefined;
	const labels = filterLabels();
	return (
		<EditorRow
			label={ label }
			help={ help }
			set={ !! filters }
			onReset={ () => onChange( undefined ) }
		>
			{ FILTERS.map( ( [ key, neutral, min, max, step ] ) => (
				<div key={ key } className={ `zz-filter zz-filter--${ key }` }>
					<UnitSlider
						label={ labels[ key ] }
						units={ [ 'none' ] }
						ranges={ { none: { min, max, step } } }
						value={ filters?.[ key ] ?? neutral }
						onChange={ ( next ) =>
							onChange(
								withFilter(
									filters,
									key,
									next === undefined
										? undefined
										: Number( next )
								)
							)
						}
					/>
				</div>
			) ) }
		</EditorRow>
	);
}

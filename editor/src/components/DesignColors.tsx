







import { useEffect, useState } from 'react';
import { Button } from '../ui/Button';
import { Dropdown } from '../ui/Popover';
import { __, sprintf } from '../i18n';
import type { TokensState } from '../api/types';
import {
	addColor,
	editableColors,
	isCustom,
	removeColor,
	tokenLabel,
	withLabel,
} from '../design/palette';
import { ColorFree } from '../ui/ColorPickerParts';
import { Icon } from '../ui/Icon';
import { Tooltip } from '../ui/Tooltip';

type Tokens = TokensState[ 'tokens' ];

 
export const isColor = ( value: string ) =>
	/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(
		value
	) || /^(rgb|rgba|hsl|hsla|oklch)\(.+\)$/.test( value );










function NameInput( {
	value,
	label,
	onCommit,
}: {
	value: string;
	label: string;
	onCommit: ( name: string ) => void;
} ) {
	const [ draft, setDraft ] = useState( value );
	useEffect( () => setDraft( value ), [ value ] );
	return (
		<input
			type="text"
			className="zz-design__name-input"
			value={ draft }
			maxLength={ 60 }
			aria-label={ label }
			onChange={ ( event ) => {
				setDraft( event.target.value );
				if ( event.target.value.trim() ) {
					onCommit( event.target.value );
				}
			} }
			onBlur={ () => {
				if ( ! draft.trim() ) {
					onCommit( '' );
					setDraft( value );
				}
			} }
		/>
	);
}

function ColorRow( {
	tokens,
	name,
	onChange,
}: {
	tokens: Tokens;
	name: string;
	onChange: ( tokens: Tokens ) => void;
} ) {
	const value = ( tokens.colors as Record< string, string > )[ name ];
	const label = tokenLabel( tokens, 'colors', name );
	const custom = isCustom( 'colors', name );
	const [ text, setText ] = useState( value );
	useEffect( () => setText( value ), [ value ] );
	const apply = ( next: string ) =>
		onChange( { ...tokens, colors: { ...tokens.colors, [ name ]: next } } );
	return (
		<div className="zz-design__color" data-zz-token={ `color:${ name }` }>
			<Dropdown
				popoverProps={ { placement: 'right-start', offset: 12 } }
				contentClassName="zz-design__picker"
				renderToggle={ ( { isOpen, onToggle } ) => (
					<Tooltip
						text={ sprintf(
							/* translators: %s: Color name. */
							__( 'Choose the color “%s”', 'blubiq' ),
							label
						) }
					>
						<button
							type="button"
							className="zz-design__swatch"
							style={ { background: value } }
							aria-expanded={ isOpen }
							aria-label={ sprintf(
								/* translators: %s: Color name. */
								__( 'Choose the color “%s”', 'blubiq' ),
								label
							) }
							onClick={ onToggle }
						/>
					</Tooltip>
				) }
				renderContent={ () => (
					<ColorFree
						color={ isColor( value ) ? value : '#808080' }
						label={ label }
						onChange={ ( next ) => {
							setText( next );
							apply( next );
						} }
					/>
				) }
			/>
			<NameInput
				value={ label }
				label={ sprintf(
					/* translators: %s: Current color name. */
					__( 'Name of the color %s', 'blubiq' ),
					label
				) }
				onCommit={ ( next ) =>
					onChange( withLabel( tokens, 'colors', name, next ) )
				}
			/>
			<input
				type="text"
				className={ `zz-design__hex${
					isColor( text ) ? '' : ' is-invalid'
				}` }
				value={ text }
				spellCheck={ false }
				aria-label={ sprintf(
					/* translators: %s: Color name. */
					__( 'Code of the color %s', 'blubiq' ),
					label
				) }
				aria-invalid={ ! isColor( text ) }
				onChange={ ( event ) => {
					setText( event.target.value );
					if ( isColor( event.target.value.trim() ) ) {
						apply( event.target.value.trim() );
					}
				} }
				onBlur={ () => setText( value ) }
			/>
			{ custom ? (
				<Tooltip
					text={ sprintf(
						/* translators: %s: Color name. */
						__( 'Delete the color “%s”', 'blubiq' ),
						label
					) }
				>
					<button
						type="button"
						className="zz-design__remove"
						aria-label={ sprintf(
							/* translators: %s: Color name. */
							__( 'Delete the color “%s”', 'blubiq' ),
							label
						) }
						onClick={ () =>
							onChange( removeColor( tokens, name ) )
						}
					>
						<Icon name="trash" size={ 15 } />
					</button>
				</Tooltip>
			) : null }
		</div>
	);
}








export function DesignColors( {
	tokens,
	onChange,
}: {
	tokens: Tokens;
	onChange: ( tokens: Tokens ) => void;
} ) {
	
	const [ added, setAdded ] = useState< string | null >( null );
	useEffect( () => {
		if ( ! added ) {
			return;
		}
		const input = document.querySelector< HTMLInputElement >(
			`[data-zz-token="${ added }"] .zz-design__name-input`
		);
		input?.focus();
		input?.select();
		setAdded( null );
	}, [ added ] );
	const main = editableColors( tokens );
	const system = Object.keys( tokens.colors ).filter(
		( key ) => ! main.includes( key )
	);
	return (
		<section className="zz-style__group zz-design__colors">
			<h3 className="zz-style__title">{ __( 'Colors', 'blubiq' ) }</h3>
			<div className="zz-design__list">
				{ main.map( ( name ) => (
					<ColorRow
						key={ name }
						tokens={ tokens }
						name={ name }
						onChange={ onChange }
					/>
				) ) }
			</div>
			<Button
				variant="secondary"
				className="zz-design__add"
				icon={ <Icon name="plus" size={ 16 } /> }
				onClick={ () => {
					const next = addColor( tokens );
					onChange( next.tokens );
					setAdded( `color:${ next.key }` );
				} }
			>
				{ __( 'Add a color', 'blubiq' ) }
			</Button>
			{ system.length > 0 && (
				<>
					<h4 className="zz-design__subtitle">
						{ __( 'Backgrounds, text and states', 'blubiq' ) }
					</h4>
					<div className="zz-design__list">
						{ system.map( ( name ) => (
							<ColorRow
								key={ name }
								tokens={ tokens }
								name={ name }
								onChange={ onChange }
							/>
						) ) }
					</div>
				</>
			) }
		</section>
	);
}

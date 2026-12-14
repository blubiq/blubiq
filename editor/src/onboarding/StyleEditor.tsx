





import { useEffect, useState } from 'react';
import { Button } from '@wordpress/components';
import { __, sprintf } from '../i18n';
import type { TokensState } from '../api/types';
import { FontPicker } from '../components/FontPicker';
import type { FontChoice } from '../design/fonts';
import {
	addColor,
	addFont,
	editableColors,
	editableFonts,
	isCustom,
	removeColor,
	removeFont,
	tokenLabel,
	withColor,
	withFont,
	withLabel,
} from '../design/palette';
import { Icon } from '../ui/Icon';
import { InfoTip } from '../ui/InfoTip';
import './style-editor.css';

type Tokens = TokensState[ 'tokens' ];
type FontToken = { family: string; fallback?: string; source?: string };

 
export function normalizeHex( value: string ): string | null {
	const text = value.trim().replace( /^#?/, '#' ).toLowerCase();
	if ( /^#[0-9a-f]{6}$/.test( text ) ) {
		return text;
	}
	if ( /^#[0-9a-f]{3}$/.test( text ) ) {
		return `#${ text
			.slice( 1 )
			.split( '' )
			.map( ( c ) => c + c )
			.join( '' ) }`;
	}
	return null;
}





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
			className="zz-style-editor__name"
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

 
const pickerValue = ( value: string ) => normalizeHex( value ) ?? '#808080';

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
	const [ hex, setHex ] = useState( value );
	
	useEffect( () => setHex( value ), [ value ] );
	const valid = normalizeHex( hex ) !== null || hex === value;

	const apply = ( next: string ) =>
		onChange(
			custom
				? {
						...tokens,
						colors: { ...tokens.colors, [ name ]: next },
					}
				: withColor( tokens, name, next )
		);

	return (
		<div className="zz-style-editor__row">
			<span
				className="zz-style-editor__swatch"
				style={ { background: value } }
			>
				<input
					type="color"
					value={ pickerValue( value ) }
					aria-label={ sprintf(
						/* translators: %s: Color name. */
						__( 'Choose the %s color', 'blubiq' ),
						label
					) }
					onChange={ ( event ) => apply( event.target.value ) }
				/>
			</span>
			<NameInput
				value={ label }
				label={ sprintf(
					/* translators: %s: Current color name. */
					__( 'Name of the color %s', 'blubiq' ),
					label
				) }
				onCommit={ ( text ) =>
					onChange( withLabel( tokens, 'colors', name, text ) )
				}
			/>
			<input
				type="text"
				className={ `zz-style-editor__hex${
					valid ? '' : ' is-invalid'
				}` }
				value={ hex }
				spellCheck={ false }
				maxLength={ 7 }
				aria-label={ sprintf(
					/* translators: %s: Color name. */
					__( 'Hex code of %s', 'blubiq' ),
					label
				) }
				aria-invalid={ ! valid }
				onChange={ ( event ) => {
					setHex( event.target.value );
					const next = normalizeHex( event.target.value );
					if (
						next &&
						event.target.value.replace( /^#?/, '' ).length === 6
					) {
						apply( next );
					}
				} }
				onBlur={ () => {
					const next = normalizeHex( hex );
					if ( next && next !== value ) {
						apply( next );
					} else {
						setHex( value );
					}
				} }
				onKeyDown={ ( event ) => {
					if ( event.key === 'Enter' ) {
						( event.target as HTMLInputElement ).blur();
					}
				} }
			/>
			{ custom ? (
				<button
					type="button"
					className="zz-style-editor__remove"
					aria-label={ sprintf(
						/* translators: %s: Color name. */
						__( 'Remove the %s color', 'blubiq' ),
						label
					) }
					onClick={ () => onChange( removeColor( tokens, name ) ) }
				>
					<Icon name="trash" size={ 16 } />
				</button>
			) : (
				<span className="zz-style-editor__lock">
					<span className="screen-reader-text">
						{ __( 'Kit color', 'blubiq' ) }
					</span>
				</span>
			) }
		</div>
	);
}

function FontRow( {
	tokens,
	name,
	bundled,
	onChange,
	onInstalled,
}: {
	tokens: Tokens;
	name: string;
	bundled: FontChoice[];
	onChange: ( tokens: Tokens ) => void;
	onInstalled?: ( family: string ) => void;
} ) {
	const font = (
		tokens.typography as unknown as { fonts: Record< string, FontToken > }
	 ).fonts[ name ];
	const label = tokenLabel( tokens, 'fonts', name );
	const custom = isCustom( 'fonts', name );
	return (
		<div className="zz-style-editor__font">
			<NameInput
				value={ label }
				label={ sprintf(
					/* translators: %s: Current font name. */
					__( 'Font name %s', 'blubiq' ),
					label
				) }
				onCommit={ ( text ) =>
					onChange( withLabel( tokens, 'fonts', name, text ) )
				}
			/>
			<FontPicker
				label={ label }
				hideLabel
				family={ font.family }
				fallback={ font.fallback }
				source={ font.source }
				bundled={ bundled }
				onInstalled={ onInstalled }
				onChange={ ( picked ) =>
					onChange( withFont( tokens, name, picked ) )
				}
			/>
			{ custom ? (
				<button
					type="button"
					className="zz-style-editor__remove"
					aria-label={ sprintf(
						/* translators: %s: Font name. */
						__( 'Remove the %s font', 'blubiq' ),
						label
					) }
					onClick={ () => onChange( removeFont( tokens, name ) ) }
				>
					<Icon name="trash" size={ 16 } />
				</button>
			) : (
				<span className="zz-style-editor__lock" />
			) }
		</div>
	);
}

export function StyleEditor( {
	tokens,
	onChange,
	bundled,
	onFontInstalled,
}: {
	tokens: Tokens;
	onChange: ( tokens: Tokens ) => void;
	 
	bundled: FontChoice[];
	 
	onFontInstalled?: ( family: string ) => void;
} ) {
	
	const [ added, setAdded ] = useState< string | null >( null );
	useEffect( () => {
		if ( ! added ) {
			return;
		}
		const input = document.querySelector< HTMLInputElement >(
			`[data-zz-token="${ added }"] .zz-style-editor__name`
		);
		input?.focus();
		input?.select();
		setAdded( null );
	}, [ added ] );

	return (
		<div className="zz-style-editor">
			<section aria-labelledby="zz-style-editor-colors">
				<h3 id="zz-style-editor-colors">
					{ __( 'Colors', 'blubiq' ) }
				</h3>
				<div className="zz-style-editor__list">
					{ editableColors( tokens ).map( ( name ) => (
						<div key={ name } data-zz-token={ `color:${ name }` }>
							<ColorRow
								tokens={ tokens }
								name={ name }
								onChange={ onChange }
							/>
						</div>
					) ) }
				</div>
				<Button
					variant="secondary"
					className="zz-style-editor__add"
					icon={ <Icon name="plus" size={ 16 } /> }
					onClick={ () => {
						const next = addColor( tokens );
						onChange( next.tokens );
						setAdded( `color:${ next.key }` );
					} }
				>
					{ __( 'Add a color', 'blubiq' ) }
				</Button>
			</section>

			<section aria-labelledby="zz-style-editor-fonts">
				{   }
				<h3
					id="zz-style-editor-fonts"
					className="zz-style-editor__title"
				>
					{ __( 'Font', 'blubiq' ) }
					<InfoTip
						text={ __(
							'Names change by typing over them. The kit’s colors and fonts can be changed but not removed; added ones can: the elements that used them go back to the site’s.',
							'blubiq'
						) }
						label={ __( 'About colors and fonts', 'blubiq' ) }
					/>
				</h3>
				<div className="zz-style-editor__list">
					{ editableFonts( tokens ).map( ( name ) => (
						<div key={ name } data-zz-token={ `font:${ name }` }>
							<FontRow
								tokens={ tokens }
								name={ name }
								bundled={ bundled }
								onChange={ onChange }
								onInstalled={ onFontInstalled }
							/>
						</div>
					) ) }
				</div>
				<Button
					variant="secondary"
					className="zz-style-editor__add"
					icon={ <Icon name="plus" size={ 16 } /> }
					onClick={ () => {
						const next = addFont( tokens );
						onChange( next.tokens );
						setAdded( `font:${ next.key }` );
					} }
				>
					{ __( 'Add a font', 'blubiq' ) }
				</Button>
			</section>
		</div>
	);
}

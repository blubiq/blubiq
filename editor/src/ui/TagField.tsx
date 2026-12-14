
















import { useId, useRef, useState } from 'react';
import { FieldLabel } from './InfoTip';
import { __, sprintf } from '../i18n';
import { Icon } from './Icon';
import { Select } from './Select';
import './tags.css';
import { Tooltip } from './Tooltip';

 
export const splitTags = (
	raw: string,
	phrases = false,
	lines = false
): string[] => {
	if ( lines ) {
		return raw
			.split( /\n+/ )
			.map( ( item ) => item.trim() )
			.filter( Boolean );
	}
	return ( phrases ? raw.split( /[,;\n]+/ ) : raw.split( /[\s,;]+/ ) )
		.map( ( item ) => ( phrases ? item.trim() : item ) )
		.filter( Boolean );
};

export function TagField( {
	label,
	help,
	values,
	onChange,
	placeholder,
	normalize = ( value: string ) => value,
	validate,
	max,
	wide = true,
	disabled = false,
	phrases = false,
	lines = false,
	editable = false,
	info,
	suggestions,
	suggestionsLabel,
}: {
	 
	suggestions?: string[];
	 
	suggestionsLabel?: string;
	 
	lines?: boolean;
	 
	editable?: boolean;
	 
	info?: string;
	 
	phrases?: boolean;
	label: string;
	help?: string;
	values: string[];
	onChange: ( values: string[] ) => void;
	placeholder?: string;
	 
	normalize?: ( value: string ) => string;
	 
	validate?: ( value: string ) => string | null;
	 
	max?: number;
	wide?: boolean;
	disabled?: boolean;
} ) {
	const id = useId();
	const [ text, setText ] = useState( '' );
	const [ error, setError ] = useState( '' );
	const input = useRef< HTMLInputElement >( null );
	
	const [ editing, setEditing ] = useState< number | null >( null );
	const [ draft, setDraft ] = useState( '' );
	const finishEdit = ( save: boolean ) => {
		if ( editing === null ) {
			return;
		}
		const value = normalize( draft.trim() );
		const problem = value && validate ? validate( value ) : null;
		if ( save && value && ! problem ) {
			const next = values.map( ( item, i ) =>
				i === editing ? value : item
			);
			
			onChange(
				next.filter( ( item, i ) => next.indexOf( item ) === i )
			);
		} else if ( save && ! value ) {
			onChange( values.filter( ( _, i ) => i !== editing ) );
		}
		setError( save && problem ? problem : '' );
		setEditing( null );
	};

	const add = ( raw: string ) => {
		const next = [ ...values ];
		const rejected: string[] = [];
		let reason = '';
		for ( const token of splitTags( raw, phrases, lines ) ) {
			const value = normalize( token );
			const problem = validate ? validate( value ) : null;
			if ( problem ) {
				rejected.push( token );
				reason = reason || problem;
			} else if (
				max &&
				next.length >= max &&
				! next.includes( value )
			) {
				rejected.push( token );
				reason =
					reason ||
					sprintf(
						/* translators: %d: Maximum number of entries. */
						__( 'At most %d entries.', 'blubiq' ),
						max
					);
			} else if ( ! next.includes( value ) ) {
				next.push( value );
			}
		}
		if ( next.length !== values.length ) {
			onChange( next );
		}
		setText( rejected.join( lines || phrases ? ', ' : ' ' ) );
		setError( reason );
	};
	const remove = ( value: string ) => {
		onChange( values.filter( ( item ) => item !== value ) );
		input.current?.focus();
	};
	
	const toggle = ( value: string ) => {
		if ( ! value ) {
			return;
		}
		if ( values.includes( value ) ) {
			onChange( values.filter( ( item ) => item !== value ) );
		} else {
			add( value );
		}
	};
	const used = ( suggestions ?? [] ).filter(
		( item, index, all ) => item && all.indexOf( item ) === index
	);

	return (
		<div
			className={ `zz-field zz-tags${ wide ? ' is-wide' : '' }${
				disabled ? ' is-disabled' : ''
			}` }
		>
			{ info ? (
				<FieldLabel label={ label } info={ info } htmlFor={ id } />
			) : (
				<label className="zz-field__label" htmlFor={ id }>
					{ label }
				</label>
			) }
			<div className={ used.length ? 'zz-tags__row' : undefined }>
				{   }
				{ /* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */ }
				<div
					className="zz-tags__box"
					onClick={ ( event ) => {
						if ( event.target === event.currentTarget ) {
							input.current?.focus();
						}
					} }
				>
					{ values.map( ( value, index ) => (
						<span
							key={ value }
							className={ `zz-tag${
								editing === index ? ' is-editing' : ''
							}` }
						>
							{ editing === index && (
								<input
									className="zz-tag__edit"
									value={ draft }
									aria-label={ sprintf(
										/* translators: %s: Item. */
										__( 'Edit %s', 'blubiq' ),
										value
									) }
									
									// eslint-disable-next-line jsx-a11y/no-autofocus
									autoFocus
									size={ Math.max( 8, draft.length ) }
									onChange={ ( event ) =>
										setDraft( event.target.value )
									}
									onKeyDown={ ( event ) => {
										if ( event.key === 'Enter' ) {
											event.preventDefault();
											finishEdit( true );
										} else if ( event.key === 'Escape' ) {
											event.preventDefault();
											finishEdit( false );
										}
									} }
									onBlur={ () => finishEdit( true ) }
								/>
							) }
							{ editing !== index && editable && (
								<Tooltip
									text={ __( 'Click to edit', 'blubiq' ) }
									contents
								>
									<button
										type="button"
										className="zz-tag__text zz-tag__open"
										disabled={ disabled }
										onClick={ () => {
											setDraft( value );
											setEditing( index );
										} }
									>
										{ value }
									</button>
								</Tooltip>
							) }
							{ editing !== index && ! editable && (
								<Tooltip text={ value } contents wrap>
									<span className="zz-tag__text">
										{ value }
									</span>
								</Tooltip>
							) }
							<button
								type="button"
								className="zz-tag__remove"
								aria-label={ sprintf(
									/* translators: %s: Item. */
									__( 'Remove %s', 'blubiq' ),
									value
								) }
								disabled={ disabled }
								onClick={ () => remove( value ) }
								onKeyDown={ ( event ) => {
									if (
										event.key === 'Delete' ||
										event.key === 'Backspace'
									) {
										event.preventDefault();
										remove( value );
									}
								} }
							>
								<Icon name="x" size={ 12 } />
							</button>
						</span>
					) ) }
					<input
						ref={ input }
						id={ id }
						className="zz-tags__input"
						value={ text }
						placeholder={ values.length ? '' : placeholder }
						disabled={ disabled }
						aria-invalid={ !! error }
						onChange={ ( event ) => {
							const value = event.target.value;
							
							const closing = phrases ? /[,;]$/ : /[\s,;]$/;
							if (
								! lines &&
								closing.test( value ) &&
								value.trim()
							) {
								add( value );
							} else {
								setText( value );
								setError( '' );
							}
						} }
						onKeyDown={ ( event ) => {
							if ( event.key === 'Enter' ) {
								event.preventDefault();
								add( text );
							} else if (
								( event.key === 'Backspace' ||
									event.key === 'Delete' ) &&
								'' === text &&
								values.length
							) {
								event.preventDefault();
								remove( values[ values.length - 1 ] );
							}
						} }
						onPaste={ ( event ) => {
							const pasted =
								event.clipboardData.getData( 'text' );
							let many = phrases ? /[,;\n]/ : /[\s,;]/;
							if ( lines ) {
								many = /\n/;
							}
							if ( many.test( pasted.trim() ) ) {
								event.preventDefault();
								let glue = phrases ? ', ' : ' ';
								if ( lines ) {
									glue = '\n';
								}
								add( text + glue + pasted );
							}
						} }
						onBlur={ () => text.trim() && add( text ) }
					/>
				</div>
				{ used.length > 0 && (
					<Select
						className="zz-tags__used"
						aria-label={
							suggestionsLabel ?? __( 'Already used', 'blubiq' )
						}
						search="on"
						value=""
						disabled={ disabled }
						options={ [
							{
								value: '',
								label:
									suggestionsLabel ??
									__( 'Already used…', 'blubiq' ),
							},
							...used.map( ( item ) => ( {
								value: item,
								label: item,
								badge: values.includes( item )
									? __( 'in the field', 'blubiq' )
									: undefined,
							} ) ),
						] }
						onChange={ toggle }
					/>
				) }
			</div>
			{ error && (
				<p className="zz-field__help is-error" role="alert">
					{ error }
				</p>
			) }
			{ help && <p className="zz-field__help">{ help }</p> }
		</div>
	);
}

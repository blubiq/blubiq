




import { useEffect, useId, useRef, useState } from 'react';
import { InfoLabel } from '../ui/InfoTip';
import { Tooltip } from '../ui/Tooltip';
import { TextareaControl, TextControl } from '../ui/TextControl';
import { __, sprintf } from '../i18n';
import { getEditorStore } from '../store';
import { insertToken } from './fields';

const DEBOUNCE = 600;

export interface SeoVariable {
	token: string;
	 
	label: string;
}

export function SeoTextField( {
	label,
	value,
	onChange,
	onInput,
	multiline = false,
	help,
	placeholder,
	validate,
	variables,
	field,
	maxLength,
	info,
}: {
	label: string;
	 
	info?: string;
	value: string;
	onChange: ( value: string ) => void;
	 
	onInput?: ( value: string ) => void;
	multiline?: boolean;
	help?: React.ReactNode;
	placeholder?: string;
	 
	validate?: ( value: string ) => string | null;
	 
	variables?: SeoVariable[];
	 
	field: string;
	maxLength?: number;
} ) {
	const [ local, setLocal ] = useState( value );
	const focused = useRef( false );
	const timer = useRef< ReturnType< typeof setTimeout > | undefined >(
		undefined
	);
	const latest = useRef( value );
	const untrack = useRef< ( () => void ) | undefined >( undefined );
	const input = useRef< HTMLInputElement & HTMLTextAreaElement >( null );
	const onInputRef = useRef( onInput );
	onInputRef.current = onInput;

	useEffect( () => {
		if ( ! focused.current && ! untrack.current ) {
			setLocal( value );
			latest.current = value;
			onInputRef.current?.( value );
		}
	}, [ value ] );

	const commit = ( next: string ) => {
		clearTimeout( timer.current );
		untrack.current?.();
		untrack.current = undefined;
		if ( next !== value && ! validate?.( next ) ) {
			onChange( next );
		}
	};
	const commitRef = useRef( commit );
	commitRef.current = commit;

	
	useEffect(
		() => () => {
			if ( untrack.current ) {
				commitRef.current( latest.current );
			}
		},
		[]
	);

	const change = ( next: string ) => {
		setLocal( next );
		latest.current = next;
		onInputRef.current?.( next );
		clearTimeout( timer.current );
		untrack.current ??= getEditorStore()
			.getState()
			.trackEdit( () => commitRef.current( latest.current ) );
		timer.current = setTimeout( () => commitRef.current( next ), DEBOUNCE );
	};

	const insert = ( token: string ) => {
		const el = input.current;
		const start = el?.selectionStart ?? local.length;
		const end = el?.selectionEnd ?? start;
		const next = insertToken( local, token, start, end );
		change( next.text );
		window.requestAnimationFrame( () => {
			el?.focus();
			el?.setSelectionRange( next.cursor, next.cursor );
		} );
	};

	const inputId = useId();
	const error = validate?.( local ) ?? null;
	const common = {
		label,
		...( info ? { id: inputId, hideLabelFromVision: true } : {} ),
		help: error ?? help,
		placeholder,
		value: local,
		maxLength,
		onChange: change,
		className: error ? 'is-invalid' : undefined,
		onFocus: () => ( focused.current = true ),
		onBlur: () => {
			focused.current = false;
			commit( local );
		},
	};

	return (
		<div className="zz-seo-field" data-seo-field={ field }>
			{ info && (
				<InfoLabel label={ label } info={ info } htmlFor={ inputId } />
			) }
			{ multiline ? (
				<TextareaControl
					__nextHasNoMarginBottom
					rows={ 3 }
					ref={ input }
					{ ...common }
				/>
			) : (
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					ref={ input }
					{ ...common }
				/>
			) }
			{ !! variables?.length && (
				<div
					className="zz-seo-field__variables"
					role="group"
					aria-label={ sprintf(
						/* translators: %s: Field name, e.g. Title. */
						__( 'Variables for: %s', 'blubiq' ),
						label
					) }
				>
					{ variables.map( ( variable ) => {
						const name = sprintf(
							/* translators: 1: Variable, e.g. {title}, 2: What it contains. */
							__( 'Insert %1$s: %2$s', 'blubiq' ),
							variable.token,
							variable.label
						);
						return (
							<Tooltip
								key={ variable.token }
								text={ name }
								side="top"
							>
								<button
									type="button"
									className="zz-seo-field__variable"
									aria-label={ name }
									
									onMouseDown={ ( event ) =>
										event.preventDefault()
									}
									onClick={ () => insert( variable.token ) }
								>
									<span aria-hidden="true">+ </span>
									{ variable.label }
								</button>
							</Tooltip>
						);
					} ) }
				</div>
			) }
		</div>
	);
}

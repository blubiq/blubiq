




import { useEffect, useMemo, useRef, useState } from 'react';
import { TextareaControl, TextControl } from '../ui/TextControl';
import { getEditorStore, useEditorStore } from '../store';
import { LabelWithHelp, useHelpTip } from '../ui/InfoTip';
import { RichText } from '../ui/RichText';
import { tokenTextColors } from '../ui/TextColorMenu';
import {
	hasPlaceholders,
	insertAt,
	PlaceholderButton,
} from '../email/PlaceholderMenu';

const DEBOUNCE = 500;

export function DebouncedText( {
	label,
	value,
	onChange,
	onPreview,
	multiline = false,
	help,
	validate,
	placeholder,
	hideLabel = false,
	code = false,
	rich = false,
	inline = false,
	breaks = false,
	list,
	type = 'text',
	step,
	attributes = false,
}: {
	label: string;
	value: string;
	onChange: ( value: string ) => void;
	



	onPreview?: ( value: string ) => void;
	multiline?: boolean;
	 
	list?: string;
	 
	type?: 'text' | 'number';
	step?: number | 'any';
	help?: string;
	 
	validate?: ( value: string ) => string | null;
	placeholder?: string;
	hideLabel?: boolean;
	 
	code?: boolean;
	 
	rich?: boolean;
	 
	inline?: boolean;
	 
	breaks?: boolean;
	




	attributes?: boolean;
} ) {
	const tip = useHelpTip();
	const [ local, setLocal ] = useState( value );
	const focused = useRef( false );
	const timer = useRef< ReturnType< typeof setTimeout > | undefined >(
		undefined
	);
	const latest = useRef( value );
	const field = useRef< HTMLInputElement & HTMLTextAreaElement >( null );
	const untrack = useRef< ( () => void ) | undefined >( undefined );
	
	const tokens = useEditorStore( ( st ) => st.library.tokens?.tokens );
	const siteColors = useMemo( () => tokenTextColors( tokens ), [ tokens ] );

	useEffect( () => {
		if ( ! focused.current ) {
			setLocal( value );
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
	const error = validate?.( local ) ?? null;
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
		clearTimeout( timer.current );
		untrack.current ??= getEditorStore()
			.getState()
			.trackEdit( () => commitRef.current( latest.current ) );
		timer.current = setTimeout( () => commitRef.current( next ), DEBOUNCE );
		if ( onPreview && ! validate?.( next ) ) {
			onPreview( next );
		}
	};
	const events = {
		onFocus: () => ( focused.current = true ),
		onBlur: () => {
			focused.current = false;
			commit( local );
		},
	};

	
	const below = tip ? undefined : help;
	const common = {
		label:
			tip && help && ! hideLabel ? (
				<LabelWithHelp label={ label } help={ help } />
			) : (
				label
			),
		hideLabelFromVision: hideLabel,
		help: error ?? below,
		placeholder,
		value: local,
		onChange: change,
		className:
			[ error && 'is-invalid', code && 'zz-field--code' ]
				.filter( Boolean )
				.join( ' ' ) || undefined,
		...events,
	};
	if ( rich ) {
		return (
			<RichText
				
				colors={ siteColors }
				inline={ inline }
				breaks={ breaks }
				label={ label }
				help={ error ?? below }
				info={ tip ? help : undefined }
				placeholder={ placeholder }
				invalid={ !! error }
				value={ local }
				onChange={ change }
				onFocus={ events.onFocus }
				onBlur={ () => {
					focused.current = false;
					
					if ( untrack.current ) {
						commitRef.current( latest.current );
					}
				} }
			/>
		);
	}
	const control = multiline ? (
		<TextareaControl
			ref={ field }
			__nextHasNoMarginBottom
			rows={ code ? 8 : 5 }
			spellCheck={ ! code }
			{ ...common }
		/>
	) : (
		<TextControl
			ref={ field }
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			list={ list }
			type={ type }
			step={ step }
			{ ...common }
		/>
	);
	if ( ! attributes || code || type !== 'text' || ! hasPlaceholders() ) {
		return control;
	}
	
	const insert = ( text: string ) => {
		const input = field.current;
		const next = insertAt(
			local,
			text,
			input?.selectionStart ?? null,
			input?.selectionEnd ?? null
		);
		change( next.value );
		
		requestAnimationFrame( () => {
			input?.focus();
			input?.setSelectionRange( next.caret, next.caret );
		} );
	};
	return (
		<div
			className={ `zz-placeholder-field${
				multiline ? ' is-multiline' : ''
			}` }
		>
			{ control }
			<PlaceholderButton onPick={ insert } />
		</div>
	);
}

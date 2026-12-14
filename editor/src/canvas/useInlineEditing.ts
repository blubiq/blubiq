


import { useCallback, useEffect, useRef, useState } from 'react';
import { __ } from '../i18n';
import { lockFor, meets } from '../document/permissions';
import { locate } from '../document/tree';
import { getEditorStore } from '../store';
import { zzPrompt } from '../ui/confirm';
import {
	applyHighlight,
	applyTextColor,
	applyTextFormat,
	type TextTool,
} from '../ui/textFormat';
import { imageHtml, pickImage } from '../ui/pickImage';
import { pasteToHtml } from '../ui/richTextHtml';
import { hasRichHtml, pastedHtml } from '../ui/wordHtml';
import '../ui/prompt.css';
import {
	type EditableTarget,
	editableTarget,
	extractValue,
	sourceForEditing,
} from './inline';
import { applyRender } from './sync';

const SAVE_DELAY = 800;

interface Session {
	id: string;
	target: EditableTarget;
	originalHtml: string;
	originalValue: string;
	 
	source: boolean;
	lastSaved: string;
	timer?: ReturnType< typeof setTimeout >;
	 
	untrack?: () => void;
	 
	hold?: boolean;
	cleanup: () => void;
}

export function useInlineEditing( doc: Document | null ) {
	const session = useRef< Session | null >( null );
	const [ editing, setEditing ] = useState< EditableTarget | null >( null );

	const save = useCallback( ( s: Session ) => {
		clearTimeout( s.timer );
		s.untrack?.();
		s.untrack = undefined;
		const value = extractValue( s.target );
		if ( value === s.lastSaved ) {
			return;
		}
		s.lastSaved = value;
		void getEditorStore()
			.getState()
			.apply(
				[
					{
						op: 'update',
						nodeId: s.id,
						set: { [ s.target.path ]: value },
					},
				],
				__( 'Text edited', 'blubiq' )
			)
			.catch( () => {} );
	}, [] );

	const stop = useCallback(
		( commit: boolean ) => {
			const s = session.current;
			if ( ! s || ! doc ) {
				return;
			}
			session.current = null;
			clearTimeout( s.timer );
			s.untrack?.();
			s.cleanup();
			s.target.element.removeAttribute( 'contenteditable' );
			s.target.element.style.removeProperty( 'display' );
			setEditing( null );
			getEditorStore().getState().setEditing( null );

			let value = extractValue( s.target );
			
			if (
				! commit ||
				( value === '' && s.target.base === 'props.text' )
			) {
				s.target.element.innerHTML = s.originalHtml;
				value = s.originalValue;
			}
			if ( value !== s.lastSaved ) {
				s.lastSaved = value;
				void getEditorStore()
					.getState()
					.apply(
						[
							{
								op: 'update',
								nodeId: s.id,
								set: { [ s.target.path ]: value },
							},
						],
						__( 'Text edited', 'blubiq' )
					)
					.catch( () => {} );
			} else if ( value !== s.originalValue ) {
				
				void getEditorStore()
					.getState()
					.render( [ s.id ] )
					.then( ( result ) => applyRender( doc, result ) )
					.catch( () => {} );
			} else if ( s.source ) {
				
				s.target.element.innerHTML = s.originalHtml;
			}
		},
		[ doc ]
	);

	const start = useCallback(
		(
			node: HTMLElement,
			point?: { x: number; y: number; word?: boolean }
		): boolean => {
			const target = editableTarget( node );
			const id = node.dataset.zzId;
			if ( ! doc || ! target || ! id ) {
				return false;
			}
			
			const { document, showNotice, level } = getEditorStore().getState();
			const docNode = locate( document, id )?.node;
			if ( docNode?.dynamic?.[ target.base ] ) {
				showNotice(
					__(
						'This text comes from site data: change it from the panel on the right.',
						'blubiq'
					)
				);
				return false;
			}
			
			const lock = docNode ? lockFor( docNode, target.base ) : null;
			if ( lock && ! meets( level, lock ) ) {
				showNotice(
					__(
						'This text is locked: only someone with a higher level can change it.',
						'blubiq'
					)
				);
				return false;
			}
			stop( true );

			const { element, kind } = target;
			const originalHtml = element.innerHTML;
			const source =
				kind === 'block'
					? sourceForEditing(
							target.path === 'props.html'
								? docNode?.props?.html
								: (
										docNode?.props?.htmlByDevice as
											| Record< string, unknown >
											| undefined
									 )?.[ target.path.split( '.' ).pop() ?? '' ]
						)
					: null;
			if ( source !== null ) {
				element.innerHTML = source;
			}
			const originalValue = extractValue( target );
			
			if ( element.classList.contains( 'zz-dv' ) ) {
				element.style.display = kind === 'block' ? 'block' : 'inline';
			}
			element.setAttribute( 'contenteditable', 'true' );
			doc.execCommand( 'defaultParagraphSeparator', false, 'p' );
			element.focus();
			if ( point ) {
				const range = doc.caretRangeFromPoint?.( point.x, point.y );
				if ( range && element.contains( range.startContainer ) ) {
					const selection = doc.getSelection();
					selection?.removeAllRanges();
					selection?.addRange( range );
					
					if ( point.word ) {
						selectWord( doc );
					}
				}
			}

			const current: Session = {
				id,
				target,
				originalHtml,
				originalValue,
				source: source !== null,
				lastSaved: originalValue,
				cleanup: () => {},
			};
			const onInput = () => {
				clearTimeout( current.timer );
				current.untrack ??= getEditorStore()
					.getState()
					.trackEdit( () => save( current ) );
				current.timer = setTimeout( () => save( current ), SAVE_DELAY );
			};
			const onKey = ( event: KeyboardEvent ) => {
				if ( event.key === 'Escape' ) {
					event.preventDefault();
					event.stopPropagation();
					stop( false );
				} else if (
					event.key === 'Enter' &&
					kind !== 'block' &&
					! event.shiftKey
				) {
					event.preventDefault();
					stop( true );
				}
			};
			const onPaste = ( event: ClipboardEvent ) => {
				event.preventDefault();
				const text = event.clipboardData?.getData( 'text/plain' ) ?? '';
				const html = event.clipboardData?.getData( 'text/html' ) ?? '';
				
				
				if ( kind !== 'plain' ) {
					const rich =
						html && hasRichHtml( html )
							? pastedHtml( html, kind === 'inline' )
							: pasteToHtml( text, kind === 'inline' );
					doc.execCommand( 'insertHTML', false, rich );
					return;
				}
				doc.execCommand(
					'insertText',
					false,
					text.replace( /\s+/g, ' ' )
				);
			};
			const onBlur = () => {
				if ( ! current.hold ) {
					stop( true );
				}
			};
			element.addEventListener( 'input', onInput );
			element.addEventListener( 'keydown', onKey );
			element.addEventListener( 'paste', onPaste );
			element.addEventListener( 'blur', onBlur );
			current.cleanup = () => {
				element.removeEventListener( 'input', onInput );
				element.removeEventListener( 'keydown', onKey );
				element.removeEventListener( 'paste', onPaste );
				element.removeEventListener( 'blur', onBlur );
			};

			session.current = current;
			getEditorStore().getState().setEditing( id );
			setEditing( target );
			return true;
		},
		[ doc, save, stop ]
	);

	
	useEffect( () => () => stop( true ), [ stop ] );

	





	const format = useCallback(
		( command: string, value?: string ) => {
			if ( ! doc || ! session.current ) {
				return;
			}
			doc.execCommand( command, false, value );
			session.current.target.element.dispatchEvent(
				new Event( 'input' )
			);
		},
		[ doc ]
	);

	 
	const apply = useCallback(
		( key: Exclude< TextTool[ 'key' ], 'link' > ) => {
			const s = session.current;
			if ( ! s ) {
				return;
			}
			applyTextFormat( s.target.element, key );
			s.target.element.dispatchEvent( new Event( 'input' ) );
		},
		[]
	);

	



	const hold = useCallback( ( on: boolean ) => {
		const s = session.current;
		if ( ! s ) {
			return;
		}
		s.hold = on;
		if ( ! on ) {
			s.target.element.focus();
		}
	}, [] );

	 
	const color = useCallback(
		( value: string, range: Range | null ) => {
			const s = session.current;
			if ( ! doc || ! s ) {
				return;
			}
			s.target.element.focus();
			if ( range ) {
				const selection = doc.getSelection();
				selection?.removeAllRanges();
				selection?.addRange( range );
			}
			applyTextColor( s.target.element, value );
			s.target.element.dispatchEvent( new Event( 'input' ) );
			s.hold = false;
		},
		[ doc ]
	);

	



	const withRange = useCallback(
		( range: Range | null, run: ( el: HTMLElement ) => void ) => {
			const s = session.current;
			if ( ! doc || ! s ) {
				return;
			}
			s.target.element.focus();
			if ( range ) {
				const selection = doc.getSelection();
				selection?.removeAllRanges();
				selection?.addRange( range );
			}
			run( s.target.element );
			s.target.element.dispatchEvent( new Event( 'input' ) );
			s.hold = false;
		},
		[ doc ]
	);

	 
	const highlight = useCallback(
		( value: string, range: Range | null ) =>
			withRange( range, ( el ) => applyHighlight( el, value ) ),
		[ withRange ]
	);

	 
	const block = useCallback(
		( tag: string, range: Range | null ) =>
			withRange( range, ( el ) =>
				el.ownerDocument.execCommand( 'formatBlock', false, tag )
			),
		[ withRange ]
	);

	 
	const image = useCallback( async () => {
		const s = session.current;
		if ( ! doc || ! s ) {
			return;
		}
		const selection = doc.getSelection();
		const range = selection?.rangeCount
			? selection.getRangeAt( 0 ).cloneRange()
			: null;
		s.hold = true;
		const picked = await pickImage();
		s.hold = false;
		if ( ! picked || session.current !== s ) {
			if ( session.current === s ) {
				s.target.element.focus();
			}
			return;
		}
		withRange( range, ( el ) =>
			el.ownerDocument.execCommand(
				'insertHTML',
				false,
				imageHtml( el.ownerDocument, picked )
			)
		);
	}, [ doc, withRange ] );

	 
	const changed = useCallback( () => {
		session.current?.target.element.dispatchEvent( new Event( 'input' ) );
	}, [] );

	 
	const insert = useCallback(
		( text: string, range: Range | null ) => {
			const s = session.current;
			if ( ! doc || ! s ) {
				return;
			}
			s.target.element.focus();
			if ( range ) {
				const selection = doc.getSelection();
				selection?.removeAllRanges();
				selection?.addRange( range );
			}
			doc.execCommand( 'insertText', false, text );
			s.target.element.dispatchEvent( new Event( 'input' ) );
			s.hold = false;
		},
		[ doc ]
	);

	





	const link = useCallback( async () => {
		const s = session.current;
		if ( ! doc || ! s ) {
			return;
		}
		const selection = doc.getSelection();
		const range = selection?.rangeCount
			? selection.getRangeAt( 0 ).cloneRange()
			: null;
		s.hold = true;
		const url = await zzPrompt(
			{
				title: __( 'Link address', 'blubiq' ),
				confirmLabel: __( 'Add the link', 'blubiq' ),
				tone: 'info',
			},
			{
				label: __( 'Address', 'blubiq' ),
				value: 'https://',
				inputMode: 'url',
			}
		);
		s.hold = false;
		if ( session.current !== s ) {
			return;
		}
		s.target.element.focus();
		if ( range ) {
			selection?.removeAllRanges();
			selection?.addRange( range );
		}
		if ( url && url !== 'https://' ) {
			format( 'createLink', url );
		}
	}, [ doc, format ] );

	return {
		editing,
		editingId: session.current?.id ?? null,
		start,
		stop,
		format,
		apply,
		link,
		hold,
		color,
		insert,
		highlight,
		block,
		image,
		changed,
		isEditing: ( el: Element | null ) =>
			!! el && !! session.current?.target.element.contains( el ),
	};
}

 
const WORD_CHAR = /[\p{L}\p{N}_'’-]/u;






export function selectWord( doc: Document ): void {
	const selection = doc.getSelection();
	const node = selection?.anchorNode;
	if ( ! selection || ! node || node.nodeType !== Node.TEXT_NODE ) {
		return;
	}
	const text = node.textContent ?? '';
	let start = selection.anchorOffset;
	let end = start;
	while ( start > 0 && WORD_CHAR.test( text[ start - 1 ] ) ) {
		start--;
	}
	while ( end < text.length && WORD_CHAR.test( text[ end ] ) ) {
		end++;
	}
	if ( start === end ) {
		return;
	}
	const range = doc.createRange();
	range.setStart( node, start );
	range.setEnd( node, end );
	selection.removeAllRanges();
	selection.addRange( range );
}

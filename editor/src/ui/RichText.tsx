

























import { createPortal } from 'react-dom';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Modal } from './Modal';
import { Popover } from './Popover';
import { __, sprintf } from '../i18n';
import { CodeField } from './CodeField';
import { FileImport, type ImportMode } from './FileImport';
import { Icon } from './Icon';
import { LinkModal, linkValues, relOf, type LinkValues } from './LinkModal';
import { matchUsers, mentionQuery, type MentionUser } from './mentions';
import { ResizeHandle } from './ResizeHandle';
import { useFullScreen } from './useFullScreen';
import { SliderMark, useSlider } from './motion';
import { TextColorMenu, type RichTextColor } from './TextColorMenu';
import { Tooltip } from './Tooltip';
import { keys } from './shortcuts';
import { docxToHtml, isDocx } from './docx';
import { imageHtml, pickImage, uploadImage } from './pickImage';
import { TextImageTools } from './TextImageTools';
import { isEmailMode } from '../email/mode';
import { emailLocked } from '../config';
import {
	attributeTip,
	hasPlaceholders,
	PlaceholderMenu,
} from '../email/PlaceholderMenu';
import { hasRichHtml, pastedHtml } from './wordHtml';
import {
	activeTextFormats,
	applyHighlight,
	applyTextColor,
	applyTextFormat,
	around,
	textTool,
	type TextFormat,
	type TextTool,
} from './textFormat';
import { HelpTip } from './InfoTip';
import {
	fromEditable,
	linkHref,
	pasteToHtml,
	prettyHtml,
	toEditable,
} from './richTextHtml';
import './prompt.css';
import './rich-text.css';

type ToolKey = TextTool[ 'key' ];

export type { RichTextColor };

 
const compactHtml = ( code: string ): string =>
	code
		.replace( />\s*\n\s*</g, '><' )
		.replace( /<br>\s*\n\s*/gi, '<br>' )
		.trim();






export const FIRST_ROW: Array< ToolKey | 'sep' > = [
	'bold',
	'italic',
	'underline',
	'sep',
	'ul',
	'ol',
	'sep',
	'link',
];

 
export const ALIGN_ROW: Array< ToolKey | 'sep' > = [
	'align-left',
	'align-center',
	'align-right',
	'align-justify',
];

 
export const SECOND_ROW: Array< ToolKey | 'sep' > = [
	'strike',
	'sep',
	'unlink',
	'quote',
	'sep',
	'sup',
	'sub',
	'sep',
	'outdent',
	'indent',
];

 
export const BLOCK_FORMATS: Array< { tag: string; label: string } > = [
	{ tag: 'p', label: __( 'Paragraph', 'blubiq' ) },
	{ tag: 'h2', label: __( 'Heading 2', 'blubiq' ) },
	{ tag: 'h3', label: __( 'Heading 3', 'blubiq' ) },
	{ tag: 'h4', label: __( 'Heading 4', 'blubiq' ) },
	{ tag: 'h5', label: __( 'Heading 5', 'blubiq' ) },
	{ tag: 'h6', label: __( 'Heading 6', 'blubiq' ) },
];

 
export const SPECIAL_CHARS = [
	'«',
	'»',
	'“',
	'”',
	'‘',
	'’',
	'–',
	'—',
	'…',
	'•',
	'·',
	'€',
	'£',
	'$',
	'©',
	'®',
	'™',
	'°',
	'±',
	'×',
	'÷',
	'½',
	'¼',
	'¾',
	'²',
	'³',
	'µ',
	'§',
	'→',
	'←',
	'↑',
	'↓',
	'✓',
	'✗',
	'♥',
	'★',
];

 
const MORE_KEY = 'zz-richtext-more';

const readMore = (): boolean => {
	try {
		return window.localStorage.getItem( MORE_KEY ) === '1';
	} catch {
		return false;
	}
};

const mac =
	typeof navigator !== 'undefined' &&
	/Mac|iPhone|iPad/.test( navigator.platform );






const formatKeys = ( tag: string ): string => {
	const number = 'p' === tag ? '7' : tag.slice( 1 );
	return mac
		? `Ctrl+Option+${ number }`
		: keys( `shift+alt+${ number }` ).replace( '/Option', '' );
};








function ModeSwitch( {
	code,
	onChange,
}: {
	code: boolean;
	onChange: ( code: boolean ) => void;
} ) {
	const [ ref, box ] = useSlider< HTMLDivElement >( [ code ] );
	const items: Array< [ boolean, string ] > = [
		[ false, __( 'Text', 'blubiq' ) ],
		[ true, __( 'HTML', 'blubiq' ) ],
	];
	return (
		<div
			ref={ ref }
			className="zz-richtext__modes"
			role="group"
			aria-label={ __( 'Text or HTML code', 'blubiq' ) }
		>
			<SliderMark box={ box } />
			{ items.map( ( [ value, text ] ) => (
				<button
					key={ text }
					type="button"
					className="zz-richtext__mode"
					aria-pressed={ code === value }
					data-active={ code === value ? 'true' : undefined }
					onClick={ () => onChange( value ) }
				>
					{ text }
				</button>
			) ) }
		</div>
	);
}











function BarMenu( {
	open,
	onClose,
	children,
	wide = false,
}: {
	open: boolean;
	onClose: () => void;
	children: React.ReactNode;
	wide?: boolean;
} ) {
	const ref = useRef< HTMLDivElement >( null );
	useEffect( () => {
		if ( ! open ) {
			return undefined;
		}
		const onDown = ( event: MouseEvent ) => {
			const host = ref.current?.parentElement;
			if ( host && ! host.contains( event.target as Node ) ) {
				onClose();
			}
		};
		const onKey = ( event: KeyboardEvent ) => {
			if ( event.key === 'Escape' ) {
				event.stopPropagation();
				onClose();
			}
		};
		document.addEventListener( 'mousedown', onDown );
		document.addEventListener( 'keydown', onKey, true );
		return () => {
			document.removeEventListener( 'mousedown', onDown );
			document.removeEventListener( 'keydown', onKey, true );
		};
	}, [ open, onClose ] );
	if ( ! open ) {
		return null;
	}
	return (
		<div
			ref={ ref }
			className={ `zz-richtext__menu${ wide ? ' is-wide' : '' }` }
		>
			{ children }
		</div>
	);
}








function ShortcutsModal( {
	onClose,
	inline,
}: {
	onClose: () => void;
	inline: boolean;
} ) {
	const rows: Array< [ string, string ] > = [
		[ keys( 'mod+b' ), __( 'Bold', 'blubiq' ) ],
		[ keys( 'mod+i' ), __( 'Italic', 'blubiq' ) ],
		[ keys( 'mod+u' ), __( 'Underline', 'blubiq' ) ],
		[ keys( 'mod+k' ), __( 'Link', 'blubiq' ) ],
		[ keys( 'mod+z' ), __( 'Cancel', 'blubiq' ) ],
		[ keys( 'mod+y' ), __( 'Redo', 'blubiq' ) ],
	];
	if ( ! inline ) {
		rows.push(
			[ keys( 'enter' ), __( 'New paragraph', 'blubiq' ) ],
			[
				keys( 'shift+enter' ),
				__( 'Line break in the same paragraph', 'blubiq' ),
			],
			...BLOCK_FORMATS.map( ( format ): [ string, string ] => [
				formatKeys( format.tag ),
				format.label,
			] )
		);
	}
	return (
		<Modal
			title={ __( 'Keyboard shortcuts', 'blubiq' ) }
			onRequestClose={ onClose }
			className="zz-richtext__help"
			size="small"
		>
			<dl className="zz-richtext__keys">
				{ rows.map( ( [ combo, label ] ) => (
					<div key={ label }>
						<dt>
							<kbd>{ combo }</kbd>
						</dt>
						<dd>{ label }</dd>
					</div>
				) ) }
			</dl>
		</Modal>
	);
}

 
export function isEmptyHtml( html: string ): boolean {
	return (
		! /<img\b/i.test( html ) &&
		! html
			.replace( /<[^>]+>/g, '' )
			.replace( /&nbsp;|\u00a0/g, '' )
			.trim()
	);
}

 
function mentionPlace( input: HTMLElement | null ): React.CSSProperties {
	const rect = input?.getBoundingClientRect();
	if ( ! rect ) {
		return {};
	}
	return {
		position: 'fixed',
		top: rect.bottom + 4,
		left: rect.left + 8,
		maxWidth: Math.max( 220, rect.width - 16 ),
	};
}

export function RichText( {
	label,
	value,
	onChange,
	onFocus,
	onBlur,
	help,
	info,
	placeholder,
	invalid = false,
	inline = false,
	breaks = false,
	colors = [],
	images = true,
	mentions,
}: {
	 
	mentions?: MentionUser[];
	 
	breaks?: boolean;
	 
	images?: boolean;
	label: string;
	 
	value: string;
	 
	onChange: ( value: string ) => void;
	onFocus?: () => void;
	onBlur?: () => void;
	help?: string;
	 
	info?: string;
	placeholder?: string;
	invalid?: boolean;
	 
	inline?: boolean;
	 
	colors?: RichTextColor[];
} ) {
	const id = useId();
	const rootRef = useRef< HTMLDivElement >( null );
	
	const savedRange = useRef< Range | null >( null );
	const colorAnchor = useRef< HTMLDivElement >( null );
	const markAnchor = useRef< HTMLDivElement >( null );
	const attrAnchor = useRef< HTMLDivElement >( null );
	
	const attributes = hasPlaceholders();
	
	const [ codeText, setCodeText ] = useState( '' );
	const ref = useRef< HTMLDivElement >( null );
	const [ code, setCode ] = useState( false );
	const [ more, setMore ] = useState( readMore );
	const [ plain, setPlain ] = useState( false );
	const [ menu, setMenu ] = useState<
		'' | 'format' | 'chars' | 'color' | 'mark' | 'attr'
	>( '' );
	
	const [ editable, setEditable ] = useState< HTMLDivElement | null >( null );
	const [ shortcuts, setShortcuts ] = useState( false );
	
	const [ linkFor, setLinkFor ] = useState< {
		values: LinkValues;
		range: Range | null;
		anchor: HTMLAnchorElement | null;
	} | null >( null );
	const [ importing, setImporting ] = useState( false );
	
	const [ mention, setMention ] = useState< {
		query: string;
		active: number;
	} | null >( null );
	const { full, setFull } = useFullScreen(
		rootRef,
		!! menu || shortcuts || !! linkFor || importing
	);
	const [ block, setBlock ] = useState( 'p' );
	const [ active, setActive ] = useState<
		Partial< Record< TextFormat, boolean > >
	>( {} );

	
	
	useEffect( () => {
		const el = ref.current;
		if ( ! el || el.ownerDocument.activeElement === el ) {
			return;
		}
		if ( fromEditable( el.innerHTML, inline ) !== value ) {
			el.innerHTML = toEditable( value, inline );
		}
	}, [ value, code, inline ] );

	const emit = useCallback( () => {
		if ( ref.current ) {
			onChange( fromEditable( ref.current.innerHTML, inline ) );
		}
	}, [ onChange, inline ] );

	 
	const refresh = useCallback( () => {
		const el = ref.current;
		if ( el && el.ownerDocument.activeElement === el ) {
			setActive( activeTextFormats( el ) );
			const heading = around( el, 'h2, h3, h4, h5, h6' );
			setBlock( heading ? heading.tagName.toLowerCase() : 'p' );
		}
	}, [] );

	useEffect( () => {
		const doc = ref.current?.ownerDocument;
		doc?.addEventListener( 'selectionchange', refresh );
		return () => doc?.removeEventListener( 'selectionchange', refresh );
	}, [ refresh, code ] );

	const toggleMore = () => {
		const next = ! more;
		setMore( next );
		try {
			window.localStorage.setItem( MORE_KEY, next ? '1' : '0' );
		} catch {
			
		}
	};

	 
	const link = () => {
		const el = ref.current;
		if ( ! el ) {
			return;
		}
		const selection = el.ownerDocument.getSelection();
		const range =
			selection?.rangeCount &&
			el.contains( selection.getRangeAt( 0 ).commonAncestorContainer )
				? selection.getRangeAt( 0 ).cloneRange()
				: null;
		const anchor = around( el, 'a' ) as HTMLAnchorElement | null;
		setLinkFor( {
			values: linkValues( anchor, range?.toString() ?? '' ),
			range,
			anchor,
		} );
	};

	 
	const restore = ( range: Range | null ) => {
		const el = ref.current;
		if ( ! el ) {
			return;
		}
		el.focus();
		if ( range ) {
			const selection = el.ownerDocument.getSelection();
			selection?.removeAllRanges();
			selection?.addRange( range );
		}
	};

	




	const saveLink = ( values: LinkValues ) => {
		const el = ref.current;
		const target = linkFor;
		setLinkFor( null );
		const href = linkHref( values.href );
		if ( ! el || ! target || ! href ) {
			return;
		}
		const doc = el.ownerDocument;
		const text =
			values.text.trim() ||
			href.replace( /^(https?:\/\/|mailto:|tel:)/, '' );
		const write = ( a: HTMLAnchorElement ) => {
			a.setAttribute( 'href', href );
			const rel = relOf( values );
			for ( const [ name, attr ] of [
				[ 'target', values.newTab ? '_blank' : '' ],
				[ 'rel', rel ],
				[ 'title', values.title.trim() ],
			] ) {
				if ( attr ) {
					a.setAttribute( name, attr );
				} else {
					a.removeAttribute( name );
				}
			}
		};
		if ( target.anchor && el.contains( target.anchor ) ) {
			write( target.anchor );
			if ( text !== target.anchor.textContent ) {
				target.anchor.textContent = text;
			}
		} else {
			restore( target.range );
			const a = doc.createElement( 'a' );
			write( a );
			a.textContent = text;
			doc.execCommand( 'insertHTML', false, a.outerHTML );
		}
		emit();
		refresh();
	};

	 
	const removeLink = () => {
		const anchor = linkFor?.anchor;
		setLinkFor( null );
		if ( anchor && ref.current?.contains( anchor ) ) {
			anchor.replaceWith( ...Array.from( anchor.childNodes ) );
			emit();
			refresh();
		}
	};

	 
	const mentionList =
		mention && mentions?.length
			? matchUsers( mentions, mention.query )
			: [];

	 
	const findMention = () => {
		const el = ref.current;
		if ( ! el || ! mentions?.length ) {
			return;
		}
		const selection = el.ownerDocument.getSelection();
		const node = selection?.anchorNode;
		if (
			! selection?.isCollapsed ||
			! node ||
			node.nodeType !== Node.TEXT_NODE ||
			! el.contains( node )
		) {
			setMention( null );
			return;
		}
		const query = mentionQuery(
			( node.textContent ?? '' ).slice( 0, selection.anchorOffset )
		);
		setMention( ( current ) =>
			query === null
				? null
				: {
						query,
						active: current?.query === query ? current.active : 0,
					}
		);
	};

	




	const pickMention = ( user: MentionUser ) => {
		const el = ref.current;
		const selection = el?.ownerDocument.getSelection();
		const node = selection?.anchorNode;
		if ( ! el || ! selection || ! node || ! mention ) {
			return;
		}
		const range = el.ownerDocument.createRange();
		range.setStart(
			node,
			Math.max( 0, selection.anchorOffset - mention.query.length - 1 )
		);
		range.setEnd( node, selection.anchorOffset );
		selection.removeAllRanges();
		selection.addRange( range );
		el.ownerDocument.execCommand( 'insertText', false, `@${ user.slug } ` );
		setMention( null );
		emit();
	};

	const apply = ( key: ToolKey ) => {
		const el = ref.current;
		if ( ! el ) {
			return;
		}
		el.focus();
		if ( key === 'link' ) {
			link();
			return;
		}
		applyTextFormat( el, key );
		emit();
		refresh();
	};

	 
	const format = ( tag: string ) => {
		const el = ref.current;
		setMenu( '' );
		if ( ! el ) {
			return;
		}
		el.focus();
		el.ownerDocument.execCommand( 'formatBlock', false, tag );
		emit();
		refresh();
	};

	




	const insertImage = async () => {
		const el = ref.current;
		if ( ! el ) {
			return;
		}
		const doc = el.ownerDocument;
		const selection = doc.getSelection();
		const saved =
			selection?.rangeCount &&
			el.contains( selection.getRangeAt( 0 ).commonAncestorContainer )
				? selection.getRangeAt( 0 ).cloneRange()
				: null;
		const image = await pickImage();
		if ( ! image ) {
			return;
		}
		el.focus();
		if ( saved ) {
			selection?.removeAllRanges();
			selection?.addRange( saved );
		}
		doc.execCommand( 'insertHTML', false, imageHtml( doc, image ) );
		emit();
		refresh();
	};

	 
	const rememberRange = () => {
		const el = ref.current;
		const selection = el?.ownerDocument.getSelection();
		savedRange.current =
			el &&
			selection?.rangeCount &&
			el.contains( selection.getRangeAt( 0 ).commonAncestorContainer )
				? selection.getRangeAt( 0 ).cloneRange()
				: null;
	};

	 
	const backToRange = (): HTMLDivElement | null => {
		const el = ref.current;
		if ( ! el ) {
			return null;
		}
		el.focus();
		if ( savedRange.current ) {
			const selection = el.ownerDocument.getSelection();
			selection?.removeAllRanges();
			selection?.addRange( savedRange.current );
		}
		return el;
	};

	




	const applyMark = ( color: string ) => {
		setMenu( '' );
		const el = backToRange();
		if ( ! el ) {
			return;
		}
		applyHighlight( el, color );
		emit();
		refresh();
	};

	




	const insertAttribute = ( text: string ) => {
		setMenu( '' );
		const el = backToRange();
		if ( ! el ) {
			return;
		}
		el.ownerDocument.execCommand( 'insertText', false, text );
		emit();
	};

	 
	const openColor = () => {
		const el = ref.current;
		const selection = el?.ownerDocument.getSelection();
		savedRange.current =
			el &&
			selection?.rangeCount &&
			el.contains( selection.getRangeAt( 0 ).commonAncestorContainer )
				? selection.getRangeAt( 0 ).cloneRange()
				: null;
		setMenu( menu === 'color' ? '' : 'color' );
	};

	




	const applyColor = ( color: string ) => {
		const el = ref.current;
		setMenu( '' );
		if ( ! el || ! savedRange.current ) {
			return;
		}
		el.focus();
		const selection = el.ownerDocument.getSelection();
		selection?.removeAllRanges();
		selection?.addRange( savedRange.current );
		applyTextColor( el, color );
		emit();
		refresh();
	};

	 
	const switchMode = ( next: boolean ) => {
		if ( next ) {
			setCodeText( prettyHtml( value ) );
		}
		setCode( next );
	};

	 
	const insertChar = ( char: string ) => {
		const el = ref.current;
		setMenu( '' );
		if ( ! el ) {
			return;
		}
		el.focus();
		el.ownerDocument.execCommand( 'insertText', false, char );
		emit();
	};

	
	
	const importRange = useRef< Range | null >( null );
	const openImport = () => {
		const el = ref.current;
		const selection = el?.ownerDocument.getSelection();
		importRange.current =
			el &&
			selection?.rangeCount &&
			el.contains( selection.getRangeAt( 0 ).commonAncestorContainer )
				? selection.getRangeAt( 0 ).cloneRange()
				: null;
		setImporting( true );
	};

	




	const readImport = async ( file: File ): Promise< string > => {
		const name = file.name.toLowerCase();
		let html = '';
		if ( isDocx( file ) ) {
			
			html = await docxToHtml(
				await file.arrayBuffer(),
				inline,
				images ? uploadImage : undefined
			);
		} else if ( /\.doc$/.test( name ) ) {
			throw new Error(
				__(
					'A Word document in .docx format is needed (Word 2007 or later). An old .doc opens in Word and is saved as .docx.',
					'blubiq'
				)
			);
		} else if ( /\.html?$/.test( name ) || file.type === 'text/html' ) {
			html = pastedHtml( await file.text(), inline );
		} else {
			html = pasteToHtml( await file.text(), inline );
		}
		html = fromEditable( toEditable( html, inline ), inline );
		if ( ! html.replace( /<[^>]+>/g, '' ).trim() ) {
			throw new Error( __( 'There is no text in the file.', 'blubiq' ) );
		}
		return html;
	};

	





	const importFile = ( html: string, mode: ImportMode ) => {
		setImporting( false );
		const el = ref.current;
		if ( ! el ) {
			return;
		}
		const doc = el.ownerDocument;
		el.focus();
		if ( mode === 'replace' || ! fromEditable( el.innerHTML, inline ) ) {
			el.innerHTML = toEditable( html, inline );
		} else {
			const range = importRange.current ?? doc.createRange();
			if ( ! importRange.current ) {
				range.selectNodeContents( el );
				range.collapse( false );
			}
			const selection = doc.getSelection();
			selection?.removeAllRanges();
			selection?.addRange( range );
			doc.execCommand( 'insertHTML', false, html );
		}
		emit();
	};

	 
	const button = (
		key: string,
		icon: string,
		text: string,
		onClick: () => void,
		pressed?: boolean,
		extra: Partial< React.ButtonHTMLAttributes< HTMLButtonElement > > = {}
	) => (
		<Tooltip key={ key } text={ text }>
			<button
				type="button"
				className="zz-richtext__tool"
				aria-label={ text }
				aria-pressed={ pressed }
				
				onMouseDown={ ( event ) => event.preventDefault() }
				onClick={ onClick }
				{ ...extra }
			>
				<Icon name={ icon } size={ 16 } />
			</button>
		</Tooltip>
	);

	const tools = ( row: Array< ToolKey | 'sep' > ) =>
		row
			.map( ( key ) => ( key === 'sep' ? key : textTool( key ) ) )
			.filter(
				( tool ): tool is TextTool | 'sep' =>
					!! tool && ( tool === 'sep' || ! inline || ! tool.block )
			)
			.map( ( tool, i ) =>
				tool === 'sep' ? (
					<span
						key={ `sep-${ i }` }
						className="zz-richtext__sep"
						aria-hidden="true"
					/>
				) : (
					button(
						tool.key,
						tool.icon,
						tool.keys
							? `${ tool.label } (${ tool.keys })`
							: tool.label,
						() => apply( tool.key ),
						tool.key in active
							? !! active[ tool.key as TextFormat ]
							: undefined
					)
				)
			);

	const current =
		BLOCK_FORMATS.find( ( item ) => item.tag === block ) ??
		BLOCK_FORMATS[ 0 ];
	const morePressed = more;

	return (
		<div
			ref={ rootRef }
			className={ `zz-richtext components-base-control${
				inline ? ' is-inline' : ''
			}${ full ? ' is-full' : '' }` }
		>
			{ full && (
				<div
					className="zz-richtext__backdrop"
					aria-hidden="true"
					onClick={ () => setFull( false ) }
				/>
			) }
			<div className="zz-richtext__frame">
				<div className="zz-richtext__head">
					<label
						className="components-base-control__label zz-richtext__label"
						htmlFor={ id }
					>
						{ label }
					</label>
					<HelpTip text={ info } />
					<ModeSwitch code={ code } onChange={ switchMode } />
				</div>
				<div
					className={ `zz-richtext__box${
						invalid ? ' is-invalid' : ''
					}${ code ? ' is-code' : '' }` }
				>
					{ ! code && (
						<div
							className="zz-richtext__bar"
							role="toolbar"
							aria-label={ __( 'Text formatting', 'blubiq' ) }
							aria-controls={ id }
						>
							<div className="zz-richtext__row">
								{ ! inline && (
									<div className="zz-richtext__pick">
										<button
											type="button"
											className="zz-richtext__format"
											aria-haspopup="listbox"
											aria-expanded={ menu === 'format' }
											aria-label={ sprintf(
												/* translators: %s: Block format, e.g. Paragraph. */
												__( 'Format: %s', 'blubiq' ),
												current.label
											) }
											onMouseDown={ ( event ) =>
												event.preventDefault()
											}
											onClick={ () =>
												setMenu(
													menu === 'format'
														? ''
														: 'format'
												)
											}
										>
											<span>{ current.label }</span>
											<Icon
												name="chevron-down"
												size={ 14 }
											/>
										</button>
										<BarMenu
											open={ menu === 'format' }
											onClose={ () => setMenu( '' ) }
										>
											<ul role="listbox">
												{ BLOCK_FORMATS.map(
													( item ) => (
														<li
															key={ item.tag }
															role="option"
															aria-selected={
																item.tag ===
																block
															}
														>
															<button
																type="button"
																className={ `zz-richtext__option is-${ item.tag }` }
																onMouseDown={ (
																	event
																) =>
																	event.preventDefault()
																}
																onClick={ () =>
																	format(
																		item.tag
																	)
																}
															>
																<span>
																	{
																		item.label
																	}
																</span>
																<kbd>
																	{ formatKeys(
																		item.tag
																	) }
																</kbd>
															</button>
														</li>
													)
												) }
											</ul>
										</BarMenu>
									</div>
								) }
								{ tools( FIRST_ROW ) }
								<span
									className="zz-richtext__sep"
									aria-hidden="true"
								/>
								<div
									ref={ colorAnchor }
									className="zz-richtext__pick"
								>
									{ button(
										'color',
										'palette',
										__( 'Text color', 'blubiq' ),
										openColor,
										menu === 'color',
										{
											'aria-haspopup': 'dialog',
											'aria-expanded': menu === 'color',
										}
									) }
									{   }
									{ menu === 'color' && (
										<Popover
											anchor={ colorAnchor.current }
											placement="bottom-start"
											offset={ 8 }
											className="zz-textcolor-popover"
											onClose={ () => setMenu( '' ) }
										>
											<TextColorMenu
												colors={ colors }
												onPick={ applyColor }
											/>
										</Popover>
									) }
								</div>
								<div
									ref={ markAnchor }
									className="zz-richtext__pick"
								>
									{ button(
										'mark',
										'text-mark',
										__( 'Highlight color', 'blubiq' ),
										() => {
											rememberRange();
											setMenu(
												menu === 'mark' ? '' : 'mark'
											);
										},
										menu === 'mark' || !! active.mark,
										{
											'aria-haspopup': 'dialog',
											'aria-expanded': menu === 'mark',
										}
									) }
									{ menu === 'mark' && (
										<Popover
											anchor={ markAnchor.current }
											placement="bottom-start"
											offset={ 8 }
											className="zz-textcolor-popover"
											onClose={ () => setMenu( '' ) }
										>
											<TextColorMenu
												colors={ colors }
												initial="#fff3a3"
												remove={ __(
													'Remove the highlight',
													'blubiq'
												) }
												onPick={ applyMark }
											/>
										</Popover>
									) }
								</div>
								{ attributes && (
									<div
										ref={ attrAnchor }
										className="zz-richtext__pick"
									>
										{ button(
											'attr',
											'braces',
											attributeTip(),
											() => {
												rememberRange();
												setMenu(
													menu === 'attr'
														? ''
														: 'attr'
												);
											},
											menu === 'attr',
											{
												'aria-haspopup': 'dialog',
												'aria-expanded':
													menu === 'attr',
											}
										) }
										{ menu === 'attr' && (
											<Popover
												anchor={ attrAnchor.current }
												placement="bottom-start"
												offset={ 8 }
												className="zz-placeholder-popover"
												onClose={ () => setMenu( '' ) }
											>
												<PlaceholderMenu
													onPick={ insertAttribute }
												/>
											</Popover>
										) }
									</div>
								) }
								<span className="zz-richtext__end">
									{ button(
										'full',
										full ? 'minimize' : 'maximize',
										full
											? __( 'Exit full screen', 'blubiq' )
											: __( 'Full screen', 'blubiq' ),
										() => setFull( ! full ),
										full
									) }
									{ button(
										'more',
										'ellipsis',
										more
											? __(
													'Collapse the toolbar',
													'blubiq'
												)
											: __(
													'Expand the toolbar',
													'blubiq'
												),
										toggleMore,
										morePressed,
										{ 'aria-expanded': more }
									) }
								</span>
							</div>
							{ more && (
								<div className="zz-richtext__row zz-view-in">
									{ tools( ALIGN_ROW ) }
									{ images && ! inline && ! emailLocked() && (
										<>
											<span
												className="zz-richtext__sep"
												aria-hidden="true"
											/>
											{ button(
												'image',
												'image',
												__(
													'Image: it’s saved to the media library, then one click adjusts it like in Word',
													'blubiq'
												),
												() => void insertImage()
											) }
										</>
									) }
									{ ! inline && (
										<span
											className="zz-richtext__sep"
											aria-hidden="true"
										/>
									) }
									{ tools( SECOND_ROW ) }
									<span
										className="zz-richtext__sep"
										aria-hidden="true"
									/>
									<div className="zz-richtext__pick">
										{ button(
											'chars',
											'text-special',
											__(
												'Special characters',
												'blubiq'
											),
											() =>
												setMenu(
													menu === 'chars'
														? ''
														: 'chars'
												),
											undefined,
											{
												'aria-haspopup': 'dialog',
												'aria-expanded':
													menu === 'chars',
											}
										) }
										<BarMenu
											wide
											open={ menu === 'chars' }
											onClose={ () => setMenu( '' ) }
										>
											<div
												className="zz-richtext__chars"
												role="group"
												aria-label={ __(
													'Special characters',
													'blubiq'
												) }
											>
												{ SPECIAL_CHARS.map(
													( char ) => (
														<button
															key={ char }
															type="button"
															onMouseDown={ (
																event
															) =>
																event.preventDefault()
															}
															onClick={ () =>
																insertChar(
																	char
																)
															}
														>
															{ char }
														</button>
													)
												) }
											</div>
										</BarMenu>
									</div>
									{ button(
										'plain',
										'text-paste',
										plain
											? __(
													'Paste as text: on. Pasted text loses its formatting',
													'blubiq'
												)
											: __( 'Paste as text', 'blubiq' ),
										() => setPlain( ! plain ),
										plain
									) }
									{ tools( [ 'clear' ] ) }
									<span
										className="zz-richtext__sep"
										aria-hidden="true"
									/>
									{ tools( [ 'undo', 'redo' ] ) }
									<span className="zz-richtext__end">
										{ ! inline &&
											button(
												'import',
												'file-up',
												__(
													'Import a file (Word, HTML or text)',
													'blubiq'
												),
												openImport,
												undefined,
												{
													'aria-haspopup': 'dialog',
												}
											) }
										{ button(
											'help',
											'help',
											__(
												'Keyboard shortcuts',
												'blubiq'
											),
											() => setShortcuts( true )
										) }
									</span>
								</div>
							) }
						</div>
					) }
					{ code ? (
						
						<CodeField
							label={ label }
							hideLabel
							language="html"
							value={ codeText }
							onChange={ ( next ) => {
								setCodeText( next );
								onChange( compactHtml( next ) );
							} }
						/>
					) : (
						<div
							ref={ ( el ) => {
								ref.current = el;
								setEditable( el );
							} }
							id={ id }
							
							className={ `zz-richtext__input${
								isEmptyHtml( value ) ? ' is-empty' : ''
							}` }
							
							style={
								Object.fromEntries(
									colors.map( ( item ) => [
										`--zz-color-${ item.key }`,
										item.color,
									] )
								) as React.CSSProperties
							}
							contentEditable
							tabIndex={ 0 }
							suppressContentEditableWarning
							role="textbox"
							aria-label={ label }
							aria-multiline={ ! inline || breaks }
							aria-invalid={ invalid || undefined }
							data-placeholder={ placeholder }
							onFocus={ ( event ) => {
								const doc = event.currentTarget.ownerDocument;
								
								doc.execCommand(
									'defaultParagraphSeparator',
									false,
									'p'
								);
								doc.execCommand(
									'styleWithCSS',
									false,
									'false'
								);
								
								
								const el = event.currentTarget;
								if ( ! inline && ! el.innerHTML.trim() ) {
									el.innerHTML = '<p><br></p>';
									const range = doc.createRange();
									range.setStart( el.firstChild as Node, 0 );
									range.collapse( true );
									doc.getSelection()?.removeAllRanges();
									doc.getSelection()?.addRange( range );
								}
								onFocus?.();
								refresh();
							} }
							onBlur={ () => {
								emit();
								setMention( null );
								onBlur?.();
							} }
							onInput={ () => {
								emit();
								findMention();
							} }
							onKeyUp={ ( event ) => {
								if (
									/^Arrow(Left|Right)$|^Home$|^End$/.test(
										event.key
									)
								) {
									findMention();
								}
							} }
							onKeyDown={ ( event ) => {
								const doc = event.currentTarget.ownerDocument;
								
								if ( mention && mentionList.length ) {
									if (
										event.key === 'ArrowDown' ||
										event.key === 'ArrowUp'
									) {
										event.preventDefault();
										const step =
											event.key === 'ArrowDown' ? 1 : -1;
										setMention( {
											...mention,
											active:
												( mention.active +
													step +
													mentionList.length ) %
												mentionList.length,
										} );
										return;
									}
									if (
										event.key === 'Enter' ||
										event.key === 'Tab'
									) {
										event.preventDefault();
										pickMention(
											mentionList[ mention.active ] ??
												mentionList[ 0 ]
										);
										return;
									}
									if ( event.key === 'Escape' ) {
										event.preventDefault();
										event.stopPropagation();
										setMention( null );
										return;
									}
								}
								const key = event.key.toLowerCase();
								const mod = event.metaKey || event.ctrlKey;
								
								const number = /^Digit([1-7])$/.exec(
									event.code
								)?.[ 1 ];
								if (
									! inline &&
									number &&
									event.altKey &&
									( mac ? event.ctrlKey : event.shiftKey )
								) {
									event.preventDefault();
									if ( '1' !== number ) {
										format(
											'7' === number
												? 'p'
												: `h${ number }`
										);
									}
								} else if (
									event.key === 'Enter' &&
									event.shiftKey
								) {
									event.preventDefault();
									doc.execCommand( 'insertLineBreak' );
									emit();
								} else if ( event.key === 'Enter' && inline ) {
									
									event.preventDefault();
									if ( breaks ) {
										doc.execCommand( 'insertLineBreak' );
										emit();
									}
								} else if ( key === 'k' && mod ) {
									event.preventDefault();
									link();
								} else if ( key === 'u' && mod ) {
									event.preventDefault();
									apply( 'underline' );
								} else if (
									key === 'y' &&
									mod &&
									! event.shiftKey
								) {
									
									event.preventDefault();
									apply( 'redo' );
								}
							} }
							onPaste={ ( event ) => {
								event.preventDefault();
								
								
								const html =
									event.clipboardData.getData( 'text/html' );
								event.currentTarget.ownerDocument.execCommand(
									'insertHTML',
									false,
									! plain && html && hasRichHtml( html )
										? pastedHtml( html, inline )
										: pasteToHtml(
												event.clipboardData.getData(
													'text/plain'
												),
												inline
											)
								);
								emit();
							} }
						/>
					) }
					{ ! code && ! full && (
						<ResizeHandle target={ () => ref.current } />
					) }
					{   }
					{   }
					{ ! code && images && ! inline && ! emailLocked() && (
						<TextImageTools
							root={ editable }
							onChange={ emit }
							colors={ colors }
							email={ isEmailMode() }
						/>
					) }
					{ mention &&
						mentionList.length > 0 &&
						
						createPortal(
							<ul
								className="zz-richtext__mentions"
								role="listbox"
								aria-label={ __( 'Tag a user', 'blubiq' ) }
								style={ mentionPlace( ref.current ) }
							>
								{ mentionList.map( ( user, index ) => (
									<li
										key={ user.id }
										role="option"
										aria-selected={
											index === mention.active
										}
										className={
											index === mention.active
												? 'is-active'
												: ''
										}
										
										onMouseDown={ ( event ) => {
											event.preventDefault();
											pickMention( user );
										} }
									>
										{ user.avatar && (
											<img
												src={ user.avatar }
												alt=""
												width={ 24 }
												height={ 24 }
											/>
										) }
										<span className="zz-richtext__mention-name">
											{ user.name }
										</span>
										<span className="zz-richtext__mention-slug">
											@{ user.slug }
										</span>
									</li>
								) ) }
							</ul>,
							document.body
						) }
				</div>
				{ help && (
					<p className="components-base-control__help zz-richtext__help-text">
						{ help }
					</p>
				) }
			</div>
			{ shortcuts && (
				<ShortcutsModal
					inline={ inline }
					onClose={ () => setShortcuts( false ) }
				/>
			) }
			{ linkFor && (
				<LinkModal
					initial={ linkFor.values }
					editing={ !! linkFor.anchor }
					onSave={ saveLink }
					onRemove={ removeLink }
					onClose={ () => {
						const range = linkFor.range;
						setLinkFor( null );
						restore( range );
					} }
				/>
			) }
			{ importing && (
				<FileImport
					title={ __( 'Import a file into the text', 'blubiq' ) }
					accept=".docx,.html,.htm,.txt,.md,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/html,text/plain"
					formats=".docx (Word), .html, .txt"
					read={ readImport }
					preview={ ( html ) => (
						<div
							className="zz-richtext__input zz-richtext__preview"
							
							dangerouslySetInnerHTML={ { __html: html } }
						/>
					) }
					onClose={ () => setImporting( false ) }
					onImport={ importFile }
				/>
			) }
		</div>
	);
}

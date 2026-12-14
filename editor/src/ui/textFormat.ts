





import { __, _x } from '../i18n';
import { keys } from './shortcuts';
import { ALIGNABLE, blockAlign, type BlockAlign } from './richTextHtml';

export type TextFormat =
	| 'bold'
	| 'italic'
	| 'mark'
	| 'link'
	| 'ul'
	| 'ol'
	| 'quote'
	| 'sup'
	| 'sub'
	| 'underline'
	| 'strike'
	| `align-${ BlockAlign }`;

export interface TextTool {
	key: TextFormat | 'unlink' | 'clear' | TextAction;
	icon: string;
	label: string;
	 
	keys?: string;
	 
	block?: boolean;
}

 
export const TEXT_TOOLS: ( TextTool | 'sep' )[] = [
	{
		key: 'bold',
		icon: 'text-bold',
		label: __( 'Bold', 'blubiq' ),
		keys: keys( 'mod+b' ),
	},
	{
		key: 'italic',
		icon: 'text-italic',
		label: __( 'Italic', 'blubiq' ),
		keys: keys( 'mod+i' ),
	},
	{ key: 'mark', icon: 'text-mark', label: __( 'Highlighted', 'blubiq' ) },
	'sep',
	{
		key: 'link',
		icon: 'link',
		label: __( 'Link', 'blubiq' ),
		keys: keys( 'mod+k' ),
	},
	{
		key: 'unlink',
		icon: 'unlink',
		label: _x( 'Remove the link', 'text format, take off', 'blubiq' ),
	},
	'sep',
	{
		key: 'ul',
		icon: 'text-list',
		label: __( 'Bulleted list', 'blubiq' ),
		block: true,
	},
	{
		key: 'ol',
		icon: 'text-list-ordered',
		label: __( 'Numbered list', 'blubiq' ),
		block: true,
	},
	{
		key: 'quote',
		icon: 'text-quote',
		label: __( 'Quote', 'blubiq' ),
		block: true,
	},
	'sep',
	{ key: 'sup', icon: 'text-sup', label: __( 'Superscript', 'blubiq' ) },
	{ key: 'sub', icon: 'text-sub', label: __( 'Subscript', 'blubiq' ) },
	{
		key: 'clear',
		icon: 'text-clear',
		label: __( 'Clear formatting', 'blubiq' ),
	},
];

 
export type TextAction = 'indent' | 'outdent' | 'undo' | 'redo';





export const MORE_TOOLS: TextTool[] = [
	{
		key: 'underline',
		icon: 'text-underline',
		label: __( 'Underline', 'blubiq' ),
		keys: keys( 'mod+u' ),
	},
	{
		key: 'strike',
		icon: 'text-strike',
		label: __( 'Strikethrough', 'blubiq' ),
	},
	{
		key: 'outdent',
		icon: 'text-outdent',
		label: __( 'Decrease indent', 'blubiq' ),
		block: true,
	},
	{
		key: 'indent',
		icon: 'text-indent',
		label: __( 'Increase indent', 'blubiq' ),
		block: true,
	},
	
	{
		key: 'align-left',
		icon: 'text-align-start',
		label: __( 'Align left', 'blubiq' ),
		block: true,
	},
	{
		key: 'align-center',
		icon: 'text-align-center',
		label: _x( 'Center', 'verb, text alignment', 'blubiq' ),
		block: true,
	},
	{
		key: 'align-right',
		icon: 'text-align-end',
		label: __( 'Align right', 'blubiq' ),
		block: true,
	},
	{
		key: 'align-justify',
		icon: 'text-align-justify',
		label: _x( 'Justify', 'verb, text format', 'blubiq' ),
		block: true,
	},
	{
		key: 'undo',
		icon: 'undo',
		label: __( 'Cancel', 'blubiq' ),
		keys: keys( 'mod+z' ),
	},
	{
		key: 'redo',
		icon: 'redo',
		label: __( 'Redo', 'blubiq' ),
		keys: keys( 'mod+y' ),
	},
];






export const textTool = ( key: TextTool[ 'key' ] ): TextTool | undefined =>
	[ ...TEXT_TOOLS, ...MORE_TOOLS ].find(
		( tool ): tool is TextTool => tool !== 'sep' && tool.key === key
	);






export const textTools = ( inline: boolean ): ( TextTool | 'sep' )[] =>
	TEXT_TOOLS.filter( ( tool ) => tool === 'sep' || ! inline || ! tool.block );







export function around(
	root: HTMLElement,
	selector: string
): HTMLElement | null {
	const selection = root.ownerDocument.getSelection();
	const node = selection?.anchorNode ?? null;
	const el =
		node && node.nodeType === 1
			? ( node as Element )
			: ( node?.parentElement ?? null );
	const found = el?.closest< HTMLElement >( selector ) ?? null;
	return found && root.contains( found ) && found !== root ? found : null;
}

 
function unwrap( el: HTMLElement ): void {
	el.replaceWith( ...Array.from( el.childNodes ) );
}






export function activeTextFormats(
	root: HTMLElement
): Partial< Record< TextFormat, boolean > > {
	const doc = root.ownerDocument;
	const state = ( command: string ) => {
		try {
			return doc.queryCommandState( command );
		} catch {
			return false;
		}
	};
	return {
		bold: state( 'bold' ),
		italic: state( 'italic' ),
		sup: state( 'superscript' ),
		sub: state( 'subscript' ),
		ul: !! around( root, 'ul' ),
		ol: !! around( root, 'ol' ),
		quote: !! around( root, 'blockquote' ),
		mark: !! around( root, 'mark' ),
		link: !! around( root, 'a' ),
		underline: state( 'underline' ),
		strike: state( 'strikeThrough' ),
		...( () => {
			const align = alignedBlocks( root )[ 0 ];
			const value = align ? blockAlign( align ) : '';
			return value ? { [ `align-${ value }` ]: true } : {};
		} )(),
	};
}

const ALIGN_SELECTOR = ALIGNABLE.join( ',' );







export function alignedBlocks( root: HTMLElement ): HTMLElement[] {
	const selection = root.ownerDocument.getSelection();
	if ( ! selection || ! selection.rangeCount ) {
		return [];
	}
	const range = selection.getRangeAt( 0 );
	if ( ! root.contains( range.commonAncestorContainer ) ) {
		return [];
	}
	const own = around( root, ALIGN_SELECTOR );
	if ( selection.isCollapsed ) {
		return own ? [ own ] : [];
	}
	const found = Array.from(
		root.querySelectorAll< HTMLElement >( ALIGN_SELECTOR )
	).filter(
		( el ) =>
			range.intersectsNode( el ) && ! el.querySelector( ALIGN_SELECTOR )
	);
	if ( found.length ) {
		return found;
	}
	return own ? [ own ] : [];
}








export function applyTextAlign( root: HTMLElement, align: BlockAlign ): void {
	let blocks = alignedBlocks( root );
	if ( ! blocks.length ) {
		
		root.ownerDocument.execCommand( 'formatBlock', false, 'p' );
		blocks = alignedBlocks( root );
	}
	const off = blocks.length > 0 && blockAlign( blocks[ 0 ] ) === align;
	blocks.forEach( ( el ) => {
		el.classList.forEach( ( name ) => {
			if ( name.startsWith( 'zz-align-' ) ) {
				el.classList.remove( name );
			}
		} );
		el.style.removeProperty( 'text-align' );
		el.removeAttribute( 'align' );
		if ( ! el.getAttribute( 'style' ) ) {
			el.removeAttribute( 'style' );
		}
		if ( ! off ) {
			el.classList.add( `zz-align-${ align }` );
		}
		if ( ! el.className ) {
			el.removeAttribute( 'class' );
		}
	} );
}









export function applyTextFormat(
	root: HTMLElement,
	key: Exclude< TextTool[ 'key' ], 'link' >
): void {
	const doc = root.ownerDocument;
	const run = ( command: string, arg?: string ) =>
		doc.execCommand( command, false, arg );
	switch ( key ) {
		case 'bold':
			run( 'bold' );
			break;
		case 'italic':
			run( 'italic' );
			break;
		case 'sup':
			run( 'superscript' );
			break;
		case 'underline':
			run( 'underline' );
			break;
		case 'strike':
			run( 'strikeThrough' );
			break;
		case 'indent':
		case 'outdent':
		case 'undo':
		case 'redo':
			run( key );
			break;
		case 'sub':
			run( 'subscript' );
			break;
		case 'ul':
			run( 'insertUnorderedList' );
			break;
		case 'ol':
			run( 'insertOrderedList' );
			break;
		case 'align-left':
		case 'align-center':
		case 'align-right':
		case 'align-justify':
			applyTextAlign( root, key.slice( 6 ) as BlockAlign );
			break;
		case 'quote':
			run(
				'formatBlock',
				around( root, 'blockquote' ) ? 'p' : 'blockquote'
			);
			break;
		case 'mark': {
			const mark = around( root, 'mark' );
			const selection = doc.getSelection();
			if ( mark ) {
				unwrap( mark );
			} else if ( selection && ! selection.isCollapsed ) {
				const range = selection.getRangeAt( 0 );
				const wrap = doc.createElement( 'mark' );
				wrap.appendChild( range.extractContents() );
				range.insertNode( wrap );
				selection.selectAllChildren( wrap );
			}
			break;
		}
		case 'unlink': {
			const a = around( root, 'a' );
			if ( a ) {
				unwrap( a );
			} else {
				run( 'unlink' );
			}
			break;
		}
		case 'clear': {
			run( 'removeFormat' );
			run( 'unlink' );
			const selection = doc.getSelection();
			root.querySelectorAll< HTMLElement >( 'mark' ).forEach(
				( mark ) => {
					if ( selection?.containsNode( mark, true ) ) {
						unwrap( mark );
					}
				}
			);
			break;
		}
	}
}

 
const hasColor = ( el: Element ): boolean =>
	/(?:^|;)\s*color\s*:/i.test( el.getAttribute( 'style' ) ?? '' );









export function applyTextColor( root: HTMLElement, color: string ): void {
	const doc = root.ownerDocument;
	const selection = doc.getSelection();
	const host = around( root, 'span[style]' );
	if ( ! color && host && hasColor( host ) ) {
		unwrap( host );
	}
	if ( ! selection || ! selection.rangeCount || selection.isCollapsed ) {
		return;
	}
	const range = selection.getRangeAt( 0 );
	const part = range.extractContents();
	part.querySelectorAll< HTMLElement >( 'span[style]' ).forEach( ( span ) => {
		if ( hasColor( span ) ) {
			unwrap( span );
		}
	} );
	if ( color ) {
		const span = doc.createElement( 'span' );
		span.setAttribute( 'style', `color:${ color }` );
		span.append( part );
		range.insertNode( span );
		selection.selectAllChildren( span );
	} else {
		range.insertNode( part );
	}
}










export function applyHighlight( root: HTMLElement, color: string ): void {
	const doc = root.ownerDocument;
	const selection = doc.getSelection();
	const host = around( root, 'mark' );
	if ( host && ( ! selection || selection.isCollapsed ) ) {
		if ( color ) {
			setMarkColor( host, color );
		} else {
			unwrap( host );
		}
		return;
	}
	if ( ! selection || ! selection.rangeCount || selection.isCollapsed ) {
		return;
	}
	const range = selection.getRangeAt( 0 );
	if ( host && host.contains( range.commonAncestorContainer ) ) {
		
		if ( color ) {
			setMarkColor( host, color );
		} else {
			unwrap( host );
		}
		return;
	}
	const part = range.extractContents();
	part.querySelectorAll< HTMLElement >( 'mark' ).forEach( unwrap );
	if ( color ) {
		const mark = doc.createElement( 'mark' );
		setMarkColor( mark, color );
		mark.append( part );
		range.insertNode( mark );
		selection.selectAllChildren( mark );
	} else {
		range.insertNode( part );
	}
}

 
function setMarkColor( mark: HTMLElement, color: string ): void {
	if ( color === 'default' ) {
		mark.removeAttribute( 'style' );
	} else {
		mark.setAttribute( 'style', `background-color:${ color }` );
	}
}

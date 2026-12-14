














import { __ } from '../i18n';
import { findHostWidget, hostWidgets, type HostWidget } from './hostWidgets';

 
export const HOST_FILLED_ATTR = 'data-zz-host-filled';

 
const TAGS = new Set( [
	'a',
	'abbr',
	'b',
	'blockquote',
	'br',
	'button',
	'caption',
	'code',
	'del',
	'div',
	'em',
	'figcaption',
	'figure',
	'h1',
	'h2',
	'h3',
	'h4',
	'h5',
	'h6',
	'hr',
	'i',
	'img',
	'input',
	'label',
	'li',
	'mark',
	'ol',
	'optgroup',
	'option',
	'p',
	'pre',
	's',
	'select',
	'small',
	'span',
	'strong',
	'sub',
	'sup',
	'table',
	'tbody',
	'td',
	'textarea',
	'tfoot',
	'th',
	'thead',
	'time',
	'tr',
	'u',
	'ul',
] );

 
const DROP = new Set( [
	'script',
	'style',
	'iframe',
	'frame',
	'frameset',
	'object',
	'embed',
	'applet',
	'noscript',
	'template',
	'link',
	'meta',
	'base',
	'svg',
	'math',
	'title',
	'head',
	'audio',
	'video',
	'canvas',
	'portal',
] );

 
const ATTRS = new Set( [
	'class',
	'role',
	'style',
	'alt',
	'width',
	'height',
	'placeholder',
	'value',
	'name',
	'checked',
	'disabled',
	'readonly',
	'selected',
	'multiple',
	'rows',
	'cols',
	'colspan',
	'rowspan',
	'for',
	'datetime',
	'type',
	'src',
	'href',
	'min',
	'max',
	'step',
	'maxlength',
	'label',
] );

 
const INPUT_TYPES = new Set( [
	'text',
	'email',
	'tel',
	'number',
	'date',
	'time',
	'checkbox',
	'radio',
	'search',
	'url',
	'password',
	'range',
] );








export function safeHostUrl( value: string, images = false ): boolean {
	const url = value.replace( /[\u0000- \u007f-\u009f]/g, '' );
	if ( images && /^data:image\/(?:png|jpe?g|gif|webp|avif);/i.test( url ) ) {
		return true;
	}
	const scheme = /^([^/?#]*?):/.exec( url );
	if ( ! scheme ) {
		return true;
	}
	return /^(?:https?|mailto|tel)$/i.test( scheme[ 1 ] );
}

 
const safeStyle = ( value: string ): boolean =>
	! /url\s*\(|expression\s*\(|@import|javascript:|behavior\s*:|-moz-binding|\\/i.test(
		value
	);







function cleanElement( source: Element, doc: Document ): HTMLElement {
	const tag = source.tagName.toLowerCase();
	const out = doc.createElement( tag );
	for ( const { name, value } of Array.from( source.attributes ) ) {
		const attr = name.toLowerCase();
		if ( ! ATTRS.has( attr ) && ! /^aria-[a-z]+$/.test( attr ) ) {
			continue;
		}
		if ( attr === 'href' && ( tag !== 'a' || ! safeHostUrl( value ) ) ) {
			continue;
		}
		if (
			attr === 'src' &&
			( tag !== 'img' || ! safeHostUrl( value, true ) )
		) {
			continue;
		}
		if ( attr === 'style' && ! safeStyle( value ) ) {
			continue;
		}
		if ( attr === 'type' ) {
			if ( tag === 'input' ) {
				out.setAttribute(
					'type',
					INPUT_TYPES.has( value.toLowerCase() ) ? value : 'text'
				);
			} else if ( tag === 'button' ) {
				out.setAttribute( 'type', 'button' );
			}
			continue;
		}
		out.setAttribute( attr, value );
	}
	if ( tag === 'button' ) {
		out.setAttribute( 'type', 'button' );
	}
	return out;
}








function copyClean( from: Node, to: Node, doc: Document ): void {
	for ( const child of Array.from( from.childNodes ) ) {
		if ( child.nodeType === 3 ) {
			to.appendChild( doc.createTextNode( child.textContent ?? '' ) );
			continue;
		}
		if ( child.nodeType !== 1 ) {
			continue;
		}
		const element = child as Element;
		const tag = element.tagName.toLowerCase();
		if ( DROP.has( tag ) ) {
			continue;
		}
		if ( ! TAGS.has( tag ) ) {
			
			copyClean( element, to, doc );
			continue;
		}
		const clean = cleanElement( element, doc );
		copyClean( element, clean, doc );
		to.appendChild( clean );
	}
}









export function sanitizeHostHtml(
	html: string,
	doc: Document
): DocumentFragment {
	const template = doc.createElement( 'template' );
	template.innerHTML = String( html ?? '' );
	const fragment = doc.createDocumentFragment();
	copyClean( template.content, fragment, doc );
	return fragment;
}






function propsOf( element: Element ): Record< string, unknown > {
	try {
		const value: unknown = JSON.parse(
			element.getAttribute( 'data-props' ) || '{}'
		);
		return value && typeof value === 'object' && ! Array.isArray( value )
			? ( value as Record< string, unknown > )
			: {};
	} catch {
		return {};
	}
}









function placeholder(
	doc: Document,
	name: string,
	widget: HostWidget | undefined
): HTMLElement {
	const box = doc.createElement( 'div' );
	box.className = 'zz-host__placeholder';
	box.textContent = widget
		? widget.title
		: `${ name || __( 'Host widget', 'blubiq' ) } · ${ __(
				'not available here',
				'blubiq'
			) }`;
	return box;
}









export async function fillHostPreview(
	element: HTMLElement,
	list: HostWidget[] = hostWidgets()
): Promise< void > {
	const name = element.getAttribute( 'data-zz-host' ) ?? '';
	const key = `${ name }\n${ element.getAttribute( 'data-props' ) ?? '' }`;
	if ( element.getAttribute( HOST_FILLED_ATTR ) === key ) {
		return;
	}
	element.setAttribute( HOST_FILLED_ATTR, key );
	const doc = element.ownerDocument;
	const widget = findHostWidget( name, list );
	let html: string | null | undefined = null;
	if ( widget?.preview !== undefined ) {
		try {
			html =
				typeof widget.preview === 'function'
					? await widget.preview( propsOf( element ) )
					: widget.preview;
		} catch ( error ) {
			// eslint-disable-next-line no-console
			console.warn( 'blubiq: anteprima di', name, error );
		}
	}
	if ( element.getAttribute( HOST_FILLED_ATTR ) !== key ) {
		return;
	}
	if ( typeof html === 'string' && html.trim() !== '' ) {
		element.replaceChildren( sanitizeHostHtml( html, doc ) );
	} else {
		element.replaceChildren( placeholder( doc, name, widget ) );
	}
}

 
export const HOST_PREVIEW_CSS = `
/* Widget dell'ospite (ADR 0109 § 14): l'anteprima non si usa nell'editor, il clic seleziona il nodo. */
.zz-host { display: block; min-height: 24px; }
.zz-host > * { pointer-events: none; }
.zz-host__placeholder { display: grid; min-height: 96px; place-items: center; padding: 16px; outline: 1px dashed #a184ce; outline-offset: -4px; background: #f8f8f4; color: #31264b; font: 14px/1.4 system-ui, sans-serif; text-align: center; }
`;







export function watchHostPreviews( doc: Document ): () => void {
	const view = doc.defaultView;
	if ( ! view || ! doc.body ) {
		return () => {};
	}
	let frame = 0;
	const scan = () => {
		frame = 0;
		const list = hostWidgets();
		doc.querySelectorAll< HTMLElement >( '.zz-host[data-zz-host]' ).forEach(
			( element ) => void fillHostPreview( element, list )
		);
	};
	const schedule = () => {
		if ( ! frame ) {
			frame = view.setTimeout( scan, 0 );
		}
	};
	scan();
	const observer = new view.MutationObserver( schedule );
	observer.observe( doc.body, { childList: true, subtree: true } );
	return () => {
		observer.disconnect();
		if ( frame ) {
			view.clearTimeout( frame );
		}
	};
}

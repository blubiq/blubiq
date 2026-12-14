









import { cleanRichHtml as clean } from '../ui/richTextHtml';

export type InlineKind = 'inline' | 'block' | 'plain';

export interface EditableTarget {
	kind: InlineKind;
	 
	element: HTMLElement;
	 
	path: string;
	 
	base: 'props.text' | 'props.html';
}









function visibleVersion(
	node: HTMLElement,
	base: 'props.text' | 'props.html'
): { element: HTMLElement; path: string } {
	const versions = Array.from( node.children ).filter(
		( child ): child is HTMLElement => child.classList.contains( 'zz-dv' )
	);
	const view = node.ownerDocument.defaultView;
	const shown = versions.find(
		( version ) => view?.getComputedStyle( version ).display !== 'none'
	);
	const device = shown?.dataset.zzDv;
	if ( ! shown || ! device ) {
		return { element: node, path: base };
	}
	return device === 'base'
		? { element: shown, path: base }
		: {
				element: shown,
				path: `${ base }ByDevice.${ device }`,
			};
}

 
export function editableTarget( node: HTMLElement ): EditableTarget | null {
	
	const own = Array.from(
		node.querySelectorAll< HTMLElement >( '[data-zz-inline]' )
	).find( ( el ) => el.parentElement?.closest( '[data-zz-id]' ) === node );
	if ( own ) {
		const block = node.dataset.zzType === 'text';
		const path: EditableTarget[ 'base' ] = block
			? 'props.html'
			: 'props.text';
		return {
			kind: block ? 'block' : 'inline',
			element: own,
			path,
			base: path,
		};
	}
	switch ( node.dataset.zzType ) {
		case 'heading':
			return {
				kind: 'inline',
				base: 'props.text',
				...visibleVersion( node, 'props.text' ),
			};
		case 'text':
			return {
				kind: 'block',
				base: 'props.html',
				...visibleVersion( node, 'props.html' ),
			};
		case 'button': {
			const label = Array.from( node.children ).find(
				( child ): child is HTMLElement =>
					child.tagName === 'SPAN' &&
					! child.classList.contains( 'zz-icon' )
			);
			return label
				? {
						kind: 'inline',
						element: label,
						path: 'props.text',
						base: 'props.text',
					}
				: null;
		}
	}
	return null;
}

 
export function extractValue( target: EditableTarget ): string {
	const { kind, element } = target;
	if ( kind === 'plain' ) {
		return ( element.textContent ?? '' ).replace( /\s+/g, ' ' ).trim();
	}
	if ( kind === 'inline' ) {
		return clean( element, false ).replace( /\s+/g, ' ' ).trim();
	}
	
	const html = clean( element, true ).trim();
	return /^<(p|h[2-6]|ul|ol|blockquote)[\s>]/.test( html ) || html === ''
		? html
		: `<p>${ html }</p>`;
}

 
const SHORTCODE = /\[\/?[A-Za-z0-9_-]+[\s\]\/]/;









export function sourceForEditing( html: unknown ): string | null {
	if ( typeof html !== 'string' || ! SHORTCODE.test( html ) ) {
		return null;
	}
	
	const parsed = new DOMParser().parseFromString( html, 'text/html' );
	return clean( parsed.body, true );
}

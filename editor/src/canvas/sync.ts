



import type { RenderResult } from '../api/types';
import { playAll, preview } from '../../../runtime/src/motion';
import { findNodeById } from './nodes';
import { reapplyLive } from './instantStyle';

interface IframeRuntime {
	mount: ( root?: ParentNode ) => void;
	unmount: ( root?: ParentNode ) => void;
}

const MANIFEST_ID = 'zz-runtime-manifest';

 
function upsertNodeCss( doc: Document, id: string, css: string ): void {
	let style = doc.head.querySelector< HTMLStyleElement >(
		`style[data-zz-css="${ id }"]`
	);
	if ( ! style ) {
		style = doc.createElement( 'style' );
		style.dataset.zzCss = id;
		doc.head.appendChild( style );
	}
	
	if ( style.textContent === css ) {
		return;
	}
	style.textContent = css;
}

const MOTION_VARS = /--zz-(?:motion|effect)-[a-z]+:\s*[^;]+;/g;







export function motionKey( el: Element | null, css: string ): string {
	return [
		el?.getAttribute( 'data-zz-motion' ) ?? '',
		el?.getAttribute( 'data-zz-text' ) ?? '',
		el?.getAttribute( 'data-zz-image' ) ?? '',
		el?.hasAttribute( 'data-zz-stagger' ) ? 'stagger' : '',
		...( css.match( MOTION_VARS ) ?? [] ),
	].join( '|' );
}

const previews = new WeakMap< Document, { refresh: () => void } >();






export function refreshMotion( doc: Document ): void {
	const current = previews.get( doc );
	if ( current ) {
		current.refresh();
		return;
	}
	previews.set( doc, preview( doc ) );
}

 
export const ENTERS = '[data-zz-motion], [data-zz-text], [data-zz-image]';

 
function ensureComponents(
	doc: Document,
	components: RenderResult[ 'components' ]
): void {
	
	let manifestEl = doc.querySelector< HTMLScriptElement >(
		`script[id="${ MANIFEST_ID }"][type="application/json"]`
	);
	let manifest: { components: Record< string, { js: string } > } = {
		components: {},
	};
	try {
		manifest = JSON.parse( manifestEl?.textContent || '{"components":{}}' );
	} catch {}

	for ( const [ key, { css, js } ] of Object.entries( components ) ) {
		if (
			css &&
			! doc.head.querySelector( `style[data-zz-component="${ key }"]` )
		) {
			const style = doc.createElement( 'style' );
			style.dataset.zzComponent = key;
			style.textContent = css;
			doc.head.appendChild( style );
		}
		if ( js ) {
			manifest.components[ key ] = { js };
		}
	}
	if ( ! manifestEl ) {
		manifestEl = doc.createElement( 'script' );
		manifestEl.id = MANIFEST_ID;
		manifestEl.setAttribute( 'type', 'application/json' );
		doc.body.appendChild( manifestEl );
	}
	manifestEl.textContent = JSON.stringify( manifest );
}
















export function freshNode(
	fragment: DocumentFragment,
	id: string
): Element | null {
	const own = Array.from( fragment.children ).find(
		( child ) => child.getAttribute( 'data-zz-id' ) === id
	);
	if ( own ) {
		return own;
	}
	
	return (
		Array.from( fragment.children ).find(
			( child ) =>
				! /^(style|script|link|template|noscript|meta)$/i.test(
					child.tagName
				)
		) ?? null
	);
}

export function applyRender(
	doc: Document,
	result: RenderResult,
	place?: ( id: string, el: HTMLElement ) => boolean
): string[] {
	const runtime = (
		doc.defaultView as ( Window & { blubiq?: IframeRuntime } ) | null
	 )?.blubiq;
	const missing: string[] = [];

	ensureComponents( doc, result.components );
	const oldCss = ( id: string ) =>
		doc.head.querySelector( `style[data-zz-css="${ id }"]` )?.textContent ??
		'';
	const before = new Map(
		Object.keys( result.html ).map( ( id ) => [
			id,
			motionKey( findNodeById( doc, id ), oldCss( id ) ),
		] )
	);
	for ( const [ id, css ] of Object.entries( result.nodeCss ) ) {
		upsertNodeCss( doc, id, css );
	}
	for ( const [ id, html ] of Object.entries( result.html ) ) {
		const el = findNodeById( doc, id );
		const template = doc.createElement( 'template' );
		template.innerHTML = html;
		
		
		
		const fresh = freshNode( template.content, id );
		if ( ! el ) {
			if ( fresh && place?.( id, fresh as HTMLElement ) ) {
				runtime?.mount( fresh );
			} else {
				missing.push( id );
			}
			continue;
		}
		if ( ! fresh ) {
			continue;
		}
		runtime?.unmount( el );
		el.replaceWith( fresh );
		
		reapplyLive( id, fresh as HTMLElement );
		runtime?.mount( fresh );
		
		
		const changed =
			motionKey( fresh, result.nodeCss[ id ] ?? '' ) !== before.get( id );
		if ( changed && fresh.matches( ENTERS ) ) {
			playAll( fresh as HTMLElement );
		}
	}
	refreshMotion( doc );
	return missing;
}

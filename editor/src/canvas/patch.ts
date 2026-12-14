














import type { DocNode, ZzDocument } from '../api/types';
import { childrenBox, nodeChildren } from './liveDrag';
import { findNodeById } from './nodes';
import { isLoop, withLoops } from '../loops/query';

 
const LAYOUT = new Set( [ 'page', 'section', 'container' ] );
 
export const COPY_OF = 'data-zz-copy-of';
const COPY_ID = 'data-zz-copy-id';
 
const COMPONENT = '[data-zz-component]';

export interface Patch {
	 
	remove: string[];
	 
	clones: { id: string; from: string; ids: Record< string, string > }[];
	 
	order: string[];
	 
	render: string[];
}

interface Entry {
	node: DocNode;
	parent: string | null;
}

function indexOf( doc: ZzDocument ): Map< string, Entry > {
	const map = new Map< string, Entry >();
	const walk = ( node: DocNode, parent: string | null ) => {
		map.set( node.id, { node, parent } );
		node.children?.forEach( ( child ) => walk( child, node.id ) );
	};
	walk( doc.root, null );
	return map;
}

 
const own = ( node: DocNode ) =>
	JSON.stringify( { ...node, children: undefined } );
const whole = ( node: DocNode ) => JSON.stringify( node );






const bare = ( node: DocNode ): unknown => ( {
	...node,
	id: undefined,
	children: node.children?.map( bare ),
} );
 
const shape = ( node: DocNode ) => JSON.stringify( bare( node ) );

 
function idMap(
	from: DocNode,
	to: DocNode,
	map: Record< string, string > = {}
): Record< string, string > {
	map[ from.id ] = to.id;
	from.children?.forEach( ( child, i ) =>
		idMap( child, to.children![ i ], map )
	);
	return map;
}

 
function idsIn( node: DocNode, out: string[] = [] ): string[] {
	out.push( node.id );
	node.children?.forEach( ( child ) => idsIn( child, out ) );
	return out;
}










export function planChange(
	before: ZzDocument,
	after: ZzDocument,
	ids: string[]
): Patch {
	const was = indexOf( before );
	const is = indexOf( after );
	const patch: Patch = { remove: [], clones: [], order: [], render: [] };

	const render = ( id: string ) => {
		if ( ! patch.render.includes( id ) ) {
			patch.render.push( id );
		}
	};
	
	for ( const id of withLoops( after.root, ids ) ) {
		const now = is.get( id )?.node;
		const then = was.get( id )?.node;
		if ( ! now ) {
			continue;
		}
		if (
			! then ||
			! LAYOUT.has( now.type ) ||
			isLoop( now ) ||
			own( now ) !== own( then )
		) {
			render( id );
			continue;
		}
		const children = now.children ?? [];
		children.forEach( ( child, i ) => {
			const old = was.get( child.id )?.node;
			if ( old ) {
				
				if ( whole( old ) !== whole( child ) ) {
					render( child.id );
				}
				return;
			}
			
			const source = children[ i - 1 ];
			const drawn = source && was.get( source.id )?.node;
			if (
				source &&
				drawn &&
				whole( drawn ) === whole( source ) &&
				shape( source ) === shape( child )
			) {
				patch.clones.push( {
					id: child.id,
					from: source.id,
					ids: idMap( source, child ),
				} );
				return;
			}
			render( child.id );
		} );
		for ( const child of then.children ?? [] ) {
			if ( ! is.has( child.id ) ) {
				patch.remove.push( child.id );
			}
		}
		patch.order.push( id );
	}
	return patch;
}

interface IframeRuntime {
	mount: ( root?: ParentNode ) => void;
	unmount: ( root?: ParentNode ) => void;
}

const runtimeOf = ( doc: Document ) =>
	( doc.defaultView as ( Window & { blubiq?: IframeRuntime } ) | null )
		?.blubiq;

const escape = ( id: string ) => id.replace( /[^A-Za-z0-9_-]/g, '' );

 
function renameIds( text: string, ids: Record< string, string > ): string {
	const keys = Object.keys( ids ).map( escape ).filter( Boolean );
	if ( ! keys.length ) {
		return text;
	}
	const pattern = new RegExp( `\\b(${ keys.join( '|' ) })\\b`, 'g' );
	return text.replace( pattern, ( found ) => ids[ found ] ?? found );
}

 
function nextNode( el: Element ): Element | null {
	let next = el.nextElementSibling;
	while ( next && ! next.hasAttribute( 'data-zz-id' ) ) {
		next = next.nextElementSibling;
	}
	return next;
}











export function placeNode(
	doc: Document,
	after: ZzDocument,
	id: string,
	el: HTMLElement
): boolean {
	const entry = indexOf( after ).get( id );
	const parentEl = entry?.parent ? findNodeById( doc, entry.parent ) : null;
	if ( ! entry?.parent || ! parentEl ) {
		return false;
	}
	const siblings = indexOf( after ).get( entry.parent )?.node.children ?? [];
	const at = siblings.findIndex( ( child ) => child.id === id );
	for ( let i = at - 1; i >= 0; i-- ) {
		const prev = findNodeById( doc, siblings[ i ].id );
		if ( prev && prev !== el ) {
			prev.after( el );
			return true;
		}
	}
	for ( let i = at + 1; i < siblings.length; i++ ) {
		const next = findNodeById( doc, siblings[ i ].id );
		if ( next && next !== el ) {
			next.before( el );
			return true;
		}
	}
	childrenBox( parentEl ).appendChild( el );
	return true;
}










export function applyPatch(
	doc: Document,
	patch: Patch,
	before: ZzDocument,
	after: ZzDocument
): string[] {
	const runtime = runtimeOf( doc );
	const render = [ ...patch.render ];
	const was = indexOf( before );

	for ( const id of patch.remove ) {
		const el = findNodeById( doc, id );
		if ( el ) {
			runtime?.unmount( el );
			el.remove();
		}
		const node = was.get( id )?.node;
		for ( const gone of node ? idsIn( node ) : [ id ] ) {
			doc.head
				.querySelector( `style[data-zz-css="${ escape( gone ) }"]` )
				?.remove();
		}
	}

	for ( const clone of patch.clones ) {
		
		if ( findNodeById( doc, clone.id ) ) {
			continue;
		}
		const source = findNodeById( doc, clone.from );
		const shown = doc.querySelector(
			`[${ COPY_OF }="${ escape( clone.from ) }"]`
		);
		if ( ! source || ! placeClone( doc, source, clone.ids, shown ) ) {
			render.push( clone.id );
		}
	}

	for ( const id of patch.order ) {
		const parentEl = findNodeById( doc, id );
		const node = indexOf( after ).get( id )?.node;
		if ( ! parentEl || ! node ) {
			render.push( id );
			continue;
		}
		const current = nodeChildren( parentEl );
		let prev: HTMLElement | null = null;
		for ( const child of node.children ?? [] ) {
			const el = findNodeById( doc, child.id );
			if ( ! el ) {
				continue;
			}
			
			if ( prev ) {
				if ( nextNode( prev ) !== el ) {
					prev.after( el );
				}
			} else if ( current[ 0 ] && current[ 0 ] !== el ) {
				current[ 0 ].before( el );
			} else if ( ! current[ 0 ] ) {
				childrenBox( parentEl ).appendChild( el );
			}
			prev = el;
		}
	}
	return render;
}








export function dropPreviews( doc: Document ): void {
	doc.querySelectorAll( `[${ COPY_OF }], [data-zz-incoming]` ).forEach(
		( el ) => el.remove()
	);
}











function placeClone(
	doc: Document,
	source: Element,
	ids: Record< string, string >,
	shown: Element | null = null
): boolean {
	if ( source.matches( COMPONENT ) || source.querySelector( COMPONENT ) ) {
		return false;
	}
	const template = doc.createElement( 'template' );
	template.innerHTML = renameIds( source.outerHTML, ids );
	const fresh = template.content.firstElementChild as HTMLElement | null;
	if ( ! fresh ) {
		return false;
	}
	
	fresh.removeAttribute( 'contenteditable' );
	fresh.removeAttribute( 'data-zz-dragging' );
	fresh
		.querySelectorAll( '[contenteditable]' )
		.forEach( ( el ) => el.removeAttribute( 'contenteditable' ) );
	fresh
		.querySelectorAll( '[data-zz-add-space]' )
		.forEach( ( el ) => el.remove() );
	for ( const [ from, to ] of Object.entries( ids ) ) {
		const css = doc.head.querySelector(
			`style[data-zz-css="${ escape( from ) }"]`
		);
		if (
			css &&
			! doc.head.querySelector( `style[data-zz-css="${ escape( to ) }"]` )
		) {
			const style = doc.createElement( 'style' );
			style.dataset.zzCss = to;
			style.textContent = renameIds( css.textContent ?? '', ids );
			css.after( style );
		}
	}
	if ( shown ) {
		shown.replaceWith( fresh );
	} else {
		source.after( fresh );
	}
	runtimeOf( doc )?.mount( fresh );
	return true;
}










export function showDuplicate(
	doc: Document,
	id: string,
	ids: Record< string, string >
): boolean {
	const source = findNodeById( doc, id );
	return !! source && placeClone( doc, source, ids );
}










export function showCopy( doc: Document, id: string ): boolean {
	const source = findNodeById( doc, id );
	if (
		! source ||
		source.matches( COMPONENT ) ||
		source.querySelector( COMPONENT )
	) {
		return false;
	}
	const copy = source.cloneNode( true ) as HTMLElement;
	for ( const el of [ copy, ...copy.querySelectorAll( '[data-zz-id]' ) ] ) {
		el.setAttribute( COPY_ID, el.getAttribute( 'data-zz-id' ) ?? '' );
		el.removeAttribute( 'data-zz-id' );
		el.removeAttribute( 'contenteditable' );
	}
	copy.querySelectorAll( '[data-zz-add-space]' ).forEach( ( el ) =>
		el.remove()
	);
	copy.setAttribute( COPY_OF, id );
	copy.setAttribute( 'aria-hidden', 'true' );
	source.after( copy );
	return true;
}













import type { RenderResult } from '../api/types';
import type { DropPosition } from '../document/move';
import { animated, placeElement, Reflow } from './liveDrag';

 
export const LIVE_INSERT_CSS = `
[data-zz-incoming] { pointer-events: none !important; outline: 2px dashed #5b4a86; outline-offset: 2px; }
[data-zz-incoming][data-zz-type="section"], [data-zz-incoming][data-zz-type="global"] { outline-offset: -2px; }
.zz-incoming-wait { box-sizing: border-box; min-height: 56px; border-radius: 10px; background: rgb(208 234 99 / 22%); }
`;

const INCOMING = 'data-zz-incoming';

 
export function pageSections( page: Element ): HTMLElement[] {
	return Array.from( page.children ).filter(
		( el ): el is HTMLElement =>
			( el as HTMLElement ).dataset !== undefined &&
			! el.hasAttribute( INCOMING ) &&
			( ( el as HTMLElement ).dataset.zzType === 'section' ||
				( el as HTMLElement ).dataset.zzType === 'global' )
	);
}










export function incomingElement(
	doc: Document,
	result: RenderResult,
	type: string
): HTMLElement | null {
	const template = doc.createElement( 'template' );
	template.innerHTML = Object.values( result.html ).join( '' );
	const top = template.content.firstElementChild as HTMLElement | null;
	
	const el =
		top && top.dataset.zzType !== type && /^[a-z]+$/.test( type )
			? ( top.querySelector< HTMLElement >(
					`[data-zz-type="${ type }"]`
				) ?? top )
			: top;
	if ( ! el ) {
		return null;
	}
	for ( const each of [ el, ...el.querySelectorAll( '[data-zz-id]' ) ] ) {
		each.removeAttribute( 'data-zz-id' );
	}
	el.setAttribute( INCOMING, '' );
	return el;
}

export class LiveInsert {
	el: HTMLElement;
	private readonly doc: Document;
	private readonly motion: boolean;
	private reflow: Reflow;
	private readonly css: HTMLStyleElement;

	constructor( doc: Document ) {
		this.doc = doc;
		this.motion = animated( doc.defaultView as Window );
		this.el = doc.createElement( 'div' );
		this.el.className = 'zz-incoming-wait';
		this.el.setAttribute( INCOMING, '' );
		this.reflow = new Reflow( this.el, this.motion );
		this.css = doc.head.appendChild( doc.createElement( 'style' ) );
		this.css.setAttribute( 'data-zz-incoming-css', '' );
	}

	





	fill( result: RenderResult, type: string ): void {
		const real = incomingElement( this.doc, result, type );
		if ( ! real ) {
			return;
		}
		const present = ( key: string ) =>
			!! this.doc.head.querySelector(
				`style[data-zz-component="${ key }"]`
			);
		this.css.textContent = [
			...Object.entries( result.components )
				.filter( ( [ key ] ) => ! present( key ) )
				.map( ( [ , component ] ) => component.css ),
			result.css,
			...Object.values( result.nodeCss ),
		].join( '\n' );
		const old = this.el;
		this.el = real;
		this.reflow.cancel();
		this.reflow = new Reflow( real, this.motion );
		if ( old.isConnected ) {
			this.reflow.run( () => {
				old.replaceWith( real );
				return true;
			}, old.parentElement );
		}
	}

	





	place( target: HTMLElement, position: DropPosition ): void {
		this.reflow.run(
			() => placeElement( this.el, target, position ),
			position === 'inside' ? target : target.parentElement
		);
	}

	





	placeAmongSections( page: HTMLElement, index: number ): void {
		const sections = pageSections( page );
		const before =
			sections[ index ] ??
			
			page.querySelector< HTMLElement >( ':scope > [data-zz-add-space]' );
		this.reflow.run( () => {
			if ( before ) {
				if ( before.previousElementSibling === this.el ) {
					return false;
				}
				before.before( this.el );
				return true;
			}
			if (
				this.el.parentElement === page &&
				! this.el.nextElementSibling
			) {
				return false;
			}
			page.appendChild( this.el );
			return true;
		}, page );
	}

	





	placeInSlot( slot: HTMLElement ): void {
		this.reflow.run( () => {
			if (
				slot.previousElementSibling === this.el &&
				slot.style.display === 'none'
			) {
				return false;
			}
			slot.style.display = 'none';
			slot.before( this.el );
			return true;
		}, slot.parentElement );
	}

	 
	clear(): void {
		if ( this.el.isConnected ) {
			this.reflow.run( () => {
				this.el.remove();
				return true;
			}, this.el.parentElement );
		}
		this.css.remove();
	}

	






	settle( after = 4000 ): void {
		const view = this.doc.defaultView;
		view?.setTimeout( () => {
			this.el.remove();
			this.css.remove();
		}, after );
	}

	 
	get moving(): boolean {
		return this.reflow.moving;
	}

	 
	snap(): void {
		this.reflow.cancel();
	}
}

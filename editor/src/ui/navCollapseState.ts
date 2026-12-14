
























import { __ } from '../i18n';
import './nav-collapse.css';

 
export const NAV_KEY = 'blubiq:nav-collapsed';

 
export const NAV_DESKTOP = '(min-width: 961px)';

 
const TIP_DELAY = 250;

 
export function readNavCollapsed(): boolean {
	try {
		return window.localStorage.getItem( NAV_KEY ) === '1';
	} catch {
		return false;
	}
}






export function saveNavCollapsed( collapsed: boolean ): void {
	try {
		if ( collapsed ) {
			window.localStorage.setItem( NAV_KEY, '1' );
		} else {
			window.localStorage.removeItem( NAV_KEY );
		}
	} catch {}
}






export const navToggleLabel = ( collapsed: boolean ): string =>
	collapsed
		? __( 'Expand the menu', 'blubiq' )
		: __( 'Collapse menu', 'blubiq' );





export const NAV_TOGGLE_ICON =
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" focusable="false"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path class="zz-navc__arrow" d="m16 15-3-3 3-3"/></svg>';







export function syncNavToggle( button: HTMLElement, collapsed: boolean ): void {
	button.setAttribute( 'aria-expanded', collapsed ? 'false' : 'true' );
	button.setAttribute( 'aria-label', navToggleLabel( collapsed ) );
}








export function navTipText( el: Element, collapsed: boolean ): string {
	if ( el.classList.contains( 'zz-navc__toggle' ) ) {
		return el.getAttribute( 'aria-label' ) ?? '';
	}
	if ( ! collapsed ) {
		return '';
	}
	const text = ( selector: string ) =>
		el.querySelector( selector )?.textContent?.trim() ?? '';
	const badge = text( '.zz-navc__badge' );
	return badge
		? `${ text( '.zz-navc__label' ) } · ${ badge }`
		: text( '.zz-navc__label' );
}

 
function keyboardFocus( el: Element ): boolean {
	try {
		return el.matches( ':focus-visible' );
	} catch {
		return true;
	}
}

 
let bubble: HTMLElement | null = null;
 
let lastClosed = 0;

function tipElement(): HTMLElement {
	if ( ! bubble?.isConnected ) {
		bubble = document.createElement( 'div' );
		bubble.className = 'zz-navc-tip';
		
		bubble.setAttribute( 'aria-hidden', 'true' );
		document.body.append( bubble );
	}
	return bubble;
}








export function navTips( nav: HTMLElement ): () => void {
	let timer: ReturnType< typeof setTimeout > | undefined;
	let target: Element | null = null;
	const collapsed = () =>
		!! nav.parentElement?.classList.contains( 'is-collapsed' );
	const desktop = () => window.matchMedia?.( NAV_DESKTOP ).matches ?? true;
	const itemOf = ( node: EventTarget | null ) =>
		node instanceof Element
			? node.closest( '.zz-navc__toggle, .zz-navc__item' )
			: null;

	const hide = () => {
		clearTimeout( timer );
		if ( bubble?.classList.contains( 'is-open' ) ) {
			lastClosed = Date.now();
			bubble.classList.remove( 'is-open' );
		}
		target = null;
	};
	const show = ( el: Element, wait: number ) => {
		const text = desktop() ? navTipText( el, collapsed() ) : '';
		hide();
		if ( ! text ) {
			return;
		}
		target = el;
		const open = () => {
			const tip = tipElement();
			const rect = el.getBoundingClientRect();
			
			const rtl = getComputedStyle( el ).direction === 'rtl';
			tip.textContent = text;
			tip.style.left = rtl ? '' : `${ Math.round( rect.right + 10 ) }px`;
			tip.style.right = rtl
				? `${ Math.round(
						document.documentElement.clientWidth - rect.left + 10
					) }px`
				: '';
			tip.style.top = `${ Math.round( rect.top + rect.height / 2 ) }px`;
			tip.classList.add( 'is-open' );
		};
		if ( wait && Date.now() - lastClosed > 300 ) {
			timer = setTimeout( open, wait );
		} else {
			open();
		}
	};

	const over = ( event: MouseEvent ) => {
		const el = itemOf( event.target );
		if ( el && el !== target ) {
			show( el, TIP_DELAY );
		}
	};
	const out = ( event: MouseEvent ) => {
		if (
			target &&
			! (
				event.relatedTarget instanceof Node &&
				target.contains( event.relatedTarget )
			)
		) {
			hide();
		}
	};
	const focus = ( event: FocusEvent ) => {
		const el = itemOf( event.target );
		if ( el && keyboardFocus( el ) ) {
			show( el, 0 );
		}
	};
	const key = ( event: KeyboardEvent ) => {
		if ( event.key === 'Escape' ) {
			hide();
		}
	};

	nav.addEventListener( 'mouseover', over );
	nav.addEventListener( 'mouseout', out );
	nav.addEventListener( 'focusin', focus );
	nav.addEventListener( 'focusout', hide );
	
	nav.addEventListener( 'click', hide );
	document.addEventListener( 'keydown', key );
	window.addEventListener( 'scroll', hide, { capture: true, passive: true } );
	return () => {
		hide();
		nav.removeEventListener( 'mouseover', over );
		nav.removeEventListener( 'mouseout', out );
		nav.removeEventListener( 'focusin', focus );
		nav.removeEventListener( 'focusout', hide );
		nav.removeEventListener( 'click', hide );
		document.removeEventListener( 'keydown', key );
		window.removeEventListener( 'scroll', hide, { capture: true } );
	};
}








export function initNavCollapse( layout: HTMLElement ): void {
	const nav = Array.from( layout.children ).find( ( child ) =>
		child.classList.contains( 'zz-navc__nav' )
	) as HTMLElement | undefined;
	const button =
		nav?.querySelector< HTMLButtonElement >( '.zz-navc__toggle' );
	if ( ! nav || ! button ) {
		return;
	}
	const icon = button.querySelector( '.zz-navc__icon' );
	if ( icon && ! icon.firstElementChild ) {
		icon.innerHTML = NAV_TOGGLE_ICON;
	}
	const apply = ( collapsed: boolean ) => {
		layout.classList.toggle( 'is-collapsed', collapsed );
		syncNavToggle( button, collapsed );
	};
	apply( layout.classList.contains( 'is-collapsed' ) || readNavCollapsed() );
	button.addEventListener( 'click', () => {
		const collapsed = ! layout.classList.contains( 'is-collapsed' );
		apply( collapsed );
		saveNavCollapsed( collapsed );
	} );
	navTips( nav );
}

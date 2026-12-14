




import { reducedMotion } from '../ui/easing';
import { edgeScroll } from './edgeScroll';

const TAB_KEY = 'blubiq:tab-from';

 
const boxOf = ( tab: HTMLElement ) => ( {
	left: tab.offsetLeft,
	top: tab.offsetTop,
	width: tab.offsetWidth,
	height: tab.offsetHeight,
} );












export function slidingTabs(
	group: HTMLElement,
	index: number,
	item = '.nav-tab',
	activeSelector = '.nav-tab-active'
): void {
	const active = group.querySelector< HTMLElement >( activeSelector );
	group.classList.add( 'zz-admin-tabs' );
	if ( ! active ) {
		return;
	}
	const mark = document.createElement( 'span' );
	mark.className = 'zz-slider-mark';
	mark.setAttribute( 'aria-hidden', 'true' );
	group.prepend( mark );
	const place = ( box: ReturnType< typeof boxOf > ) =>
		Object.assign( mark.style, {
			left: `${ box.left }px`,
			top: `${ box.top }px`,
			width: `${ box.width }px`,
			height: `${ box.height }px`,
		} );
	const key = `${ location.pathname }${
		new URLSearchParams( location.search ).get( 'page' ) ?? ''
	}#${ index }`;
	let from: ReturnType< typeof boxOf > | null = null;
	try {
		const saved = JSON.parse(
			window.sessionStorage.getItem( TAB_KEY ) ?? 'null'
		);
		window.sessionStorage.removeItem( TAB_KEY );
		from = saved?.key === key ? saved.box : null;
	} catch {}
	if ( from && ! reducedMotion() ) {
		mark.style.transition = 'none';
		place( from );
		mark.getBoundingClientRect();
		mark.style.transition = '';
		
		const origin = from;
		const start = Array.from(
			group.querySelectorAll< HTMLElement >( item )
		).find(
			( tab ) =>
				tab !== active &&
				Math.abs( tab.offsetLeft - origin.left ) < 2 &&
				Math.abs( tab.offsetTop - origin.top ) < 2
		);
		if ( start ) {
			start.classList.add( 'is-arriving' );
			active.classList.add( 'is-leaving' );
			window.setTimeout( () => {
				start.classList.remove( 'is-arriving' );
				active.classList.remove( 'is-leaving' );
			}, 120 );
		}
	}
	
	
	
	let current = active;
	place( boxOf( current ) );
	new ResizeObserver( () => place( boxOf( current ) ) ).observe( group );
	group.addEventListener( 'click', ( event ) => {
		const tab = ( event.target as HTMLElement ).closest< HTMLElement >(
			item
		);
		if ( ! tab || tab === active ) {
			return;
		}
		current = tab;
		place( boxOf( tab ) );
		
		
		
		group
			.querySelectorAll( '.is-leaving, .is-arriving' )
			.forEach( ( el ) =>
				el.classList.remove( 'is-leaving', 'is-arriving' )
			);
		active.classList.add( 'is-leaving' );
		tab.classList.add( 'is-arriving' );
		try {
			window.sessionStorage.setItem(
				TAB_KEY,
				JSON.stringify( { key, box: boxOf( active ) } )
			);
		} catch {}
	} );
}





export function initPageSwitches(): void {
	document
		.querySelectorAll< HTMLElement >(
			'#wpbody-content .zz-admin-switch--pages'
		)
		.forEach( ( nav, i ) => {
			nav.classList.add( 'zz-admin-tabs' );
			const list = nav.querySelector< HTMLElement >(
				'.zz-admin-switch__list'
			);
			if ( list ) {
				edgeScroll( list, '[aria-current="page"]' );
			}
			slidingTabs(
				list ?? nav,
				100 + i,
				'.zz-admin-switch__item',
				'[aria-current="page"]'
			);
		} );
}

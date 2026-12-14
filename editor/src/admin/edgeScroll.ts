







import { __ } from '../i18n';
import { reducedMotion } from '../ui/easing';








export function edges(
	scrollLeft: number,
	clientWidth: number,
	scrollWidth: number
): { left: boolean; right: boolean } {
	return {
		left: scrollLeft > 1,
		right: scrollLeft + clientWidth < scrollWidth - 1,
	};
}









export function centerOn(
	itemLeft: number,
	itemWidth: number,
	clientWidth: number,
	scrollWidth: number
): number {
	const target = itemLeft - ( clientWidth - itemWidth ) / 2;
	return Math.max( 0, Math.min( scrollWidth - clientWidth, target ) );
}

function arrow( side: 'prev' | 'next', list: HTMLElement ): HTMLButtonElement {
	const button = document.createElement( 'button' );
	button.type = 'button';
	button.className = `zz-edge-scroll__btn zz-edge-scroll__btn--${ side }`;
	
	button.tabIndex = -1;
	button.setAttribute( 'aria-hidden', 'true' );
	button.title =
		side === 'prev'
			? __( 'More items on the left', 'blubiq' )
			: __( 'More items on the right', 'blubiq' );
	button.addEventListener( 'click', () =>
		list.scrollBy( {
			left: ( side === 'prev' ? -1 : 1 ) * list.clientWidth * 0.7,
			behavior: reducedMotion() ? 'auto' : 'smooth',
		} )
	);
	return button;
}








export function edgeScroll(
	list: HTMLElement,
	active: string,
	frame = ''
): void {
	const wrap = document.createElement( 'div' );
	wrap.className = `zz-edge-scroll ${ frame }`.trim();
	list.parentNode?.insertBefore( wrap, list );
	wrap.append( arrow( 'prev', list ), list, arrow( 'next', list ) );
	const update = () => {
		const { left, right } = edges(
			list.scrollLeft,
			list.clientWidth,
			list.scrollWidth
		);
		wrap.dataset.fadeLeft = String( left );
		wrap.dataset.fadeRight = String( right );
	};
	const current = list.querySelector< HTMLElement >( active );
	if ( current ) {
		list.scrollLeft = centerOn(
			current.offsetLeft,
			current.offsetWidth,
			list.clientWidth,
			list.scrollWidth
		);
	}
	update();
	list.addEventListener( 'scroll', update, { passive: true } );
	new ResizeObserver( update ).observe( list );
	window.addEventListener( 'resize', update );
	
	list.addEventListener( 'focusin', ( event ) => {
		const item = event.target as HTMLElement;
		const box = item.getBoundingClientRect();
		const view = list.getBoundingClientRect();
		if ( box.left < view.left + 48 || box.right > view.right - 48 ) {
			list.scrollLeft = centerOn(
				item.offsetLeft,
				item.offsetWidth,
				list.clientWidth,
				list.scrollWidth
			);
		}
	} );
}

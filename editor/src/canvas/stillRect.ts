





import type { Rect } from './useNodeRect';






export const MOVING =
	'[data-zz-motion], [data-zz-text], [data-zz-image], [data-zz-loop], .zz-hover, .zz-fx, .zz-tilt, [data-zz-stagger] > *, [data-zz-stagger] > .zz-section__inner > *';

 
function layoutOffset( el: HTMLElement ): { x: number; y: number } {
	let x = 0;
	let y = 0;
	for (
		let node: HTMLElement | null = el;
		node;
		node = node.offsetParent as HTMLElement | null
	) {
		x += node.offsetLeft;
		y += node.offsetTop;
		const parent = node.offsetParent as HTMLElement | null;
		if ( parent ) {
			x += parent.clientLeft;
			y += parent.clientTop;
		}
	}
	return { x, y };
}







export function movingRoot( el: HTMLElement ): HTMLElement | null {
	let root: HTMLElement | null = null;
	for (
		let node: HTMLElement | null = el;
		node && node !== el.ownerDocument.body;
		node = node.parentElement
	) {
		if ( node.matches( MOVING ) ) {
			root = node;
		}
	}
	return root;
}









export function stillRect( el: HTMLElement ): Rect {
	const root = movingRoot( el );
	const anchor = root?.parentElement;
	if ( ! root || ! anchor ) {
		const r = el.getBoundingClientRect();
		return { top: r.top, left: r.left, width: r.width, height: r.height };
	}
	const base = anchor.getBoundingClientRect();
	const from = layoutOffset( anchor );
	const to = layoutOffset( el );
	
	let scrollX = 0;
	let scrollY = 0;
	for (
		let node = el.parentElement;
		node && node !== anchor;
		node = node.parentElement
	) {
		scrollX += node.scrollLeft;
		scrollY += node.scrollTop;
	}
	return {
		top: base.top + ( to.y - from.y ) - scrollY,
		left: base.left + ( to.x - from.x ) - scrollX,
		width: el.offsetWidth,
		height: el.offsetHeight,
	};
}

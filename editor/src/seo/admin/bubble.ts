







import { placeTooltip, type Side } from '../../ui/tooltipPlacement';
import '../../ui/tooltip.css';

 
const TOOLTIP_MS = 160;

let open: { target: HTMLElement; tip: HTMLElement } | null = null;
let timer: ReturnType< typeof setTimeout > | undefined;
let lastClosed = 0;

function hide(): void {
	clearTimeout( timer );
	if ( ! open ) {
		return;
	}
	const { tip } = open;
	open = null;
	lastClosed = Date.now();
	tip.dataset.phase = 'leave';
	setTimeout( () => tip.remove(), TOOLTIP_MS );
}

function show( target: HTMLElement, content: () => Node, side: Side ): void {
	if ( open?.target === target ) {
		return;
	}
	hide();
	const tip = document.createElement( 'span' );
	tip.className = 'zz-tip zz-tip--wrap zz-seo-tip';
	tip.dataset.phase = 'measure';
	tip.setAttribute( 'aria-hidden', 'true' );
	const box = document.createElement( 'span' );
	box.className = 'zz-tip__box';
	const arrow = document.createElement( 'span' );
	arrow.className = 'zz-tip__arrow';
	box.append( content(), arrow );
	tip.append( box );
	document.body.append( tip );
	
	
	
	const place = placeTooltip( {
		target: target.getBoundingClientRect(),
		size: { width: box.offsetWidth, height: box.offsetHeight },
		screen: {
			width: document.documentElement.clientWidth,
			height: document.documentElement.clientHeight,
		},
		side,
		offset: 10,
	} );
	tip.style.left = `${ place.x }px`;
	tip.style.top = `${ place.y }px`;
	tip.style.setProperty( '--zz-tip-along', `${ place.along }px` );
	tip.dataset.side = place.side;
	tip.dataset.phase = 'enter';
	open = { target, tip };
	
	requestAnimationFrame( () => {
		if ( open?.tip === tip ) {
			tip.dataset.phase = 'open';
		}
	} );
}

document.addEventListener( 'keydown', ( event ) => {
	if ( event.key === 'Escape' ) {
		hide();
	}
} );
window.addEventListener( 'scroll', hide, true );
window.addEventListener( 'resize', hide );








export function attachBubble(
	target: HTMLElement,
	content: () => Node,
	side: Side = 'top'
): void {
	target.addEventListener( 'mouseenter', () => {
		clearTimeout( timer );
		
		const wait = Date.now() - lastClosed < 300 || open ? 0 : 350;
		timer = setTimeout( () => show( target, content, side ), wait );
	} );
	target.addEventListener( 'mouseleave', () => {
		clearTimeout( timer );
		if ( target.ownerDocument.activeElement !== target ) {
			hide();
		}
	} );
	target.addEventListener( 'focus', () => {
		if ( target.matches( ':focus-visible' ) ) {
			show( target, content, side );
		}
	} );
	target.addEventListener( 'blur', hide );
	target.addEventListener( 'mousedown', hide );
}







export function bubbleText( title: string, lines: string[] ): Node {
	const fragment = document.createDocumentFragment();
	const head = document.createElement( 'span' );
	head.className = 'zz-tip__title';
	head.textContent = title;
	fragment.append( head );
	lines.filter( Boolean ).forEach( ( text ) => {
		const line = document.createElement( 'span' );
		line.className = 'zz-tip__line';
		line.textContent = text;
		fragment.append( line );
	} );
	return fragment;
}








import '../ui/tooltip.css';
import { placeTooltip, tipLayer } from '../ui/tooltipPlacement';

const SELECTOR = '[data-zz-tip], [data-zz-tip-overflow]';






export function tipText( el: HTMLElement ): string {
	if ( el.dataset.zzTip ) {
		return el.dataset.zzTip;
	}
	return el.scrollWidth > el.clientWidth + 1
		? ( el.textContent ?? '' ).trim()
		: '';
}

let bubble: HTMLElement | null = null;
let timer: ReturnType< typeof setTimeout > | undefined;
let current: HTMLElement | null = null;
 
let flashing = false;

function hide(): void {
	if ( flashing ) {
		return;
	}
	clearTimeout( timer );
	current = null;
	bubble?.remove();
	bubble = null;
}








function show( el: HTMLElement, text: string, tone = '' ): void {
	if ( ! text ) {
		return;
	}
	bubble?.remove();
	bubble = document.createElement( 'span' );
	bubble.className = tone ? `zz-tip zz-tip--${ tone }` : 'zz-tip';
	bubble.setAttribute( 'aria-hidden', 'true' );
	const box = document.createElement( 'span' );
	box.className = 'zz-tip__box';
	box.textContent = text;
	const arrow = document.createElement( 'span' );
	arrow.className = 'zz-tip__arrow';
	box.append( arrow );
	bubble.append( box );
	bubble.dataset.phase = 'measure';
	
	tipLayer( el ).append( bubble );
	const place = placeTooltip( {
		target: el.getBoundingClientRect(),
		
		
		
		size: { width: box.offsetWidth, height: box.offsetHeight },
		screen: {
			width: document.documentElement.clientWidth,
			height: document.documentElement.clientHeight,
		},
		side: 'top',
	} );
	Object.assign( bubble.style, {
		left: `${ place.x }px`,
		top: `${ place.y }px`,
	} );
	bubble.style.setProperty( '--zz-tip-along', `${ place.along }px` );
	bubble.dataset.side = place.side;
	bubble.dataset.phase = 'enter';
	const shown = bubble;
	window.requestAnimationFrame( () => {
		shown.dataset.phase = 'open';
	} );
}









export function flashTip(
	el: HTMLElement,
	text: string,
	duration = 1600,
	tone = 'success'
): void {
	flashing = false;
	hide();
	current = el;
	show( el, text, tone );
	flashing = true;
	timer = setTimeout( () => {
		flashing = false;
		hide();
	}, duration );
}

export function initTips(): void {
	
	if ( document.documentElement.dataset.zzTips ) {
		return;
	}
	document.documentElement.dataset.zzTips = '1';
	document.addEventListener( 'pointerover', ( event ) => {
		const el = ( event.target as HTMLElement ).closest?.< HTMLElement >(
			SELECTOR
		);
		if ( el === current || flashing ) {
			return;
		}
		hide();
		if ( el ) {
			current = el;
			timer = setTimeout( () => show( el, tipText( el ) ), 300 );
		}
	} );
	document.addEventListener( 'focusin', ( event ) => {
		const el = ( event.target as HTMLElement ).closest?.< HTMLElement >(
			SELECTOR
		);
		hide();
		if ( el?.matches( ':focus-visible' ) && ! flashing ) {
			current = el;
			show( el, tipText( el ) );
		}
	} );
	document.addEventListener( 'focusout', hide );
	document.addEventListener( 'pointerdown', hide );
	window.addEventListener(
		'scroll',
		() => {
			flashing = false;
			hide();
		},
		true
	);
}













import { reducedMotion } from '../ui/easing';

const DURATION = 260;
const EASING = 'cubic-bezier(0.16, 1, 0.3, 1)';

const running = new WeakMap< HTMLDetailsElement, Animation >();

 
export function animateDetails(
	details: HTMLDetailsElement,
	open: boolean
): void {
	const summary = details.querySelector< HTMLElement >( ':scope > summary' );
	running.get( details )?.cancel();
	if ( ! summary || typeof details.animate !== 'function' ) {
		details.open = open;
		return;
	}
	const start = details.offsetHeight;
	
	details.open = open;
	const end = details.offsetHeight;
	details.open = true;
	const overflow = details.style.overflow;
	details.style.overflow = 'hidden';
	const animation = details.animate(
		[ { height: `${ start }px` }, { height: `${ end }px` } ],
		{ duration: DURATION, easing: EASING }
	);
	running.set( details, animation );
	Array.from( details.children ).forEach( ( child ) => {
		if ( child !== summary && child instanceof HTMLElement ) {
			child.animate(
				[ { opacity: open ? 0 : 1 }, { opacity: open ? 1 : 0 } ],
				{ duration: DURATION, easing: EASING }
			);
		}
	} );
	const done = () => {
		details.style.overflow = overflow;
		if ( running.get( details ) === animation ) {
			running.delete( details );
		}
	};
	animation.onfinish = () => {
		details.open = open;
		done();
	};
	animation.oncancel = done;
}

 
export function initDetails( root: HTMLElement ): void {
	root.addEventListener( 'click', ( event ) => {
		const target = event.target as Element | null;
		const summary = target?.closest( 'summary' );
		const details = summary?.parentElement;
		if (
			! summary ||
			! ( details instanceof HTMLDetailsElement ) ||
			details.querySelector( ':scope > summary' ) !== summary ||
			details.closest( '[id$="-root"], [data-zz-instant]' ) ||
			target?.closest( 'a, button, input, select, textarea' ) ||
			reducedMotion()
		) {
			return;
		}
		event.preventDefault();
		animateDetails( details, ! details.open );
	} );
}

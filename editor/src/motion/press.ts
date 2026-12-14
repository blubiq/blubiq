












 
export const PRESSABLE =
	'button, [role="button"], .button, input[type="submit"], input[type="button"], a.zz-button';

 
export const NO_PRESS =
	'[draggable="true"], [data-zz-no-press], .zz-widgets__item, .zz-sections__item, .zz-overlay__label';

const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';






export function pressScale( width: number ): number {
	if ( ! ( width > 0 ) ) {
		return 0.97;
	}
	return Math.round( Math.max( 0.97, 1 - 8 / width ) * 1000 ) / 1000;
}






export function pressTarget( target: EventTarget | null ): HTMLElement | null {
	const el =
		target instanceof Element
			? target.closest< HTMLElement >( PRESSABLE )
			: null;
	if (
		! el ||
		el.matches( ':disabled, [aria-disabled="true"]' ) ||
		el.closest( NO_PRESS )
	) {
		return null;
	}
	return el;
}

const reduced = ( win: Window ) =>
	!! win.matchMedia?.( '(prefers-reduced-motion: reduce)' ).matches;







export function press( el: HTMLElement, win: Window = window ): void {
	if ( typeof el.animate !== 'function' ) {
		return;
	}
	const to = pressScale( el.getBoundingClientRect().width );
	const down = el.animate( [ { scale: '1' }, { scale: String( to ) } ], {
		duration: 120,
		easing: EASE,
		fill: 'forwards',
	} );
	const release = () => {
		win.removeEventListener( 'pointerup', release );
		win.removeEventListener( 'pointercancel', release );
		
		const now = win.getComputedStyle( el ).scale;
		const from = now && now !== 'none' ? now : String( to );
		el.animate( [ { scale: from }, { scale: '1' } ], {
			duration: 200,
			easing: EASE,
		} );
		down.cancel();
	};
	win.addEventListener( 'pointerup', release );
	win.addEventListener( 'pointercancel', release );
}






export function installPress( doc: Document = document ): void {
	const win = doc.defaultView ?? window;
	doc.addEventListener(
		'pointerdown',
		( event ) => {
			if ( event.button !== 0 || reduced( win ) ) {
				return;
			}
			const el = pressTarget( event.target );
			if ( el ) {
				press( el, win );
			}
		},
		{ capture: true, passive: true }
	);
}

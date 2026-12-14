

















export interface GlowConfig {
	 
	className: string;
	 
	cards: boolean;
	 
	color: string;
	 
	radius: number;
	 
	intensity: number;
	 
	border: boolean;
}

export interface PressConfig {
	 
	scale: number;
}






export const COMPONENT_CARDS =
	'[class*="zz-c-"][class$="__card"], [class*="zz-c-"][class*="__card "]';

 
export const PRESSABLE =
	'.zz-button, .wp-element-button, .wp-block-button__link, button, [role="button"], input[type="submit"], input[type="button"]';

 
export const NO_PRESS = '[draggable="true"], [data-zz-no-press]';

const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';

const reduced = ( win: Window ) =>
	!! win.matchMedia?.( '(prefers-reduced-motion: reduce)' ).matches;







export function glowSelector(
	config: Pick< GlowConfig, 'className' | 'cards' >
): string {
	const parts: string[] = [];
	const name = config.className.trim();
	if ( /^-?[_a-zA-Z][\w-]*$/.test( name ) ) {
		parts.push( `.${ name }` );
	}
	if ( config.cards ) {
		parts.push( COMPONENT_CARDS );
	}
	return parts.join( ', ' );
}







export function glowTint( color: string, intensity: number ): string {
	const amount = Math.min( 100, Math.max( 0, Math.round( intensity ) ) );
	return `color-mix(in srgb, ${ color } ${ amount }%, transparent)`;
}








export function glowLayer(
	before: string,
	after: string
): 'before' | 'after' | null {
	const free = ( content: string ) =>
		! content || content === 'none' || content === 'normal';
	if ( free( before ) ) {
		return 'before';
	}
	return free( after ) ? 'after' : null;
}









function prepare(
	el: HTMLElement,
	win: Window,
	known: WeakMap< HTMLElement, boolean >
): boolean {
	const seen = known.get( el );
	if ( seen !== undefined ) {
		return seen;
	}
	const layer = glowLayer(
		win.getComputedStyle( el, '::before' ).content,
		win.getComputedStyle( el, '::after' ).content
	);
	if ( layer ) {
		el.classList.add(
			'zz-fx-glow',
			...( layer === 'after' ? [ 'zz-fx-glow--after' ] : [] ),
			...( win.getComputedStyle( el ).position === 'static'
				? [ 'zz-fx-glow--relative' ]
				: [] )
		);
	}
	known.set( el, !! layer );
	return !! layer;
}








export function startGlow( win: Window, config: GlowConfig ): () => void {
	const doc = win.document;
	const selector = glowSelector( config );
	if (
		! selector ||
		reduced( win ) ||
		! win.matchMedia?.( '(hover: hover) and (pointer: fine)' ).matches
	) {
		return () => {};
	}
	const root = doc.documentElement;
	root.style.setProperty(
		'--zz-fx-glow-color',
		glowTint( config.color, config.intensity )
	);
	root.style.setProperty( '--zz-fx-glow-radius', `${ config.radius }px` );
	root.style.setProperty(
		'--zz-fx-glow-border',
		config.border
			? `inset 0 0 0 1px ${ glowTint( config.color, 70 ) }`
			: 'none'
	);
	const known = new WeakMap< HTMLElement, boolean >();
	let frame = 0;
	let last: PointerEvent | null = null;
	const draw = () => {
		frame = 0;
		const event = last;
		const target = event?.target as Element | null | undefined;
		if ( ! event || typeof target?.closest !== 'function' ) {
			return;
		}
		let el: HTMLElement | null = null;
		try {
			el = target.closest< HTMLElement >( selector );
		} catch {
			
			return;
		}
		if ( ! el || ! prepare( el, win, known ) ) {
			return;
		}
		const box = el.getBoundingClientRect();
		el.style.setProperty(
			'--zz-fx-glow-x',
			`${ Math.round( event.clientX - box.left ) }px`
		);
		el.style.setProperty(
			'--zz-fx-glow-y',
			`${ Math.round( event.clientY - box.top ) }px`
		);
	};
	const move = ( event: PointerEvent ) => {
		if ( event.pointerType !== 'mouse' ) {
			return;
		}
		last = event;
		if ( ! frame ) {
			frame = win.requestAnimationFrame( draw );
		}
	};
	doc.addEventListener( 'pointermove', move, { passive: true } );
	return () => {
		win.cancelAnimationFrame( frame );
		doc.removeEventListener( 'pointermove', move );
		[ 'color', 'radius', 'border' ].forEach( ( name ) =>
			root.style.removeProperty( `--zz-fx-glow-${ name }` )
		);
		doc.querySelectorAll( '.zz-fx-glow' ).forEach( ( el ) =>
			el.classList.remove(
				'zz-fx-glow',
				'zz-fx-glow--after',
				'zz-fx-glow--relative'
			)
		);
	};
}









export function pressScale( width: number, scale: number ): number {
	const chosen = Math.min( 1, Math.max( 0.9, scale ) );
	if ( ! ( width > 0 ) ) {
		return chosen;
	}
	
	const most = 1 - ( ( 1 - chosen ) * ( 8 / 0.03 ) ) / width;
	return Math.round( Math.max( chosen, most ) * 1000 ) / 1000;
}






export function pressTarget( target: EventTarget | null ): HTMLElement | null {
	const el =
		target && typeof ( target as Element ).closest === 'function'
			? ( target as Element ).closest< HTMLElement >( PRESSABLE )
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








export function startPress( win: Window, config: PressConfig ): () => void {
	const doc = win.document;
	const down = ( event: PointerEvent ) => {
		if ( event.button !== 0 || reduced( win ) ) {
			return;
		}
		const el = pressTarget( event.target );
		if ( ! el || typeof el.animate !== 'function' ) {
			return;
		}
		const to = String(
			pressScale( el.getBoundingClientRect().width, config.scale )
		);
		const pressed = el.animate( [ { scale: '1' }, { scale: to } ], {
			duration: 120,
			easing: EASE,
			fill: 'forwards',
		} );
		const release = () => {
			win.removeEventListener( 'pointerup', release );
			win.removeEventListener( 'pointercancel', release );
			
			const now = win.getComputedStyle( el ).scale;
			const from = now && now !== 'none' ? now : to;
			el.animate( [ { scale: from }, { scale: '1' } ], {
				duration: 200,
				easing: EASE,
			} );
			pressed.cancel();
		};
		win.addEventListener( 'pointerup', release );
		win.addEventListener( 'pointercancel', release );
	};
	doc.addEventListener( 'pointerdown', down, {
		capture: true,
		passive: true,
	} );
	return () =>
		doc.removeEventListener( 'pointerdown', down, { capture: true } );
}

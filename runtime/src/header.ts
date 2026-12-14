









 
export const THRESHOLD = 8;

export function setScheme( el: HTMLElement, scheme: string ): void {
	for ( const name of Array.from( el.classList ) ) {
		if ( name.startsWith( 'zz-scheme-' ) ) {
			el.classList.remove( name );
		}
	}
	if ( scheme && scheme !== 'base' ) {
		el.classList.add( `zz-scheme-${ scheme }` );
	}
}

export interface HeaderState {
	y: number;
	lastY: number;
	height: number;
	menuOpen: boolean;
}

 
export function headerState( { y, lastY, height, menuOpen }: HeaderState ) {
	return {
		scrolled: y > THRESHOLD,
		
		hidden: ! menuOpen && y > lastY && y > height,
	};
}

export function initHeader( el: HTMLElement, view: Window ): () => void {
	const initial = el.dataset.zzScheme ?? '';
	const scrolledScheme = el.dataset.zzScrolledScheme;
	const hide = el.classList.contains( 'zz-header--hide' );
	let lastY = view.scrollY;
	let frame = 0;

	const update = () => {
		frame = 0;
		const y = view.scrollY;
		const state = headerState( {
			y,
			lastY,
			height: el.offsetHeight,
			menuOpen: !! el.querySelector( '[aria-expanded="true"]' ),
		} );
		el.classList.toggle( 'zz-is-scrolled', state.scrolled );
		if ( scrolledScheme ) {
			setScheme( el, state.scrolled ? scrolledScheme : initial );
		}
		if ( hide && y !== lastY ) {
			el.classList.toggle( 'zz-is-hidden', state.hidden );
		}
		lastY = y;
	};
	const schedule = () => {
		if ( ! frame ) {
			frame = view.requestAnimationFrame( update );
		}
	};
	
	const reveal = () => el.classList.remove( 'zz-is-hidden' );
	view.addEventListener( 'scroll', schedule, { passive: true } );
	el.addEventListener( 'focusin', reveal );
	update();
	return () => {
		view.removeEventListener( 'scroll', schedule );
		el.removeEventListener( 'focusin', reveal );
	};
}

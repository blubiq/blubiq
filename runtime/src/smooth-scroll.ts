
















export type ScrollMode = 'standard' | 'smooth' | 'inertia';

export interface SmoothConfig {
	mode: ScrollMode;
	 
	intensity: number;
	 
	duration: number;
	 
	anchors: boolean;
	 
	noTouch: boolean;
}

export interface SmoothScroll {
	 
	configure: ( config: SmoothConfig ) => void;
	 
	active: () => boolean;
	 
	to: (
		y: number,
		options?: { duration?: number; onDone?: () => void }
	) => void;
	destroy: () => void;
}

 
export type View = Window & typeof globalThis;

 
export const ACTIVE_CLASS = 'zz-scroll-inertia';

 
const LINE = 16;







export function lerpOf( intensity: number ): number {
	const value = Math.min( 10, Math.max( 1, intensity || 1 ) );
	return 0.2 - ( ( value - 1 ) * 0.16 ) / 9;
}










export function damp(
	from: number,
	to: number,
	lerp: number,
	dt: number
): number {
	return from + ( to - from ) * ( 1 - Math.exp( -lerp * 60 * dt ) );
}







export function wheelPixels(
	event: Pick< WheelEvent, 'deltaY' | 'deltaMode' >,
	pageHeight: number
): number {
	if ( event.deltaMode === 1 ) {
		return event.deltaY * LINE;
	}
	if ( event.deltaMode === 2 ) {
		return event.deltaY * pageHeight;
	}
	return event.deltaY;
}







export function ease( t: number ): number {
	return t >= 1 ? 1 : Math.min( 1, 1.001 - Math.pow( 2, -10 * t ) );
}









export function anchorTarget(
	doc: Document,
	hash: string
): Element | null | undefined {
	if ( ! hash ) {
		return undefined;
	}
	if ( hash === '#' ) {
		return null;
	}
	let id = hash.slice( 1 );
	try {
		id = decodeURIComponent( id );
	} catch {
		
	}
	const found =
		doc.getElementById( id ) ??
		Array.from( doc.getElementsByName( id ) ).find(
			( el ) => el.tagName === 'A'
		);
	if ( found ) {
		return found;
	}
	return id.toLowerCase() === 'top' ? null : undefined;
}

 
function scrollsItself( el: Element, deltaY: number, view: View ): boolean {
	if ( el.scrollHeight <= el.clientHeight + 1 ) {
		return false;
	}
	const overflow = view.getComputedStyle( el ).overflowY;
	if ( ! /auto|scroll|overlay/.test( overflow ) ) {
		return false;
	}
	return deltaY > 0
		? el.scrollTop + el.clientHeight < el.scrollHeight - 1
		: el.scrollTop > 0;
}









export function keepsWheel(
	target: EventTarget | null,
	deltaY: number,
	view: View
): boolean {
	const doc = view.document;
	let el = target instanceof view.Element ? target : null;
	while ( el && el !== doc.body && el !== doc.documentElement ) {
		if (
			el.hasAttribute( 'data-zz-scroll-native' ) ||
			scrollsItself( el, deltaY, view )
		) {
			return true;
		}
		el = el.parentElement;
	}
	return false;
}

 
function locked( view: View ): boolean {
	const { documentElement, body } = view.document;
	return [ documentElement, body ].some(
		( el ) => !! el && view.getComputedStyle( el ).overflowY === 'hidden'
	);
}

 
function anchorOffset( el: Element, view: View ): number {
	const root = view.getComputedStyle( view.document.documentElement );
	const own = view.getComputedStyle( el );
	return (
		( parseFloat( root.scrollPaddingTop ) || 0 ) +
		( parseFloat( own.scrollMarginTop ) || 0 )
	);
}

export function createSmoothScroll(
	view: View,
	initial: SmoothConfig
): SmoothScroll {
	const doc = view.document;
	const root = doc.documentElement;
	const reduce = view.matchMedia( '(prefers-reduced-motion: reduce)' );
	const touch = view.matchMedia( '(hover: none) and (pointer: coarse)' );
	let config = initial;
	let running = false;
	let current = view.scrollY;
	let target = current;
	 
	let written = current;
	let frame = 0;
	let last = 0;
	let glide: {
		from: number;
		to: number;
		start: number;
		duration: number;
		onDone?: () => void;
	} | null = null;

	const limit = () => Math.max( 0, root.scrollHeight - view.innerHeight );
	const clamp = ( y: number ) => Math.min( limit(), Math.max( 0, y ) );

	const write = ( y: number ) => {
		written = y;
		try {
			view.scrollTo( {
				top: y,
				left: view.scrollX,
				behavior: 'instant',
			} );
		} catch {
			view.scrollTo( view.scrollX, y );
		}
	};

	const stop = () => {
		if ( frame ) {
			view.cancelAnimationFrame( frame );
		}
		frame = 0;
		last = 0;
		glide = null;
	};

	const tick = ( now: number ) => {
		frame = 0;
		const dt = last ? Math.min( 0.1, ( now - last ) / 1000 ) : 1 / 60;
		last = now;
		let done = false;
		if ( glide ) {
			
			if ( glide.start < 0 ) {
				glide.start = now;
			}
			const t = glide.duration
				? Math.max( 0, ( now - glide.start ) / glide.duration )
				: 1;
			current = glide.from + ( glide.to - glide.from ) * ease( t );
			target = current;
			if ( t >= 1 ) {
				current = target = glide.to;
				done = true;
			}
		} else {
			current = damp( current, target, lerpOf( config.intensity ), dt );
			if ( Math.abs( target - current ) < 0.5 ) {
				current = target;
				done = true;
			}
		}
		write( current );
		if ( done ) {
			const finished = glide?.onDone;
			stop();
			finished?.();
			return;
		}
		frame = view.requestAnimationFrame( tick );
	};

	const start = () => {
		if ( ! frame ) {
			frame = view.requestAnimationFrame( tick );
		}
	};

	 
	const sync = () => {
		current = target = written = view.scrollY;
	};

	const onWheel = ( event: WheelEvent ) => {
		if (
			event.defaultPrevented ||
			event.ctrlKey ||
			Math.abs( event.deltaX ) > Math.abs( event.deltaY ) ||
			keepsWheel( event.target, event.deltaY, view ) ||
			locked( view )
		) {
			return;
		}
		event.preventDefault();
		if ( ! frame ) {
			sync();
		}
		glide = null;
		target = clamp( target + wheelPixels( event, view.innerHeight ) );
		start();
	};

	const onScroll = () => {
		if ( ! frame ) {
			sync();
		} else if ( Math.abs( view.scrollY - written ) > 2 ) {
			
			stop();
			sync();
		}
	};

	const to: SmoothScroll[ 'to' ] = ( y, options = {} ) => {
		const end = clamp( y );
		if ( ! running ) {
			write( end );
			options.onDone?.();
			return;
		}
		if ( ! frame ) {
			sync();
		}
		glide = {
			from: current,
			to: end,
			start: -1,
			duration: Math.max( 0, options.duration ?? config.duration ),
			onDone: options.onDone,
		};
		start();
	};

	const onClick = ( event: MouseEvent ) => {
		if (
			! config.anchors ||
			event.defaultPrevented ||
			event.button !== 0 ||
			event.metaKey ||
			event.ctrlKey ||
			event.shiftKey ||
			event.altKey
		) {
			return;
		}
		const link = (
			event.target instanceof view.Element ? event.target : null
		)?.closest( 'a[href*="#"]' );
		if (
			! ( link instanceof view.HTMLAnchorElement ) ||
			( link.target && link.target !== '_self' ) ||
			link.hasAttribute( 'download' )
		) {
			return;
		}
		const url = new URL( link.href, view.location.href );
		const here = view.location;
		if (
			url.origin !== here.origin ||
			url.pathname !== here.pathname ||
			url.search !== here.search
		) {
			return;
		}
		const el = anchorTarget( doc, url.hash );
		if ( el === undefined ) {
			return;
		}
		event.preventDefault();
		const y = el
			? el.getBoundingClientRect().top +
				view.scrollY -
				anchorOffset( el, view )
			: 0;
		const keyboard = event.detail === 0;
		to( y, {
			
			onDone: () => {
				if ( keyboard && el instanceof view.HTMLElement ) {
					if ( ! el.hasAttribute( 'tabindex' ) && el.tabIndex < 0 ) {
						el.setAttribute( 'tabindex', '-1' );
					}
					el.focus( { preventScroll: true } );
				}
			},
		} );
		if ( url.hash !== here.hash ) {
			view.history.pushState( null, '', url.hash );
		}
	};

	 
	const update = () => {
		const next =
			config.mode === 'inertia' &&
			! reduce.matches &&
			! ( config.noTouch && touch.matches );
		if ( next === running ) {
			return;
		}
		running = next;
		root.classList.toggle( ACTIVE_CLASS, running );
		if ( running ) {
			sync();
			view.addEventListener( 'wheel', onWheel, { passive: false } );
			view.addEventListener( 'scroll', onScroll, { passive: true } );
			doc.addEventListener( 'click', onClick );
		} else {
			stop();
			view.removeEventListener( 'wheel', onWheel );
			view.removeEventListener( 'scroll', onScroll );
			doc.removeEventListener( 'click', onClick );
		}
	};

	reduce.addEventListener?.( 'change', update );
	touch.addEventListener?.( 'change', update );
	update();

	return {
		configure: ( next ) => {
			config = next;
			update();
		},
		active: () => running,
		to,
		destroy: () => {
			config = { ...config, mode: 'standard' };
			update();
			reduce.removeEventListener?.( 'change', update );
			touch.removeEventListener?.( 'change', update );
		},
	};
}

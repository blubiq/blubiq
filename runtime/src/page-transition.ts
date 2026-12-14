









export interface TransitionConfig {
	onEnter: boolean;
	onLeave: boolean;
	animation: string;
	 
	duration: number;
	 
	minimum: number;
}

export interface ProgressBarConfig {
	position: 'top' | 'bottom';
}

export interface PreloadConfig {
	mode: 'click' | 'hover' | 'eager';
}

 
const FILE =
	/\.(?:jpe?g|png|gif|webp|avif|svg|bmp|ico|pdf|zip|rar|7z|gz|mp3|mp4|webm|mov|wav|ogg|docx?|xlsx?|pptx?|csv|txt|xml|json)$/i;

 
const SKIP_PATH =
	/^\/(?:wp-admin|wp-login\.php|wp-json|xmlrpc\.php|feed)\b|\/feed\/?$/;

const reduced = ( win: Window ) =>
	win.matchMedia?.( '(prefers-reduced-motion: reduce)' ).matches ?? false;











export function pageLink(
	link: HTMLAnchorElement,
	event: Pick<
		MouseEvent,
		| 'button'
		| 'metaKey'
		| 'ctrlKey'
		| 'shiftKey'
		| 'altKey'
		| 'defaultPrevented'
	>,
	location: Location | URL
): URL | null {
	if (
		event.defaultPrevented ||
		event.button !== 0 ||
		event.metaKey ||
		event.ctrlKey ||
		event.shiftKey ||
		event.altKey
	) {
		return null;
	}
	const target = link.getAttribute( 'target' );
	if (
		( target && target !== '_self' ) ||
		link.hasAttribute( 'download' ) ||
		link.closest( '[data-zz-no-transition]' ) ||
		/\bajax_add_to_cart\b/.test( link.className )
	) {
		return null;
	}
	const href = link.getAttribute( 'href' );
	if ( ! href || href.startsWith( '#' ) ) {
		return null;
	}
	let url: URL;
	try {
		url = new URL( link.href, location.href );
	} catch {
		return null;
	}
	if (
		! /^https?:$/.test( url.protocol ) ||
		url.origin !== location.origin ||
		FILE.test( url.pathname ) ||
		SKIP_PATH.test( url.pathname )
	) {
		return null;
	}
	
	if (
		url.pathname === location.pathname &&
		url.search === location.search &&
		url.hash
	) {
		return null;
	}
	return url;
}







export const waitFor = ( minimum: number, elapsed: number ): number =>
	Math.max( 0, minimum - elapsed );









export function startTransitions(
	win: Window,
	config: TransitionConfig | null | undefined,
	bar: ProgressBarConfig | null | undefined,
	preload: PreloadConfig | null | undefined
): void {
	const doc = win.document;
	const cover = doc.querySelector< HTMLElement >( '[data-zz-pt]' );
	const line = doc.querySelector< HTMLElement >( '[data-zz-pbar]' );
	const quick = reduced( win );
	const duration = quick ? 150 : ( config?.duration ?? 500 );
	if ( cover ) {
		cover.style.setProperty( '--zz-pt-duration', `${ duration }ms` );
		cover.classList.toggle( 'is-reduced', quick );
	}

	 
	const reveal = () => {
		if ( ! cover || ! cover.classList.contains( 'is-on' ) ) {
			return;
		}
		cover.classList.remove( 'is-enter' );
		cover.classList.add( 'is-out' );
		cover.classList.remove( 'is-on' );
		
		win.setTimeout( () => {
			cover.classList.add( 'is-reset' );
			cover.classList.remove( 'is-out' );
			void cover.offsetWidth;
			cover.classList.remove( 'is-reset' );
		}, duration + 50 );
	};
	const finishBar = () => {
		if ( ! line || ! line.classList.contains( 'is-loading' ) ) {
			return;
		}
		line.classList.remove( 'is-loading', 'is-enter' );
		line.classList.add( 'is-done' );
		win.setTimeout( () => line.classList.remove( 'is-done' ), 700 );
	};
	const ready = () => {
		const wait = waitFor(
			config?.minimum ?? 0,
			win.performance?.now() ?? 0
		);
		win.setTimeout( () => {
			reveal();
			finishBar();
		}, wait );
	};
	
	const whenShown = ( run: () => void ) => {
		if ( ( doc as Document & { prerendering?: boolean } ).prerendering ) {
			doc.addEventListener( 'prerenderingchange', run, { once: true } );
		} else {
			run();
		}
	};
	if ( doc.readyState === 'complete' ) {
		whenShown( ready );
	} else {
		win.addEventListener( 'load', () => whenShown( ready ), {
			once: true,
		} );
	}

	
	win.addEventListener( 'pageshow', ( event ) => {
		if ( ( event as PageTransitionEvent ).persisted ) {
			cover?.classList.remove( 'is-on', 'is-enter', 'is-out' );
			line?.classList.remove( 'is-loading', 'is-enter', 'is-done' );
		}
	} );

	if ( config?.onLeave || line ) {
		doc.addEventListener( 'click', ( event ) => {
			const link = ( event.target as Element | null )?.closest?.(
				'a[href]'
			);
			if ( ! link ) {
				return;
			}
			const url = pageLink(
				link as HTMLAnchorElement,
				event,
				win.location
			);
			if ( ! url ) {
				return;
			}
			if ( line ) {
				line.classList.remove( 'is-done', 'is-enter' );
				
				void line.offsetWidth;
				line.classList.add( 'is-loading' );
			}
			if ( ! cover || ! config?.onLeave ) {
				return;
			}
			event.preventDefault();
			
			cover.style.setProperty( '--zz-pt-x', `${ event.clientX }px` );
			cover.style.setProperty( '--zz-pt-y', `${ event.clientY }px` );
			cover.classList.remove( 'is-out' );
			void cover.offsetWidth;
			cover.classList.add( 'is-on' );
			win.setTimeout( () => win.location.assign( url.href ), duration );
		} );
	}

	if ( preload ) {
		startPreload( win, preload );
	}
}









function startPreload( win: Window, config: PreloadConfig ): void {
	const doc = win.document;
	const supports = (
		( win as unknown as { HTMLScriptElement?: unknown } )
			.HTMLScriptElement as
			{ supports?: ( type: string ) => boolean } | undefined
	 )?.supports?.( 'speculationrules' );
	if ( supports ) {
		return;
	}
	const done = new Set< string >();
	const fetchPage = ( link: Element | null ) => {
		if ( ! link || link.tagName !== 'A' ) {
			return;
		}
		const url = pageLink(
			link as HTMLAnchorElement,
			{
				button: 0,
				metaKey: false,
				ctrlKey: false,
				shiftKey: false,
				altKey: false,
				defaultPrevented: false,
			},
			win.location
		);
		
		if (
			! url ||
			url.href === win.location.href ||
			done.has( url.href ) ||
			done.size >= 20
		) {
			return;
		}
		done.add( url.href );
		const hint = doc.createElement( 'link' );
		hint.rel = 'prefetch';
		hint.href = url.href;
		doc.head.appendChild( hint );
	};
	const linkOf = ( event: Event ) =>
		( event.target as Element | null )?.closest?.( 'a[href]' ) ?? null;
	if ( config.mode === 'click' ) {
		doc.addEventListener(
			'pointerdown',
			( event ) => fetchPage( linkOf( event ) ),
			{
				passive: true,
			}
		);
		return;
	}
	if ( config.mode === 'hover' ) {
		let timer: ReturnType< typeof setTimeout > | undefined;
		doc.addEventListener(
			'pointerover',
			( event ) => {
				clearTimeout( timer );
				const link = linkOf( event );
				timer = setTimeout( () => fetchPage( link ), 80 );
			},
			{ passive: true }
		);
		doc.addEventListener(
			'touchstart',
			( event ) => fetchPage( linkOf( event ) ),
			{
				passive: true,
			}
		);
		return;
	}
	if ( ! ( 'IntersectionObserver' in win ) ) {
		return;
	}
	const seen = new IntersectionObserver( ( entries ) => {
		for ( const entry of entries ) {
			if ( entry.isIntersecting ) {
				seen.unobserve( entry.target );
				fetchPage( entry.target );
			}
		}
	} );
	doc.querySelectorAll( 'a[href]' ).forEach( ( link ) =>
		seen.observe( link )
	);
}











export function playArrival(
	win: Window,
	config: TransitionConfig | null | undefined,
	bar: ProgressBarConfig | null | undefined
): () => void {
	const doc = win.document;
	const cover = config?.onEnter
		? doc.querySelector< HTMLElement >( '[data-zz-pt]' )
		: null;
	const line = bar
		? doc.querySelector< HTMLElement >( '[data-zz-pbar]' )
		: null;
	const duration = reduced( win ) ? 150 : ( config?.duration ?? 500 );
	const timers: number[] = [];
	const clear = () => {
		cover?.classList.remove( 'is-on', 'is-enter', 'is-out', 'is-reset' );
		line?.classList.remove( 'is-loading', 'is-enter', 'is-done' );
	};
	clear();
	if ( cover ) {
		cover.style.setProperty( '--zz-pt-duration', `${ duration }ms` );
		cover.style.removeProperty( '--zz-pt-x' );
		cover.style.removeProperty( '--zz-pt-y' );
		void cover.offsetWidth;
		cover.classList.add( 'is-on', 'is-enter' );
	}
	if ( line ) {
		void line.offsetWidth;
		line.classList.add( 'is-loading', 'is-enter' );
	}
	
	const wait = Math.max( config?.minimum ?? 0, 700 );
	timers.push(
		win.setTimeout( () => {
			if ( cover ) {
				cover.classList.remove( 'is-on', 'is-enter' );
				cover.classList.add( 'is-out' );
				timers.push(
					win.setTimeout( () => {
						cover.classList.add( 'is-reset' );
						cover.classList.remove( 'is-out' );
						void cover.offsetWidth;
						cover.classList.remove( 'is-reset' );
					}, duration + 50 )
				);
			}
			if ( line ) {
				line.classList.remove( 'is-loading', 'is-enter' );
				line.classList.add( 'is-done' );
				timers.push(
					win.setTimeout(
						() => line.classList.remove( 'is-done' ),
						700
					)
				);
			}
		}, wait )
	);
	return () => {
		timers.forEach( ( timer ) => win.clearTimeout( timer ) );
		clear();
	};
}

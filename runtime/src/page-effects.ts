








import { type LightboxConfig, startLightbox } from './lightbox';
import {
	type GlowConfig,
	type PressConfig,
	startGlow,
	startPress,
} from './page-glow';
import {
	type PreloadConfig,
	type ProgressBarConfig,
	startTransitions,
	type TransitionConfig,
} from './page-transition';

export interface CursorConfig {
	style: 'dot' | 'ring' | 'dot-ring';
	size: number;
	ring: number;
	color: string;
	hover: 'grow' | 'fill' | 'none';
	blend: boolean;
	hideNative: boolean;
	 
	delay: number;
}

export interface ReadingBarConfig {
	position: 'top' | 'bottom';
	height: number;
	color: string;
	track: string;
	 
	glow?: boolean;
}

export interface TocConfig {
	levels: 'h2' | 'h2-h3' | 'h2-h4';
	position: 'top' | 'side';
	title: string;
	open: boolean;
	show: string;
	hide: string;
}

export interface EffectsConfig {
	cursor?: CursorConfig | null;
	readingBar?: ReadingBarConfig | null;
	toc?: TocConfig | null;
	 
	lightbox?: LightboxConfig | null;
	



	lightboxItems?: LightboxConfig | null;
	 
	transition?: TransitionConfig | null;
	progressBar?: ProgressBarConfig | null;
	preload?: PreloadConfig | null;
	 
	glow?: GlowConfig | null;
	press?: PressConfig | null;
}

 
const INTERACTIVE =
	'a[href], button, [role="button"], input, select, textarea, label, summary, [tabindex]:not([tabindex="-1"])';

const reduced = ( win: Window ) =>
	win.matchMedia?.( '(prefers-reduced-motion: reduce)' ).matches ?? false;








export function readProgress(
	scrolled: number,
	height: number,
	view: number
): number {
	const room = height - view;
	if ( room <= 0 ) {
		return 1;
	}
	return Math.min( 1, Math.max( 0, scrolled / room ) );
}






export const ringEase = ( delay: number ): number =>
	Math.max( 0.08, 1 - Math.min( 60, Math.max( 0, delay ) ) / 65 );









export function startCursor( win: Window, config: CursorConfig ): () => void {
	const doc = win.document;
	if ( ! win.matchMedia?.( '(hover: hover) and (pointer: fine)' ).matches ) {
		return () => {};
	}
	const root = doc.createElement( 'div' );
	root.className = `zz-cursor zz-cursor--${ config.style } zz-cursor--hover-${ config.hover }${
		config.blend ? ' zz-cursor--blend' : ''
	}`;
	root.setAttribute( 'aria-hidden', 'true' );
	root.style.setProperty( '--zz-cursor-color', config.color );
	root.style.setProperty( '--zz-cursor-size', `${ config.size }px` );
	root.style.setProperty( '--zz-cursor-ring', `${ config.ring }px` );
	const dot = doc.createElement( 'span' );
	dot.className = 'zz-cursor__dot';
	const ring = doc.createElement( 'span' );
	ring.className = 'zz-cursor__ring';
	root.append( dot, ring );
	doc.body.append( root );
	if ( config.hideNative ) {
		doc.documentElement.classList.add( 'zz-cursor-none' );
	}

	const ease = reduced( win ) ? 1 : ringEase( config.delay );
	const target = { x: -100, y: -100 };
	const ringAt = { x: -100, y: -100 };
	let frame = 0;
	const draw = () => {
		frame = 0;
		ringAt.x += ( target.x - ringAt.x ) * ease;
		ringAt.y += ( target.y - ringAt.y ) * ease;
		
		
		
		dot.style.translate = `${ target.x }px ${ target.y }px`;
		ring.style.translate = `${ ringAt.x }px ${ ringAt.y }px`;
		
		if (
			Math.abs( target.x - ringAt.x ) > 0.3 ||
			Math.abs( target.y - ringAt.y ) > 0.3
		) {
			frame = win.requestAnimationFrame( draw );
		}
	};
	const queue = () => {
		if ( ! frame ) {
			frame = win.requestAnimationFrame( draw );
		}
	};
	const onMove = ( event: PointerEvent ) => {
		if ( event.pointerType && event.pointerType !== 'mouse' ) {
			return;
		}
		if ( ! root.classList.contains( 'is-visible' ) ) {
			
			ringAt.x = event.clientX;
			ringAt.y = event.clientY;
			root.classList.add( 'is-visible' );
		}
		target.x = event.clientX;
		target.y = event.clientY;
		queue();
	};
	const onOver = ( event: Event ) => {
		
		const el = event.target as Element | null;
		const over =
			!! el &&
			typeof el.closest === 'function' &&
			!! el.closest( INTERACTIVE );
		root.classList.toggle( 'is-hover', over );
	};
	const onLeave = () => root.classList.remove( 'is-visible' );
	const onDown = () => root.classList.add( 'is-down' );
	const onUp = () => root.classList.remove( 'is-down' );
	win.addEventListener( 'pointermove', onMove, { passive: true } );
	doc.addEventListener( 'pointerover', onOver, { passive: true } );
	doc.documentElement.addEventListener( 'pointerleave', onLeave );
	win.addEventListener( 'pointerdown', onDown, { passive: true } );
	win.addEventListener( 'pointerup', onUp, { passive: true } );
	return () => {
		win.cancelAnimationFrame( frame );
		win.removeEventListener( 'pointermove', onMove );
		doc.removeEventListener( 'pointerover', onOver );
		doc.documentElement.removeEventListener( 'pointerleave', onLeave );
		win.removeEventListener( 'pointerdown', onDown );
		win.removeEventListener( 'pointerup', onUp );
		doc.documentElement.classList.remove( 'zz-cursor-none' );
		root.remove();
	};
}








export function startReadingBar(
	win: Window,
	config: ReadingBarConfig
): () => void {
	const doc = win.document;
	const bar = doc.createElement( 'div' );
	bar.className = `zz-reading-bar zz-reading-bar--${ config.position }${
		config.glow ? ' zz-reading-bar--glow' : ''
	}`;
	
	bar.setAttribute( 'aria-hidden', 'true' );
	bar.style.setProperty( '--zz-reading-color', config.color );
	bar.style.setProperty( '--zz-reading-track', config.track );
	bar.style.setProperty( '--zz-reading-height', `${ config.height }px` );
	const fill = doc.createElement( 'span' );
	fill.className = 'zz-reading-bar__fill';
	bar.append( fill );
	doc.body.append( bar );
	let frame = 0;
	const update = () => {
		frame = 0;
		const page = doc.documentElement;
		fill.style.transform = `scaleX(${ readProgress(
			win.scrollY,
			page.scrollHeight,
			win.innerHeight
		) })`;
	};
	const queue = () => {
		if ( ! frame ) {
			frame = win.requestAnimationFrame( update );
		}
	};
	win.addEventListener( 'scroll', queue, { passive: true } );
	win.addEventListener( 'resize', queue, { passive: true } );
	update();
	return () => {
		win.cancelAnimationFrame( frame );
		win.removeEventListener( 'scroll', queue );
		win.removeEventListener( 'resize', queue );
		bar.remove();
	};
}








export function anchorFor( text: string, taken: Set< string > ): string {
	const base =
		text
			.normalize( 'NFD' )
			.replace( /[̀-ͯ]/g, '' )
			.toLowerCase()
			.replace( /[^a-z0-9]+/g, '-' )
			.replace( /^-+|-+$/g, '' )
			.slice( 0, 60 ) || 'sezione';
	let id = base;
	for ( let n = 2; taken.has( id ); n++ ) {
		id = `${ base }-${ n }`;
	}
	taken.add( id );
	return id;
}

 
export function tocSelector( levels: TocConfig[ 'levels' ] ): string {
	return { h2: 'h2', 'h2-h3': 'h2, h3', 'h2-h4': 'h2, h3, h4' }[ levels ];
}

export interface TocItem {
	id: string;
	text: string;
	level: number;
	children: TocItem[];
}






export function nestToc(
	flat: { id: string; text: string; level: number }[]
): TocItem[] {
	const root: TocItem[] = [];
	const stack: TocItem[] = [];
	for ( const entry of flat ) {
		const item: TocItem = { ...entry, children: [] };
		while (
			stack.length &&
			stack[ stack.length - 1 ].level >= item.level
		) {
			stack.pop();
		}
		( stack.length ? stack[ stack.length - 1 ].children : root ).push(
			item
		);
		stack.push( item );
	}
	return root;
}

 
function contentRoot( doc: Document ): Element | null {
	return (
		doc.querySelector( 'main .zz-page' ) ??
		doc.querySelector( 'main' ) ??
		doc.querySelector( 'article' ) ??
		doc.querySelector( '.zz-page' )
	);
}








export function tocHeadings(
	doc: Document,
	levels: TocConfig[ 'levels' ]
): HTMLElement[] {
	const root = contentRoot( doc );
	if ( ! root ) {
		return [];
	}
	return Array.from(
		root.querySelectorAll< HTMLElement >( tocSelector( levels ) )
	).filter(
		( heading ) =>
			heading.textContent?.trim() &&
			! heading.closest( 'header, footer, nav, .zz-toc, [hidden]' )
	);
}















export function startToc(
	win: Window,
	config: TocConfig,
	editor = false
): ( () => void ) | null {
	const doc = win.document;
	const headings = tocHeadings( doc, config.levels );
	if ( headings.length < 2 ) {
		return null;
	}
	const taken = new Set(
		Array.from( doc.querySelectorAll( '[id]' ), ( el ) => el.id )
	);
	const byId = new Map< string, HTMLElement >();
	const flat = headings.map( ( heading ) => {
		let id = heading.id;
		if ( ! id ) {
			id = anchorFor( heading.textContent ?? '', taken );
			if ( ! editor ) {
				heading.id = id;
			}
		}
		if ( ! editor ) {
			heading.classList.add( 'zz-toc-target' );
		}
		byId.set( id, heading );
		return {
			id,
			text: ( heading.textContent ?? '' ).trim(),
			level: Number( heading.tagName.slice( 1 ) ),
		};
	} );

	const nav = doc.createElement( 'nav' );
	nav.className = `zz-toc zz-toc--${ config.position }`;
	nav.setAttribute( 'aria-label', config.title );
	const head = doc.createElement( 'button' );
	head.type = 'button';
	head.className = 'zz-toc__toggle';
	const title = doc.createElement( 'span' );
	title.className = 'zz-toc__title';
	title.textContent = config.title;
	const chevron = doc.createElement( 'span' );
	chevron.className = 'zz-toc__chevron';
	chevron.setAttribute( 'aria-hidden', 'true' );
	head.append( title, chevron );
	const body = doc.createElement( 'div' );
	body.className = 'zz-toc__body';
	body.id = anchorFor( 'zz-toc-list', taken );
	head.setAttribute( 'aria-controls', body.id );
	const inner = doc.createElement( 'div' );
	inner.className = 'zz-toc__inner';
	const list = ( items: TocItem[] ): HTMLOListElement => {
		const ol = doc.createElement( 'ol' );
		ol.className = 'zz-toc__list';
		for ( const item of items ) {
			const li = doc.createElement( 'li' );
			const a = doc.createElement( 'a' );
			a.href = `#${ item.id }`;
			a.textContent = item.text;
			a.className = 'zz-toc__link';
			li.append( a );
			if ( item.children.length ) {
				li.append( list( item.children ) );
			}
			ol.append( li );
		}
		return ol;
	};
	inner.append( list( nestToc( flat ) ) );
	body.append( inner );
	nav.append( head, body );

	
	const narrow = win.matchMedia?.( '(max-width: 1199px)' ).matches ?? false;
	const setOpen = ( open: boolean ) => {
		nav.classList.toggle( 'is-open', open );
		head.setAttribute( 'aria-expanded', String( open ) );
		head.setAttribute( 'aria-label', open ? config.hide : config.show );
		body.inert = ! open;
	};
	setOpen( config.position === 'side' && narrow ? false : config.open );
	head.addEventListener( 'click', () =>
		setOpen( ! nav.classList.contains( 'is-open' ) )
	);

	
	nav.addEventListener( 'click', ( event ) => {
		const link =
			event.target instanceof Element
				? event.target.closest< HTMLAnchorElement >( '.zz-toc__link' )
				: null;
		const scroll = (
			win as Window & {
				blubiqScroll?: {
					active: () => boolean;
					to: ( target: Element ) => void;
				};
			}
		 ).blubiqScroll;
		const target = link
			? ( byId.get( link.hash.slice( 1 ) ) ?? null )
			: null;
		if ( target && editor ) {
			
			event.preventDefault();
			target.scrollIntoView( {
				behavior: reduced( win ) ? 'auto' : 'smooth',
				block: 'start',
			} );
		} else if ( target && scroll?.active() && ! reduced( win ) ) {
			event.preventDefault();
			scroll.to( target );
			win.history.replaceState( null, '', link!.hash );
		}
		if ( link && config.position === 'side' && narrow ) {
			setOpen( false );
		}
	} );

	if ( config.position === 'top' ) {
		
		
		const first = headings[ 0 ];
		(
			first.closest( '.zz-section' ) ??
			( editor ? first.closest( '[data-zz-type="page"] > *' ) : null ) ??
			first
		).before( nav );
	} else {
		doc.body.append( nav );
	}

	
	const links = new Map(
		Array.from(
			nav.querySelectorAll< HTMLAnchorElement >( '.zz-toc__link' ),
			( a ) => [ a.hash.slice( 1 ), a ]
		)
	);
	let observer: IntersectionObserver | null = null;
	const Observer = (
		win as Window & { IntersectionObserver?: typeof IntersectionObserver }
	 ).IntersectionObserver;
	if ( typeof Observer === 'function' ) {
		observer = new Observer(
			( entries: IntersectionObserverEntry[] ) => {
				const visible = entries
					.filter( ( entry ) => entry.isIntersecting )
					.sort(
						( a, b ) =>
							a.boundingClientRect.top - b.boundingClientRect.top
					)[ 0 ];
				if ( ! visible ) {
					return;
				}
				const seen =
					flat[ headings.indexOf( visible.target as HTMLElement ) ]
						?.id;
				links.forEach( ( a, id ) =>
					id === seen
						? a.setAttribute( 'aria-current', 'true' )
						: a.removeAttribute( 'aria-current' )
				);
			},
			{ rootMargin: '0px 0px -70% 0px' }
		);
		headings.forEach( ( heading ) => observer!.observe( heading ) );
	}
	return () => {
		observer?.disconnect();
		nav.remove();
	};
}







export function startEffects( win: Window, config: EffectsConfig ): void {
	if ( config.readingBar ) {
		startReadingBar( win, config.readingBar );
	}
	if ( config.toc ) {
		startToc( win, config.toc );
	}
	if ( config.cursor ) {
		startCursor( win, config.cursor );
	}
	if ( config.lightbox ) {
		startLightbox( win, config.lightbox );
	}
	if ( config.glow ) {
		startGlow( win, config.glow );
	}
	if ( config.press ) {
		startPress( win, config.press );
	}
	if ( config.transition || config.progressBar || config.preload ) {
		startTransitions(
			win,
			config.transition,
			config.progressBar,
			config.preload
		);
	}
}

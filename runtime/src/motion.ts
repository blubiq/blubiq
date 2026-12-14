
























import {
	previewText,
	scramble,
	splitText,
	TEXT_EFFECTS,
	textEffect,
	textTotal,
} from './motionText';
import { imageEffect, runImage } from './motionImage';

 
export type Direction = 'up' | 'down' | 'up-down' | 'down-up';

 
export interface ScrollConfig {
	y?: number;
	x?: number;
	rotate?: number;
	opacity?: { direction?: Direction; level?: number };
	scale?: { direction?: Direction; speed?: number };
	blur?: { direction?: Direction; level?: number };
	start?: number;
	end?: number;
	origin?: 'top' | 'center' | 'bottom';
}

 
export interface MouseConfig {
	track?: number;
	tilt?: number;
	tiltInvert?: boolean;
}

 
export interface FxValues {
	x: number;
	y: number;
	rotate: number;
	scale: number;
	opacity?: number;
	blur?: number;
}

const clamp = ( value: number, min: number, max: number ) =>
	Math.min( max, Math.max( min, value ) );

 
const round = ( value: number ) => Math.round( value * 100 ) / 100 || 0;





export function passage(
	top: number,
	height: number,
	viewport: number
): number {
	const total = viewport + height;
	return total > 0 ? clamp( ( viewport - top ) / total, 0, 1 ) * 100 : 0;
}

 
export function parallaxOffset(
	amount: number,
	top: number,
	height: number,
	viewport: number
): number {
	const progress = passage( top, height, viewport ) / 100;
	return Math.round( amount * ( 1 - 2 * progress ) * 10 ) / 10;
}





export function intervalProgress( at: number, start = 0, end = 100 ): number {
	const from = Math.min( start, end );
	const to = Math.max( start, end );
	if ( to === from ) {
		return at >= from ? 1 : 0;
	}
	return clamp( ( at - from ) / ( to - from ), 0, 1 );
}





export function directed(
	direction: Direction | undefined,
	t: number
): number {
	switch ( direction ) {
		case 'down':
			return 1 - t;
		case 'up-down':
			return t < 0.5 ? t * 2 : ( 1 - t ) * 2;
		case 'down-up':
			return t < 0.5 ? 1 - t * 2 : ( t - 0.5 ) * 2;
		default:
			return t;
	}
}










export function scrollValues( config: ScrollConfig, at: number ): FxValues {
	const start = Math.min( config.start ?? 0, config.end ?? 100 );
	const end = Math.max( config.start ?? 0, config.end ?? 100 );
	const from = clamp( at, start, end ) - 50;
	const t = intervalProgress( at, start, end );
	const values: FxValues = {
		x: round( from * ( config.x ?? 0 ) ),
		y: round( -from * ( config.y ?? 0 ) ),
		rotate: round( from * ( config.rotate ?? 0 ) ),
		scale: 1,
	};
	if ( config.scale ) {
		const speed = config.scale.speed ?? 4;
		values.scale = round(
			1 + ( speed / 10 ) * directed( config.scale.direction, t )
		);
	}
	if ( config.opacity ) {
		const level = ( config.opacity.level ?? 10 ) / 10;
		values.opacity = round(
			1 - level + level * directed( config.opacity.direction, t )
		);
	}
	if ( config.blur ) {
		values.blur = round(
			( config.blur.level ?? 7 ) * directed( config.blur.direction, t )
		);
	}
	return values;
}





export function trackOffset(
	track: number,
	mx: number,
	my: number
): { x: number; y: number } {
	return {
		x: round( ( clamp( mx, 0, 1 ) - 0.5 ) * 100 * track ),
		y: round( ( clamp( my, 0, 1 ) - 0.5 ) * 100 * track ),
	};
}






export function tiltAngles(
	amount: number,
	invert: boolean,
	px: number,
	py: number
): { x: number; y: number } {
	const max = amount * 5 * ( invert ? -1 : 1 );
	return {
		x: round( ( clamp( py, 0, 1 ) - 0.5 ) * 2 * max ),
		y: round( -( clamp( px, 0, 1 ) - 0.5 ) * 2 * max ),
	};
}






export function layoutTop( el: HTMLElement, scrollY: number ): number {
	const parent = el.offsetParent as HTMLElement | null;
	const doc = el.ownerDocument;
	if ( ! parent ) {
		
		return el.offsetTop;
	}
	if ( parent === doc.body || parent === doc.documentElement ) {
		return el.offsetTop - scrollY;
	}
	return parent.getBoundingClientRect().top + parent.clientTop + el.offsetTop;
}

 
function readJson< T >( value: string | undefined ): T | null {
	if ( ! value ) {
		return null;
	}
	try {
		const parsed: unknown = JSON.parse( value );
		return parsed && typeof parsed === 'object' ? ( parsed as T ) : null;
	} catch {
		return null;
	}
}

 
function fontSize( el: Element | null | undefined ): number {
	const view = el?.ownerDocument.defaultView;
	return el && view
		? parseFloat( view.getComputedStyle( el ).fontSize ) || 16
		: 16;
}








export function lengthPx(
	value: string | number | null | undefined,
	el?: HTMLElement | null
): number {
	if ( typeof value === 'number' ) {
		return Number.isFinite( value ) ? value : 0;
	}
	const match = /^(-?\d*\.?\d+)\s*(px|%|vh|svh|dvh|vw|rem|em)?$/.exec(
		( value ?? '' ).trim()
	);
	if ( ! match ) {
		return 0;
	}
	const amount = Number( match[ 1 ] );
	const view = el?.ownerDocument.defaultView;
	switch ( match[ 2 ] ) {
		case '%':
			return ( amount / 100 ) * ( el?.offsetHeight ?? 0 );
		case 'vh':
		case 'svh':
		case 'dvh':
			return ( amount / 100 ) * ( view?.innerHeight ?? 0 );
		case 'vw':
			return ( amount / 100 ) * ( view?.innerWidth ?? 0 );
		case 'rem':
			return amount * fontSize( el?.ownerDocument.documentElement );
		case 'em':
			return amount * fontSize( el );
		default:
			return amount;
	}
}

 
export function cssMs( value: string ): number | undefined {
	const match = /^\s*(-?\d*\.?\d+)(ms|s)\s*$/.exec( value );
	if ( ! match ) {
		return undefined;
	}
	return Number( match[ 1 ] ) * ( match[ 2 ] === 's' ? 1000 : 1 );
}

 
function effectTimes( el: HTMLElement ): {
	duration?: number;
	delay: number;
} {
	const view = el.ownerDocument.defaultView;
	const css = view?.getComputedStyle( el );
	return {
		duration: cssMs(
			css?.getPropertyValue( '--zz-effect-duration' ) ?? ''
		),
		delay: cssMs( css?.getPropertyValue( '--zz-motion-delay' ) ?? '' ) ?? 0,
	};
}

 
export function everyMs( el: Element ): number {
	const seconds = Number( el.getAttribute( 'data-zz-motion-every' ) );
	return Number.isFinite( seconds ) && seconds > 0
		? Math.max( 1000, seconds * 1000 )
		: 0;
}

const reduced = ( doc: Document ) =>
	!! doc.defaultView?.matchMedia?.( '(prefers-reduced-motion: reduce)' )
		.matches;

 
function runEffects( el: HTMLElement, repeated = false ): void {
	if ( reduced( el.ownerDocument ) ) {
		return;
	}
	const { duration, delay } = effectTimes( el );
	if (
		textEffect( el ) === 'scramble' &&
		el.classList.contains( 'zz-split' )
	) {
		scramble(
			el,
			textTotal( 'scramble', 0, duration ),
			repeated ? 0 : delay
		);
	}
	if ( imageEffect( el ) ) {
		runImage( el, duration, repeated ? 0 : delay );
	}
}

 
function prepare( el: HTMLElement ): void {
	const mode = TEXT_EFFECTS[ textEffect( el ) ];
	if ( mode && ! el.classList.contains( 'zz-split' ) ) {
		splitText( el, mode );
	}
}

function enter( el: HTMLElement ): void {
	el.classList.add( 'zz-in' );
	runEffects( el );
}





function again( el: HTMLElement ): void {
	el.classList.remove( 'zz-in' );
	el.classList.add( 'zz-again' );
	
	void el.offsetWidth;
	el.classList.add( 'zz-in' );
	runEffects( el, true );
}






function reveal(
	doc: Document,
	elements: HTMLElement[],
	entered: HTMLElement[] = []
): void {
	const view = doc.defaultView;
	if ( ! view || ! ( 'IntersectionObserver' in view ) ) {
		elements.filter( ( el ) => ! entered.includes( el ) ).forEach( enter );
		return;
	}
	
	const visible = new Set< HTMLElement >( entered );
	const observer = new view.IntersectionObserver(
		( entries ) => {
			for ( const entry of entries ) {
				const el = entry.target as HTMLElement;
				const repeat = el.hasAttribute( 'data-zz-motion-repeat' );
				if ( entry.isIntersecting ) {
					if ( ! visible.has( el ) ) {
						visible.add( el );
						if ( repeat || ! el.classList.contains( 'zz-in' ) ) {
							enter( el );
						}
					}
					if ( ! repeat && ! everyMs( el ) ) {
						observer.unobserve( el );
					}
				} else {
					visible.delete( el );
					if ( repeat ) {
						el.classList.remove( 'zz-in', 'zz-again' );
					}
				}
			}
		},
		
		{ rootMargin: '0px 0px -8% 0px' }
	);
	elements.forEach( ( el ) => {
		observer.observe( el );
		const ms = everyMs( el );
		if ( ms ) {
			view.setInterval( () => {
				if ( visible.has( el ) && ! reduced( doc ) ) {
					again( el );
				}
			}, ms );
		}
	} );
}

 
interface FxItem {
	el: HTMLElement;
	scroll: ScrollConfig | null;
	 
	parallax: string;
	track: number;
	 
	last: string;
}

 
export function fxValues(
	item: { scroll: ScrollConfig | null; parallax: number; track: number },
	top: number,
	height: number,
	viewport: number,
	pointer: { x: number; y: number } | null
): FxValues {
	const values: FxValues = item.scroll
		? scrollValues( item.scroll, passage( top, height, viewport ) )
		: { x: 0, y: 0, rotate: 0, scale: 1 };
	if ( item.parallax ) {
		values.y = round(
			values.y + parallaxOffset( item.parallax, top, height, viewport )
		);
	}
	if ( item.track && pointer ) {
		const offset = trackOffset( item.track, pointer.x, pointer.y );
		values.x = round( values.x + offset.x );
		values.y = round( values.y + offset.y );
	}
	return values;
}

function write( item: FxItem, values: FxValues ): void {
	const key = [
		values.x,
		values.y,
		values.rotate,
		values.scale,
		values.opacity,
		values.blur,
	].join( ' ' );
	if ( key === item.last ) {
		return;
	}
	item.last = key;
	const style = item.el.style;
	style.setProperty( '--zz-fx-x', `${ values.x }px` );
	style.setProperty( '--zz-fx-y', `${ values.y }px` );
	style.setProperty( '--zz-fx-rotate', `${ values.rotate }deg` );
	style.setProperty( '--zz-fx-scale', String( values.scale ) );
	if ( values.opacity !== undefined ) {
		style.opacity = String( values.opacity );
	}
	if ( values.blur !== undefined ) {
		style.filter = values.blur ? `blur(${ values.blur }px)` : '';
	}
}

const ORIGINS: Record< string, string > = {
	top: 'center top',
	bottom: 'center bottom',
};







function fxController( doc: Document ): ( items: FxItem[] ) => void {
	const view = doc.defaultView;
	if ( ! view ) {
		return () => {};
	}
	let items: FxItem[] = [];
	const visible = new Set< FxItem >();
	let byElement = new Map< Element, FxItem >();
	const observer =
		'IntersectionObserver' in view
			? new view.IntersectionObserver(
					( entries ) => {
						for ( const entry of entries ) {
							const item = byElement.get( entry.target );
							if ( item && entry.isIntersecting ) {
								visible.add( item );
							} else if ( item ) {
								visible.delete( item );
							}
						}
						schedule();
					},
					
					{ rootMargin: '100%' }
				)
			: null;

	let pointer: { x: number; y: number } | null = null;
	let frame = 0;
	const update = () => {
		frame = 0;
		const viewport = view.innerHeight;
		const scrollY = view.scrollY;
		const next = Array.from( visible, ( item ) => {
			const values = fxValues(
				{
					scroll: item.scroll,
					parallax: lengthPx( item.parallax, item.el ),
					track: item.track,
				},
				layoutTop( item.el, scrollY ),
				item.el.offsetHeight,
				viewport,
				pointer
			);
			return [ item, values ] as const;
		} );
		next.forEach( ( [ item, values ] ) => write( item, values ) );
	};
	function schedule() {
		if ( ! frame ) {
			frame = view!.requestAnimationFrame( update );
		}
	}
	view.addEventListener( 'scroll', schedule, { passive: true } );
	view.addEventListener( 'resize', schedule );
	view.addEventListener(
		'pointermove',
		( event ) => {
			
			if (
				event.pointerType === 'touch' ||
				! items.some( ( i ) => i.track )
			) {
				return;
			}
			pointer = {
				x: event.clientX / ( view.innerWidth || 1 ),
				y: event.clientY / ( view.innerHeight || 1 ),
			};
			schedule();
		},
		{ passive: true }
	);
	return ( next ) => {
		observer?.disconnect();
		visible.clear();
		items = next;
		byElement = new Map( next.map( ( item ) => [ item.el, item ] ) );
		next.forEach( ( item ) => {
			item.el.classList.add( 'zz-fx' );
			const origin = ORIGINS[ item.scroll?.origin ?? '' ];
			if ( origin ) {
				item.el.style.transformOrigin = origin;
			}
			if ( observer ) {
				observer.observe( item.el );
			} else {
				visible.add( item );
			}
		} );
		schedule();
	};
}

 
const bound = new WeakSet< HTMLElement >();







function pointerEffects( el: HTMLElement ): void {
	const view = el.ownerDocument.defaultView;
	if ( ! view || bound.has( el ) ) {
		return;
	}
	const mouse = readJson< MouseConfig >( el.dataset.zzMouse );
	const amount = Number( mouse?.tilt ) || 0;
	const magnetic = el.classList.contains( 'zz-hover-magnetic' );
	
	const spotlight = el.classList.contains( 'zz-hover-spotlight' );
	
	
	
	const circle = el.classList.contains( 'zz-fill-circle' );
	if ( amount <= 0 && ! magnetic && ! spotlight && ! circle ) {
		return;
	}
	bound.add( el );
	if ( circle ) {
		const anchor = ( event: PointerEvent ) => {
			if ( event.pointerType === 'touch' ) {
				return;
			}
			const rect = el.getBoundingClientRect();
			if ( ! rect.width || ! rect.height ) {
				return;
			}
			const spot = circleSpot(
				event.clientX - rect.left,
				event.clientY - rect.top,
				rect.width,
				rect.height
			);
			el.style.setProperty( '--zz-spot-x', `${ spot.x }px` );
			el.style.setProperty( '--zz-spot-y', `${ spot.y }px` );
			el.style.setProperty( '--zz-spot-r', `${ spot.r }px` );
		};
		el.addEventListener( 'pointerenter', anchor, { passive: true } );
		el.addEventListener( 'pointerleave', anchor, { passive: true } );
		if ( amount <= 0 && ! magnetic && ! spotlight ) {
			return;
		}
	}
	if ( amount > 0 ) {
		el.classList.add( 'zz-tilt' );
	}
	const style = el.style;
	const set = ( px: number, py: number, inside: boolean ) => {
		if ( amount > 0 ) {
			const angles = inside
				? tiltAngles( amount, !! mouse?.tiltInvert, px, py )
				: { x: 0, y: 0 };
			style.setProperty(
				'--zz-tilt',
				`perspective(1000px) rotateX(${ angles.x }deg) rotateY(${ angles.y }deg)`
			);
		}
		if ( magnetic ) {
			const pull = magnetPull( px, py, inside );
			style.setProperty( '--zz-magnet-x', `${ pull.x }px` );
			style.setProperty( '--zz-magnet-y', `${ pull.y }px` );
		}
	};
	let last: PointerEvent | null = null;
	let frame = 0;
	el.addEventListener(
		'pointermove',
		( event ) => {
			if ( event.pointerType === 'touch' ) {
				return;
			}
			last = event;
			if ( frame ) {
				return;
			}
			frame = view.requestAnimationFrame( () => {
				frame = 0;
				const rect = el.getBoundingClientRect();
				if ( ! last || ! rect.width || ! rect.height ) {
					return;
				}
				if ( spotlight ) {
					style.setProperty(
						'--zz-spot-x',
						`${ round( last.clientX - rect.left ) }px`
					);
					style.setProperty(
						'--zz-spot-y',
						`${ round( last.clientY - rect.top ) }px`
					);
				}
				set(
					( last.clientX - rect.left ) / rect.width,
					( last.clientY - rect.top ) / rect.height,
					true
				);
			} );
		},
		{ passive: true }
	);
	el.addEventListener( 'pointerleave', () => {
		last = null;
		set( 0.5, 0.5, false );
	} );
}











export function circleSpot(
	x: number,
	y: number,
	width: number,
	height: number
): { x: number; y: number; r: number } {
	const cx = clamp( x, 0, width );
	const cy = clamp( y, 0, height );
	const dx = Math.max( cx, width - cx );
	const dy = Math.max( cy, height - cy );
	return {
		x: round( cx ),
		y: round( cy ),
		r: Math.ceil( Math.hypot( dx, dy ) ) + 1,
	};
}









export function magnetPull(
	px: number,
	py: number,
	inside: boolean
): { x: number; y: number } {
	if ( ! inside ) {
		return { x: 0, y: 0 };
	}
	return {
		x: round( ( clamp( px, 0, 1 ) - 0.5 ) * 20 ),
		y: round( ( clamp( py, 0, 1 ) - 0.5 ) * 20 ),
	};
}

const FX_SELECTOR = '[data-zz-parallax], [data-zz-scroll], [data-zz-mouse]';
const POINTER_SELECTOR =
	'[data-zz-mouse], .zz-hover-magnetic, .zz-hover-spotlight, .zz-fill-circle';

 
function fxItems( doc: Document ): FxItem[] {
	const items: FxItem[] = [];
	for ( const el of Array.from(
		doc.querySelectorAll< HTMLElement >( FX_SELECTOR )
	) ) {
		const scroll = readJson< ScrollConfig >( el.dataset.zzScroll );
		const mouse = readJson< MouseConfig >( el.dataset.zzMouse );
		const parallax = el.dataset.zzParallax ?? '';
		const track = Number( mouse?.track ) || 0;
		if ( scroll || lengthPx( parallax, el ) || track ) {
			items.push( { el, scroll, parallax, track, last: '' } );
		}
	}
	return items;
}






export const FOLD_SELECTOR = '[data-zz-fold], .zz-template--header';

 
export function inFold( el: Element ): boolean {
	return !! el.closest( FOLD_SELECTOR );
}

 
export function painted( view: Window | null ): boolean {
	try {
		return ( view?.performance?.getEntriesByType?.( 'paint' ) ?? [] ).some(
			( entry ) => entry.name === 'first-contentful-paint'
		);
	} catch {
		return true;
	}
}











export function enterFold(
	doc: Document,
	entering: HTMLElement[]
): HTMLElement[] {
	const fold = entering.filter( inFold );
	if ( painted( doc.defaultView ) ) {
		fold.forEach( ( el ) => {
			el.removeAttribute( 'data-zz-text' );
			el.removeAttribute( 'data-zz-image' );
		} );
	}
	const entered = fold.filter(
		( el ) =>
			el.hasAttribute( 'data-zz-motion' ) ||
			!! textEffect( el ) ||
			!! imageEffect( el )
	);
	entered.forEach( ( el ) => {
		prepare( el );
		enter( el );
	} );
	return entered;
}

 
const canScrub = ( doc: Document ) =>
	! reduced( doc ) &&
	!! doc.defaultView?.CSS?.supports?.( 'animation-timeline: view()' );










export function scrubbing(
	doc: Document,
	entering: HTMLElement[]
): HTMLElement[] {
	if ( ! canScrub( doc ) ) {
		return [];
	}
	const list = entering.filter(
		( el ) =>
			el.hasAttribute( 'data-zz-scrub' ) &&
			el.hasAttribute( 'data-zz-motion' ) &&
			! inFold( el ) &&
			! textEffect( el ) &&
			! imageEffect( el )
	);
	list.forEach( ( el ) => el.classList.add( 'zz-scrub', 'zz-in' ) );
	return list;
}

export function init( doc: Document = document ): void {
	const all = < T extends HTMLElement >( selector: string ) =>
		Array.from( doc.querySelectorAll< T >( selector ) );
	const entering = all( '[data-zz-motion], [data-zz-text], [data-zz-image]' );
	const entered = [
		...enterFold( doc, entering ),
		...scrubbing( doc, entering ),
	];
	
	entering.forEach( prepare );
	doc.documentElement.classList.add( 'zz-motion', 'zz-motion-ready' );
	reveal( doc, entering, entered );
	if ( reduced( doc ) ) {
		return;
	}
	all( POINTER_SELECTOR ).forEach( pointerEffects );
	fxController( doc )( fxItems( doc ) );
}





export function play( el: HTMLElement ): void {
	el.classList.remove( 'zz-motion-play' );
	
	void el.offsetWidth;
	el.classList.add( 'zz-motion-play' );
}






export function playAll( el: HTMLElement ): void {
	if ( reduced( el.ownerDocument ) ) {
		return;
	}
	const { duration } = effectTimes( el );
	if ( textEffect( el ) ) {
		previewText( el, duration );
	}
	if ( el.hasAttribute( 'data-zz-motion' ) ) {
		play( el );
	}
	if ( textEffect( el ) || imageEffect( el ) ) {
		el.classList.remove( 'zz-effect-play' );
		void el.offsetWidth;
		el.classList.add( 'zz-effect-play' );
		runImage( el, duration );
	}
}








export function preview( doc: Document ): { refresh: () => void } {
	const view = doc.defaultView;
	if ( ! view ) {
		return { refresh: () => {} };
	}
	const setFx = fxController( doc );
	const visible = new Set< Element >();
	const left = new WeakSet< Element >();
	const observer =
		'IntersectionObserver' in view
			? new view.IntersectionObserver(
					( entries ) => {
						for ( const entry of entries ) {
							const el = entry.target as HTMLElement;
							if ( ! entry.isIntersecting ) {
								visible.delete( el );
								left.add( el );
								continue;
							}
							visible.add( el );
							if (
								left.has( el ) &&
								el.hasAttribute( 'data-zz-motion-repeat' )
							) {
								playAll( el );
							}
							left.delete( el );
						}
					},
					{ rootMargin: '0px 0px -8% 0px' }
				)
			: null;
	const timers = new Map< Element, number >();
	const refresh = () => {
		if ( reduced( doc ) ) {
			setFx( [] );
			return;
		}
		setFx( fxItems( doc ) );
		doc.querySelectorAll< HTMLElement >( POINTER_SELECTOR ).forEach(
			pointerEffects
		);
		
		const scrub = canScrub( doc );
		doc.querySelectorAll< HTMLElement >(
			'[data-zz-motion][data-zz-scrub]'
		).forEach( ( el ) => el.classList.toggle( 'zz-scrub', scrub ) );
		observer?.disconnect();
		visible.clear();
		timers.forEach( ( timer, el ) => {
			if ( ! el.isConnected ) {
				view.clearInterval( timer );
				timers.delete( el );
			}
		} );
		doc.querySelectorAll< HTMLElement >(
			'[data-zz-motion-repeat], [data-zz-motion-every]'
		).forEach( ( el ) => {
			observer?.observe( el );
			const ms = everyMs( el );
			if ( ms && ! timers.has( el ) ) {
				timers.set(
					el,
					view.setInterval( () => {
						if ( ! el.isConnected ) {
							view.clearInterval( timers.get( el ) );
							timers.delete( el );
						} else if ( ! observer || visible.has( el ) ) {
							playAll( el );
						}
					}, ms )
				);
			}
		} );
	};
	refresh();
	return { refresh };
}

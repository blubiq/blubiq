














import { oldName } from './legacy';

export interface Target {
	type: string;
	nodes?: string[];
	nodeType?: string;
	selector?: string;
}

export interface Action {
	type: string;
	target?: Target;
	delay?: number;
	stagger?: number;
	effect?: string;
	duration?: number;
	className?: string;
	 
	classId?: string;
	attribute?: string;
	value?: string;
	variable?: string;
	from?: number;
	to?: number;
	unit?: string;
	decimals?: number;
	animation?: string;
	state?: string;
	popup?: number;
	offset?: number;
	text?: string;
	feedback?: string;
	scheme?: string;
	url?: string;
	newTab?: boolean;
	event?: string;
}

export interface Trigger {
	type: string;
	threshold?: number;
	scope?: 'element' | 'page';
	start?: number;
	end?: number;
	seconds?: number;
	percent?: number;
	popup?: number;
	key?: string;
	query?: string;
	event?: string;
}

export interface Conditions {
	media?: string;
	login?: 'in' | 'out';
	visit?: 'first' | 'returning';
	param?: { name: string; value?: string };
	time?: { from: string; to: string };
	days?: number[];
	motion?: 'no-preference' | 'reduce';
}

export interface Interaction {
	id: string;
	 
	label?: string;
	disabled?: boolean;
	trigger: Trigger;
	target?: Target;
	actions: Action[];
	conditions?: Conditions;
	once?: boolean;
	delay?: number;
	reverse?: boolean;
	remember?: boolean;
}

 
export interface Env {
	view: Window;
	now: Date;
	first: boolean;
	loggedIn: boolean;
}

interface Ctx {
	source: HTMLElement;
	trigger: string;
	instant: boolean;
	progress?: number;
	reversed?: boolean;
}

const NODE = '[data-zz-id]';
export const HIDDEN = 'zz-ix-hidden';
const EASE = 'cubic-bezier(0.2, 0.7, 0.2, 1)';
 
export const ATTRIBUTE =
	/^(aria-[a-z]{2,30}|data-(?!zz-)[a-z][a-z0-9-]{0,40}|hidden|open|disabled|inert)$/;
const VARIABLE = /^--[a-zA-Z0-9_-]{1,40}$/;
const UNSAFE = /[<>{};]/;
export const URL_RULE =
	/^(https?:\/\/[^\s<>"]+|\/(?!\/)[^\s<>"]*|#[A-Za-z][\w:.-]*|\?[^\s<>"]*|mailto:[^\s<>"]+|tel:[+0-9 ().-]+)$/;
const SCHEME_KEY = 'blubiq-ix-scheme';

 
const shown = new WeakMap< Element, boolean >();

 
let snapshots: Map<
	Element,
	{ attrs: [ string, string ][]; html?: string }
> | null = null;
let timers: number[] = [];

function remember( el: Element, html = false ): void {
	if ( ! snapshots ) {
		return;
	}
	const saved = snapshots.get( el ) ?? {
		attrs: Array.from( el.attributes, ( a ): [ string, string ] => [
			a.name,
			a.value,
		] ),
	};
	if ( html && saved.html === undefined ) {
		saved.html = el.innerHTML;
	}
	snapshots.set( el, saved );
}

const reducedMotion = ( view: Window ) =>
	!! view.matchMedia?.( '(prefers-reduced-motion: reduce)' ).matches;

const clamp01 = ( n: number ) => Math.min( 1, Math.max( 0, n ) );

function all( root: ParentNode, selector: string ): HTMLElement[] {
	try {
		return Array.from( root.querySelectorAll< HTMLElement >( selector ) );
	} catch {
		
		return [];
	}
}

 
const nodeOf = ( el: Element | null | undefined ) =>
	( el?.closest( NODE ) as HTMLElement | null ) ?? null;

 
function childNodes( el: HTMLElement ): HTMLElement[] {
	return all( el, NODE ).filter(
		( child ) => nodeOf( child.parentElement ) === el
	);
}







export function resolve(
	source: HTMLElement,
	target: Target | undefined
): HTMLElement[] {
	const doc = source.ownerDocument;
	const parent = () => nodeOf( source.parentElement );
	switch ( target?.type ) {
		case 'nodes':
			return ( target.nodes ?? [] )
				.filter( ( id ) => /^n_[\w-]+$/.test( id ) )
				.flatMap( ( id ) => all( doc, `[data-zz-id="${ id }"]` ) );
		case 'parent':
			return parent() ? [ parent() as HTMLElement ] : [];
		case 'children':
			return childNodes( source );
		case 'siblings': {
			const up = parent();
			return up ? childNodes( up ).filter( ( el ) => el !== source ) : [];
		}
		case 'closest': {
			let found: Element | null = null;
			try {
				found = target.selector
					? source.closest( target.selector )
					: ( source.parentElement?.closest(
							`[data-zz-type="${ (
								target.nodeType ?? ''
							).replace( /[^a-z-]/g, '' ) }"]`
						) ?? null );
			} catch {}
			return found ? [ found as HTMLElement ] : [];
		}
		case 'selector':
			
			return target.selector
				? all( doc, target.selector ).filter(
						( el ) => ! el.closest( '#wpadminbar' )
					)
				: [];
		case 'page':
			return [ doc.documentElement ];
		default:
			return [ source ];
	}
}

 
const minutes = ( time: string ) => {
	const [ h, m ] = time.split( ':' ).map( Number );
	return h * 60 + m;
};







export function allowed(
	conditions: Conditions | undefined,
	env: Env
): boolean {
	if ( ! conditions ) {
		return true;
	}
	const { media, login, visit, param, time, days, motion } = conditions;
	if ( media && ! env.view.matchMedia?.( media ).matches ) {
		return false;
	}
	if ( login && env.loggedIn !== ( login === 'in' ) ) {
		return false;
	}
	if ( visit && env.first !== ( visit === 'first' ) ) {
		return false;
	}
	if ( param ) {
		const found = new URLSearchParams( env.view.location.search ).get(
			param.name
		);
		if ( found === null || ( param.value && found !== param.value ) ) {
			return false;
		}
	}
	if ( time ) {
		const now = env.now.getHours() * 60 + env.now.getMinutes();
		const from = minutes( time.from );
		const to = minutes( time.to );
		const inside =
			from <= to ? now >= from && now < to : now >= from || now < to;
		if ( ! inside ) {
			return false;
		}
	}
	if ( days && ! days.includes( env.now.getDay() ) ) {
		return false;
	}
	return ! motion || reducedMotion( env.view ) === ( motion === 'reduce' );
}

const OPPOSITE: Record< string, string > = {
	show: 'hide',
	hide: 'show',
	addClass: 'removeClass',
	removeClass: 'addClass',
	setAttribute: 'removeAttribute',
	removeAttribute: 'setAttribute',
	open: 'close',
	close: 'open',
	play: 'pause',
	pause: 'play',
	mute: 'unmute',
	unmute: 'mute',
	on: 'off',
	off: 'on',
};








export function reversed( action: Action ): Action | null {
	const { type, state } = action;
	if ( OPPOSITE[ type ] ) {
		return { ...action, type: OPPOSITE[ type ] };
	}
	if ( /^toggle/.test( type ) ) {
		return action;
	}
	if ( type === 'setVar' ) {
		return { ...action, value: undefined, from: undefined, to: undefined };
	}
	if ( state && OPPOSITE[ state ] ) {
		return { ...action, state: OPPOSITE[ state ] };
	}
	return null;
}






export function progress(
	top: number,
	height: number,
	viewport: number,
	start = 0,
	end = 100
): number {
	const raw = clamp01( ( viewport - top ) / ( viewport + height || 1 ) );
	return clamp01( ( raw - start / 100 ) / ( ( end - start ) / 100 || 1 ) );
}

 
export function pageProgress(
	y: number,
	pageHeight: number,
	viewport: number
): number {
	const max = pageHeight - viewport;
	return max <= 0 ? 1 : clamp01( y / max );
}

 
export function scrubbed( action: Action, at: number ): string {
	const from = action.from ?? 0;
	const to = action.to ?? 1;
	return `${ Math.round( ( from + ( to - from ) * at ) * 1000 ) / 1000 }${
		action.unit ?? ''
	}`;
}

 
export function parseCount( text: string ): number | null {
	const match = /-?\d[\d.,\s]*/.exec( text );
	if ( ! match ) {
		return null;
	}
	let digits = match[ 0 ].replace( /\s/g, '' );
	
	const decimal = /[.,](\d{1,2})$/.exec( digits );
	digits = decimal
		? digits.slice( 0, decimal.index ).replace( /[.,]/g, '' ) +
			'.' +
			decimal[ 1 ]
		: digits.replace( /[.,]/g, '' );
	const value = Number( digits );
	return Number.isFinite( value ) ? value : null;
}

 
const label = ( el: HTMLElement ) =>
	el.querySelector< HTMLElement >(
		':scope.zz-button > span:not(.zz-icon)'
	) ?? el;

 
function display(
	el: HTMLElement,
	show: boolean | null,
	action: Action,
	ctx: Ctx
): boolean {
	const current = shown.get( el ) ?? ! el.classList.contains( HIDDEN );
	const next = show ?? ! current;
	if ( next === current ) {
		return next;
	}
	remember( el );
	shown.set( el, next );
	el.getAnimations?.().forEach( ( anim ) => anim.cancel() );
	el.classList.remove( HIDDEN );
	const effect = action.effect ?? 'fade';
	const duration = action.duration ?? 300;
	if ( ctx.instant || effect === 'none' || ! duration || ! el.animate ) {
		el.classList.toggle( HIDDEN, ! next );
		return next;
	}
	const css = getComputedStyle( el );
	const effects: Record< string, Keyframe[] > = {
		slide: [ { opacity: 0, translate: '0 -0.75rem' }, { opacity: 1 } ],
		scale: [ { opacity: 0, scale: '0.95' }, { opacity: 1 } ],
		collapse: [
			{
				opacity: 0,
				height: '0px',
				paddingTop: '0px',
				paddingBottom: '0px',
			},
			{
				opacity: 1,
				height: `${ el.scrollHeight }px`,
				paddingTop: css.paddingTop,
				paddingBottom: css.paddingBottom,
			},
		],
	};
	const frames = effects[ effect ] ?? [ { opacity: 0 }, { opacity: 1 } ];
	const clip = effect === 'collapse';
	if ( clip ) {
		el.style.overflow = 'hidden';
	}
	const anim = el.animate( next ? frames : [ ...frames ].reverse(), {
		duration,
		easing: EASE,
	} );
	anim.onfinish = () => {
		if ( clip ) {
			el.style.removeProperty( 'overflow' );
		}
		el.classList.toggle( HIDDEN, ! next );
	};
	return next;
}

 
function idOf( el: HTMLElement ): string {
	if ( ! el.id ) {
		remember( el );
		let id = `zz-ix-${ el.dataset.zzId ?? 'el' }`;
		for ( let i = 2; el.ownerDocument.getElementById( id ); i++ ) {
			id = `zz-ix-${ el.dataset.zzId ?? 'el' }-${ i }`;
		}
		el.id = id;
	}
	return el.id;
}

 
const isControl = ( el: HTMLElement ) =>
	el.matches( 'a,button,summary,[role="button"]' );

let live: HTMLElement | null = null;

 
function announce( doc: Document, text: string ): void {
	if ( ! live ) {
		live = doc.createElement( 'div' );
		live.setAttribute( 'aria-live', 'polite' );
		live.style.cssText =
			'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
		doc.body.append( live );
	}
	live.textContent = text;
}

function copy( text: string, source: HTMLElement, feedback: string ): void {
	const doc = source.ownerDocument;
	const done = () => {
		const el = label( source );
		if ( el.childElementCount === 0 && feedback ) {
			const before = el.textContent;
			el.textContent = feedback;
			setTimeout( () => ( el.textContent = before ), 2000 );
		}
		source.classList.add( 'zz-ix-copied' );
		setTimeout( () => source.classList.remove( 'zz-ix-copied' ), 2000 );
		announce( doc, feedback || text );
	};
	const fallback = () => {
		const area = doc.createElement( 'textarea' );
		area.value = text;
		area.style.cssText = 'position:fixed;opacity:0';
		doc.body.append( area );
		area.select();
		try {
			doc.execCommand( 'copy' );
			done();
		} catch {}
		area.remove();
	};
	const clipboard = doc.defaultView?.navigator.clipboard;
	if ( clipboard ) {
		clipboard.writeText( text ).then( done, fallback );
	} else {
		fallback();
	}
}

 
function count( el: HTMLElement, action: Action, instant: boolean ): void {
	const doc = el.ownerDocument;
	const walker = doc.createTreeWalker( el, 4   );
	let node = walker.nextNode() as Text | null;
	while ( node && ! /\d/.test( node.data ) ) {
		node = walker.nextNode() as Text | null;
	}
	if ( ! node && action.to === undefined ) {
		return;
	}
	remember( el, true );
	const text = node ?? el.appendChild( doc.createTextNode( '0' ) );
	const original = ( text as Text & { zzIx?: string } ).zzIx ?? text.data;
	( text as Text & { zzIx?: string } ).zzIx = original;
	const to = action.to ?? parseCount( original ) ?? 0;
	const from = action.from ?? 0;
	const decimals = action.decimals ?? 0;
	const format = new Intl.NumberFormat(
		doc.documentElement.lang || undefined,
		{
			minimumFractionDigits: decimals,
			maximumFractionDigits: decimals,
		}
	);
	const match = /-?\d[\d.,\s]*\d|\d/.exec( original );
	const write = ( value: number ) => {
		text.data = match
			? original.slice( 0, match.index ) +
				format.format( value ) +
				original.slice( match.index + match[ 0 ].length )
			: format.format( value );
	};
	const duration = action.duration ?? 1500;
	const view = doc.defaultView;
	if ( instant || ! view || ! duration ) {
		write( to );
		return;
	}
	const start = performance.now();
	const step = ( now: number ) => {
		const t = clamp01( ( now - start ) / duration );
		write( from + ( to - from ) * ( 1 - Math.pow( 1 - t, 3 ) ) );
		if ( t < 1 ) {
			view.requestAnimationFrame( step );
		}
	};
	view.requestAnimationFrame( step );
}








export function act( action: Action, el: HTMLElement, ctx: Ctx ): void {
	const doc = el.ownerDocument;
	const view = doc.defaultView as Window;
	const { type, state } = action;
	
	const flag = (): boolean | undefined => {
		if ( state === 'on' || state === 'open' ) {
			return true;
		}
		return state === 'off' || state === 'close' ? false : undefined;
	};
	switch ( type ) {
		case 'show':
		case 'hide':
		case 'toggle': {
			const now = display(
				el,
				type === 'toggle' ? null : type === 'show',
				action,
				ctx
			);
			
			if (
				ctx.trigger === 'click' &&
				el !== ctx.source &&
				isControl( ctx.source )
			) {
				remember( ctx.source );
				ctx.source.setAttribute( 'aria-expanded', String( now ) );
				const ids = new Set(
					( ctx.source.getAttribute( 'aria-controls' ) ?? '' )
						.split( ' ' )
						.filter( Boolean )
				);
				ids.add( idOf( el ) );
				ctx.source.setAttribute(
					'aria-controls',
					[ ...ids ].join( ' ' )
				);
			}
			return;
		}
		case 'addClass':
		case 'removeClass':
		case 'toggleClass':
			if ( action.className ) {
				remember( el );
				el.classList.toggle(
					action.className,
					type === 'toggleClass' ? undefined : type === 'addClass'
				);
			}
			return;
		case 'setAttribute':
		case 'removeAttribute':
		case 'toggleAttribute': {
			const name = action.attribute ?? '';
			if ( ! ATTRIBUTE.test( name ) ) {
				return;
			}
			remember( el );
			if ( type === 'setAttribute' ) {
				el.setAttribute(
					name,
					UNSAFE.test( action.value ?? '' )
						? ''
						: ( action.value ?? '' )
				);
			} else if ( type === 'removeAttribute' ) {
				el.removeAttribute( name );
			} else if ( name.startsWith( 'aria-' ) ) {
				el.setAttribute(
					name,
					String( el.getAttribute( name ) !== 'true' )
				);
			} else {
				el.toggleAttribute( name );
			}
			return;
		}
		case 'setVar': {
			const name = action.variable ?? '';
			if ( ! VARIABLE.test( name ) ) {
				return;
			}
			remember( el );
			if ( action.from !== undefined || action.to !== undefined ) {
				el.style.setProperty(
					name,
					scrubbed( action, ctx.progress ?? 1 )
				);
			} else if (
				action.value !== undefined &&
				! UNSAFE.test( action.value )
			) {
				el.style.setProperty( name, action.value );
			} else {
				el.style.removeProperty( name );
			}
			return;
		}
		case 'animate':
			
			if ( action.animation ) {
				remember( el );
				el.setAttribute( 'data-zz-motion', action.animation );
				if ( action.duration ) {
					el.style.setProperty(
						'--zz-motion-duration',
						`${ action.duration }ms`
					);
				}
				el.classList.remove( 'zz-in', 'zz-motion-play' );
				void el.offsetWidth;
				el.classList.add( 'zz-in', 'zz-motion-play' );
			}
			return;
		case 'loop':
			remember( el );
			el.toggleAttribute( 'data-zz-loop', flag() );
			return;
		case 'popup':
			if ( action.popup && ! snapshots ) {
				doc.dispatchEvent(
					new CustomEvent( 'zz:popup', {
						detail: { id: action.popup, state: state ?? 'open' },
					} )
				);
			}
			return;
		case 'scrollTo': {
			const top =
				el === doc.documentElement
					? 0
					: el.getBoundingClientRect().top +
						view.scrollY -
						( action.offset ?? 0 );
			view.scrollTo( {
				top,
				behavior:
					ctx.instant || reducedMotion( view ) ? 'auto' : 'smooth',
			} );
			return;
		}
		case 'copy':
			copy(
				action.text ?? ( el.innerText || el.textContent || '' ).trim(),
				ctx.source,
				action.feedback ?? ''
			);
			return;
		case 'media':
			( el.matches( 'video,audio' )
				? [ el ]
				: all( el, 'video,audio' )
			).forEach( ( media ) => {
				const player = media as HTMLMediaElement;
				if ( state === 'mute' || state === 'unmute' ) {
					player.muted = state === 'mute';
				} else if (
					state === 'pause' ||
					( state !== 'play' && ! player.paused )
				) {
					player.pause();
				} else {
					player.play()?.catch( () => {} );
				}
			} );
			return;
		case 'counter':
			count( el, action, ctx.instant );
			return;
		case 'setText':
			if ( action.text !== undefined ) {
				const target = label( el );
				remember( target, true );
				target.textContent = action.text;
			}
			return;
		case 'scheme': {
			const name = ( action.scheme ?? '' ).replace( /[^a-z0-9-]/g, '' );
			if ( ! name ) {
				return;
			}
			const root = doc.documentElement;
			remember( root );
			const on = root.classList.toggle( `zz-scheme-${ name }`, flag() );
			try {
				view.localStorage.setItem( SCHEME_KEY, on ? name : '' );
			} catch {}
			return;
		}
		case 'navigate':
			if ( action.url && URL_RULE.test( action.url ) && ! snapshots ) {
				if ( action.newTab ) {
					view.open( action.url, '_blank', 'noopener' );
				} else {
					view.location.assign( action.url );
				}
			}
			return;
		case 'focus':
			if ( el.tabIndex < 0 && ! el.hasAttribute( 'tabindex' ) ) {
				remember( el );
				el.setAttribute( 'tabindex', '-1' );
			}
			el.focus();
			return;
		case 'emit':
			if (
				action.event &&
				/^[a-z][a-z0-9:_-]{0,39}$/.test( action.event )
			) {
				el.dispatchEvent(
					new CustomEvent( action.event, {
						bubbles: true,
						detail: { node: ctx.source.dataset.zzId },
					} )
				);
			}
	}
}

 
function later( view: Window, ms: number, fn: () => void ): void {
	if ( ms <= 0 ) {
		fn();
		return;
	}
	const timer = view.setTimeout( fn, ms );
	if ( snapshots ) {
		timers.push( timer );
	}
}








export function execute( ix: Interaction, ctx: Ctx ): void {
	const view = ctx.source.ownerDocument.defaultView as Window;
	
	const still = ctx.instant || reducedMotion( view );
	const instant = ctx.instant;
	let at = instant ? 0 : ( ix.delay ?? 0 );
	for ( const each of ix.actions ) {
		const action = ctx.reversed ? reversed( each ) : each;
		
		if (
			! action ||
			( ctx.progress !== undefined && action.type !== 'setVar' )
		) {
			continue;
		}
		at += instant ? 0 : ( action.delay ?? 0 );
		resolve( ctx.source, action.target ?? ix.target ).forEach( ( el, i ) =>
			later(
				view,
				at + ( instant ? 0 : i * ( action.stagger ?? 0 ) ),
				() => act( action, el, { ...ctx, instant: still } )
			)
		);
	}
}

const storageKey = ( source: HTMLElement, ix: Interaction ) =>
	`blubiq-ix:${ source.dataset.zzId ?? '' }:${ ix.id }`;

function stored( view: Window, key: string ): string | null {
	try {
		return (
			view.localStorage.getItem( key ) ??
			view.localStorage.getItem( oldName( key ) )
		);
	} catch {
		return null;
	}
}

function store( view: Window, key: string, value: string ): void {
	try {
		view.localStorage.setItem( key, value );
	} catch {}
}

 
function onScroll( view: Window, update: () => void ): void {
	let queued = false;
	const tick = () => {
		if ( ! queued ) {
			queued = true;
			view.requestAnimationFrame( () => {
				queued = false;
				update();
			} );
		}
	};
	view.addEventListener( 'scroll', tick, { passive: true } );
	view.addEventListener( 'resize', tick, { passive: true } );
	update();
}

const typing = ( target: EventTarget | null ) =>
	target instanceof Element &&
	!! target.closest( 'input,textarea,select,[contenteditable]' );








export function bind( source: HTMLElement, ix: Interaction, env: Env ): void {
	const { view } = env;
	const doc = source.ownerDocument;
	const trigger = ix.trigger;
	const key = storageKey( source, ix );
	let runs = 0;
	const go = ( back = false, instant = false ) => {
		if (
			( ix.once && runs && ! back ) ||
			! allowed( ix.conditions, env )
		) {
			return;
		}
		if ( ! back ) {
			runs++;
		}
		execute( ix, {
			source,
			trigger: trigger.type,
			instant,
			reversed: back,
		} );
		if ( ix.remember ) {
			const odd = stored( view, key ) === '1';
			store( view, key, odd ? '0' : '1' );
		}
	};
	const on = (
		target: EventTarget,
		type: string,
		handler: ( event: Event ) => void,
		capture = false
	) =>
		target.addEventListener( type, handler, {
			passive: type !== 'click' && type !== 'keydown',
			capture,
		} );
	
	if ( ix.remember && stored( view, key ) === '1' ) {
		runs++;
		execute( ix, { source, trigger: trigger.type, instant: true } );
	}
	switch ( trigger.type ) {
		case 'click':
			on( source, 'click', ( event ) => {
				
				if ( source.matches( 'a[href="#"],a:not([href])' ) ) {
					event.preventDefault();
				}
				go();
			} );
			
			if (
				source.tabIndex >= 0 &&
				! source.matches(
					'a[href],button,input,select,textarea,summary'
				)
			) {
				on( source, 'keydown', ( event ) => {
					const pressed = ( event as KeyboardEvent ).key;
					if ( pressed === 'Enter' || pressed === ' ' ) {
						event.preventDefault();
						go();
					}
				} );
			}
			return;
		case 'dblclick':
		case 'mouseenter':
		case 'mouseleave':
			on( source, trigger.type, () => go() );
			return;
		case 'hover':
			on( source, 'mouseenter', () => go() );
			on( source, 'mouseleave', () => go( true ) );
			return;
		case 'focus':
		case 'blur':
			on( source, trigger.type === 'focus' ? 'focusin' : 'focusout', () =>
				go()
			);
			if ( trigger.type === 'focus' && ix.reverse ) {
				on( source, 'focusout', () => go( true ) );
			}
			return;
		case 'enterView':
		case 'leaveView': {
			if ( typeof IntersectionObserver === 'undefined' ) {
				return;
			}
			const ratio = ( trigger.threshold ?? 25 ) / 100;
			let inside = false;
			new IntersectionObserver(
				( entries ) => {
					for ( const entry of entries ) {
						const now =
							entry.isIntersecting &&
							entry.intersectionRatio >= ratio;
						if ( now !== inside ) {
							inside = now;
							if ( trigger.type === 'enterView' ? now : ! now ) {
								go();
							} else if (
								ix.reverse &&
								trigger.type === 'enterView'
							) {
								go( true );
							}
						}
					}
				},
				{ threshold: [ 0, ratio || 0.01 ] }
			).observe( source );
			return;
		}
		case 'scroll': {
			let last = -1;
			onScroll( view, () => {
				let at: number;
				if ( trigger.scope === 'page' ) {
					at = pageProgress(
						view.scrollY,
						doc.documentElement.scrollHeight,
						view.innerHeight
					);
				} else {
					const rect = source.getBoundingClientRect();
					at = progress(
						rect.top,
						rect.height,
						view.innerHeight,
						trigger.start,
						trigger.end
					);
				}
				if (
					Math.abs( at - last ) > 0.001 &&
					allowed( ix.conditions, env )
				) {
					last = at;
					execute( ix, {
						source,
						trigger: 'scroll',
						instant: true,
						progress: at,
					} );
				}
			} );
			return;
		}
		case 'load':
			go();
			return;
		case 'timer':
			view.setTimeout( () => go(), ( trigger.seconds ?? 0 ) * 1000 );
			return;
		case 'exitIntent':
			
			if ( view.matchMedia?.( '(pointer: fine)' ).matches ) {
				on( doc, 'mouseout', ( event ) => {
					const mouse = event as MouseEvent;
					if (
						! mouse.relatedTarget &&
						mouse.clientY <= 0 &&
						! runs
					) {
						go();
					}
				} );
			}
			return;
		case 'scrollDepth':
			onScroll( view, () => {
				if (
					! runs &&
					pageProgress(
						view.scrollY,
						doc.documentElement.scrollHeight,
						view.innerHeight
					) *
						100 >=
						( trigger.percent ?? 50 )
				) {
					go();
				}
			} );
			return;
		case 'formSubmit':
		case 'formSuccess':
			on(
				source,
				trigger.type === 'formSubmit' ? 'submit' : 'zz:form-success',
				() => go()
			);
			return;
		case 'popupOpen':
		case 'popupClose':
			on(
				doc,
				trigger.type === 'popupOpen' ? 'zz:popup-open' : 'close',
				( event ) => {
					const dialog = event.target as Element;
					if (
						dialog.matches?.( 'dialog[data-zz-popup]' ) &&
						( ! trigger.popup ||
							dialog.id === `zz-popup-${ trigger.popup }` )
					) {
						go();
					}
				},
				
				true
			);
			return;
		case 'key':
			on( doc, 'keydown', ( event ) => {
				const pressed = ( event as KeyboardEvent ).key;
				const wanted = trigger.key === 'Space' ? ' ' : trigger.key;
				if (
					( pressed === wanted ||
						pressed.toLowerCase() === wanted?.toLowerCase() ) &&
					( pressed === 'Escape' || ! typing( event.target ) )
				) {
					go();
				}
			} );
			return;
		case 'media': {
			const query = view.matchMedia?.( trigger.query ?? 'not all' );
			const change = () => {
				if ( query?.matches ) {
					go();
				} else if ( ix.reverse && runs ) {
					go( true );
				}
			};
			query?.addEventListener?.( 'change', change );
			if ( query?.matches ) {
				go();
			}
			return;
		}
		case 'custom':
			if ( trigger.event ) {
				on( doc, trigger.event, () => go() );
			}
	}
}

 
export function read( el: Element ): Interaction[] {
	try {
		const list = JSON.parse( el.getAttribute( 'data-zz-ix' ) ?? '[]' );
		return Array.isArray( list ) ? list : [];
	} catch {
		return [];
	}
}

 
export function environment( view: Window ): Env {
	const first = stored( view, 'blubiq-ix-visited' ) === null;
	store( view, 'blubiq-ix-visited', '1' );
	return {
		view,
		now: new Date(),
		first,
		loggedIn: !! view.document.body?.classList.contains( 'logged-in' ),
	};
}







export function init( doc: Document = document ): void {
	const view = doc.defaultView as Window;
	const env = environment( view );
	const scheme = stored( view, SCHEME_KEY );
	if ( scheme && /^[a-z0-9-]+$/.test( scheme ) ) {
		doc.documentElement.classList.add( `zz-scheme-${ scheme }` );
	}
	all( doc, '[data-zz-ix]' ).forEach( ( source ) => {
		for ( const ix of read( source ) ) {
			if ( ix.trigger?.type === 'click' && isControl( source ) ) {
				const first = ix.actions.find( ( a ) =>
					/^(show|hide|toggle)$/.test( a.type )
				);
				const el =
					first && resolve( source, first.target ?? ix.target )[ 0 ];
				if ( el && el !== source ) {
					source.setAttribute(
						'aria-expanded',
						String( ! el.classList.contains( HIDDEN ) )
					);
					source.setAttribute( 'aria-controls', idOf( el ) );
				}
			}
			bind( source, ix, env );
		}
	} );
}

 
export function reset( doc: Document = document ): void {
	timers.forEach( ( timer ) => clearTimeout( timer ) );
	timers = [];
	snapshots?.forEach( ( saved, el ) => {
		( el as HTMLElement )
			.getAnimations?.()
			.forEach( ( anim ) => anim.cancel() );
		if ( saved.html !== undefined ) {
			el.innerHTML = saved.html;
		}
		for ( const { name } of Array.from( el.attributes ) ) {
			el.removeAttribute( name );
		}
		saved.attrs.forEach( ( [ name, value ] ) =>
			el.setAttribute( name, value )
		);
		shown.delete( el );
	} );
	snapshots = new Map();
	doc.documentElement.classList.remove( 'zz-ix-testing' );
}










export function test( doc: Document, node: string, id: string ): boolean {
	reset( doc );
	const source = all(
		doc,
		`[data-zz-id="${ node.replace( /[^\w-]/g, '' ) }"]`
	)[ 0 ];
	const ix = source && read( source ).find( ( each ) => each.id === id );
	if ( ! source || ! ix ) {
		return false;
	}
	const view = doc.defaultView as Window;
	remember( doc.documentElement );
	doc.documentElement.classList.add( 'zz-ix-testing' );
	const ctx = { source, trigger: ix.trigger.type, instant: false };
	if ( ix.trigger.type === 'scroll' ) {
		const start = performance.now();
		const step = ( now: number ) => {
			const at = clamp01( ( now - start ) / 1500 );
			execute( ix, { ...ctx, instant: true, progress: at } );
			if ( at < 1 && snapshots ) {
				view.requestAnimationFrame( step );
			}
		};
		view.requestAnimationFrame( step );
		return true;
	}
	execute( ix, ctx );
	if ( ix.trigger.type === 'hover' || ix.reverse ) {
		later( view, 1200, () => execute( ix, { ...ctx, reversed: true } ) );
	}
	return true;
}







export function boot( view: Window & { blubiqIxPreview?: boolean } ): void {
	if ( view.blubiqIxPreview ) {
		snapshots = new Map();
		(
			view as Window & { blubiqInteractions?: unknown }
		 ).blubiqInteractions = {
			test: ( node: string, id: string ) =>
				test( view.document, node, id ),
			reset: () => reset( view.document ),
		};
		return;
	}
	init( view.document );
}

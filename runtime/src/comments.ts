























import { legacyGlobal, oldName } from './legacy';
import type { Handlers } from './comments-more';

export interface AreaConfig {
	post: number;
	rest: string;
	page: number;
	pages: number;
	sort: string;
	latest: number;
	voting: 'off' | 'up' | 'both';
	guestVotes: boolean;
	editMinutes: number;
	reports: boolean;
	live: boolean;
	minLength: number;
	maxLength: number;
	depth: number;
	 
	perPage?: number;
	 
	loadMode?: 'button' | 'scroll';
	highlightNew?: boolean;
	collapseLong?: boolean;
	repliesCollapsed?: boolean;
	share?: boolean;
	bubble?: boolean;
	sample?: boolean;
	 
	attach?: { max: number; bytes: number; types: string[] } | null;
	 
	inline?: { canComment: boolean } | null;
}

export interface Globals {
	user: number;
	moderator: boolean;
	wpNonce?: string;
	messages: Record< string, string >;
	 
	captcha?: {
		provider:
			| 'turnstile'
			| 'recaptcha'
			| 'recaptcha2'
			| 'hcaptcha'
			| 'friendly'
			| 'altcha';
		siteKey: string;
	};
}

 
export interface Item {
	id: number;
	parent: number;
	depth: number;
	html: string;
}

declare global {
	interface Window {
		 
		blubiqComments?: Globals;
	}
}

 
export type Captcha = typeof import( './captcha' );

type More = typeof import( './comments-more' );

 
export interface AreaContext {
	area: HTMLElement;
	config: AreaConfig;
	globals: Globals;
	fetcher: typeof fetch;
	list: HTMLOListElement;
	respond: HTMLElement | null;
	form: HTMLFormElement | null;
	 
	home: { parent: Node | null; next: Node | null } | null;
	cleanups: Array< () => void >;
	 
	searching: boolean;
	scroller: IntersectionObserver | null;
	 
	captcha: Promise< Captcha | null >;
	t: ( key: string, ...values: number[] ) => string;
	notice: ( message: string ) => void;
	item: ( id: number ) => HTMLLIElement | null;
	actions: ( li: HTMLElement ) => string[];
	decorate: ( root: ParentNode ) => void;
	highlight: ( li: HTMLElement ) => void;
	paint: ( para: HTMLElement | null, n: number ) => void;
}

export const MINE = 'blubiq-comments-mine';
export const VOTES = 'blubiq-comments-votes';
 
const SEEN = 'blubiq-comments-seen';
 
export const RATINGS = 'blubiq-comments-ratings';

 
const SEEN_LIMIT = 100;

 
const LONG = 320;

 
const LIVE_EVERY = 60_000;

 
const LIVE_IDLE = 30 * 60_000;

 
const INTENT = [ 'pointerover', 'focusin', 'touchstart' ];

 
const CAPTCHA =
	'[data-zz-recaptcha], [data-zz-hcaptcha], [data-zz-altcha], .frc-captcha, .cf-turnstile';

 
const LINKS =
	'a[data-zz-reply-cancel], a[data-zz-sort], a[data-zz-comments-more]';



 
interface Lazy< T > {
	(): Promise< T >;
	 
	value?: T;
}

function lazy< T >( fetchModule: () => Promise< T > ): Lazy< T > {
	let loading: Promise< T > | undefined;
	const get: Lazy< T > = () =>
		( loading ??= fetchModule().then(
			( value ) => ( get.value = value ),
			( error: unknown ) => {
				loading = undefined;
				throw error;
			}
		) );
	return get;
}

 
export const loadMore = lazy(
	() => import(   './comments-more' )
);

 
export const loadCaptcha = lazy(
	() => import(   './captcha' )
);

 
function withMore(
	run: ( module: More ) => void,
	failed: () => void = () => undefined
): void {
	if ( loadMore.value ) {
		run( loadMore.value );
	} else {
		void loadMore().then( run, failed );
	}
}



 
export function text(
	messages: Record< string, string >,
	key: string,
	...values: number[]
): string {
	let out = messages[ key ] ?? key;
	values.forEach( ( value, index ) => {
		out = out
			.replace( `%${ index + 1 }$d`, String( value ) )
			.replace( '%d', String( value ) );
	} );
	return out;
}

 
export function relative( iso: string, now: number, locale: string ): string {
	const time = Date.parse( iso );
	if (
		Number.isNaN( time ) ||
		typeof Intl?.RelativeTimeFormat !== 'function'
	) {
		return '';
	}
	const seconds = Math.round( ( time - now ) / 1000 );
	const format = new Intl.RelativeTimeFormat( locale, { numeric: 'auto' } );
	const steps: [ Intl.RelativeTimeFormatUnit, number ][] = [
		[ 'second', 60 ],
		[ 'minute', 60 ],
		[ 'hour', 24 ],
		[ 'day', 7 ],
	];
	let value = seconds;
	for ( const [ unit, size ] of steps ) {
		if ( Math.abs( value ) < size ) {
			return unit === 'second'
				? format.format( 0, 'second' )
				: format.format( value, unit );
		}
		value = Math.round( value / size );
	}
	return '';
}

 
export function load< T >( key: string, fallback: T ): T {
	try {
		const raw =
			window.localStorage.getItem( key ) ??
			window.localStorage.getItem( oldName( key ) );
		return raw ? ( JSON.parse( raw ) as T ) : fallback;
	} catch {
		return fallback;
	}
}

 
export function save( key: string, value: unknown ): void {
	try {
		window.localStorage.setItem( key, JSON.stringify( value ) );
	} catch {
		
	}
}

 
export function mine(
	now: number
): Record< string, { key: string; until: number } > {
	const all = load< Record< string, { key: string; until: number } > >(
		MINE,
		{}
	);
	const valid: Record< string, { key: string; until: number } > = {};
	Object.entries( all ).forEach( ( [ id, entry ] ) => {
		if ( entry && entry.until * 1000 > now ) {
			valid[ id ] = entry;
		}
	} );
	if ( Object.keys( valid ).length !== Object.keys( all ).length ) {
		save( MINE, valid );
	}
	return valid;
}





export function rememberSeen(
	seen: Record< string, number >,
	post: number,
	latest: number,
	limit = SEEN_LIMIT
): Record< string, number > {
	const entries = Object.entries( seen ).filter(
		( [ key ] ) => key !== String( post )
	);
	entries.push( [ String( post ), latest ] );
	return Object.fromEntries( entries.slice( -limit ) );
}



 
export function initArea(
	area: HTMLElement,
	globals: Globals = legacyGlobal< typeof window.blubiqComments >(
		window,
		'blubiqComments'
	) ?? {
		user: 0,
		moderator: false,
		messages: {},
	},
	fetcher: typeof fetch = ( ...args ) => window.fetch( ...args )
): () => void {
	let config: AreaConfig;
	try {
		config = JSON.parse( area.dataset.zzComments ?? '' ) as AreaConfig;
	} catch {
		return () => undefined;
	}
	if ( config.sample || ! config.post ) {
		return () => undefined;
	}
	const t = ( key: string, ...values: number[] ) =>
		text( globals.messages, key, ...values );
	const $ = < T extends Element = HTMLElement >( selector: string ) =>
		area.querySelector< T >( selector );
	const list = $( '[data-zz-comments-list]' ) as HTMLOListElement;
	const respond = $( '[data-zz-comments-respond]' );
	const form = $< HTMLFormElement >( '[data-zz-comments-form]' );
	const cleanups: Array< () => void > = [];
	let lastActivity = Date.now();
	
	const seenMap = load< Record< string, number > >( SEEN, {} );
	const seen = config.highlightNew
		? ( seenMap[ String( config.post ) ] ?? 0 )
		: 0;

	const notice = ( message: string ) => {
		const box = $( '[data-zz-comments-notice]' );
		if ( box ) {
			box.textContent = message;
			box.hidden = ! message;
		}
	};

	const item = ( id: number ) =>
		area.querySelector< HTMLLIElement >( `[data-zz-comment="${ id }"]` );

	const isMine = ( li: HTMLElement ): boolean => {
		const id = li.dataset.zzComment ?? '';
		if ( mine( Date.now() )[ id ] ) {
			return true;
		}
		if (
			globals.user > 0 &&
			Number( li.dataset.zzUser ) === globals.user
		) {
			const written = Date.parse( li.dataset.zzDate ?? '' );
			return (
				config.editMinutes > 0 &&
				written + config.editMinutes * 60_000 > Date.now()
			);
		}
		return false;
	};

	 
	const actions = ( li: HTMLElement ): string[] => {
		const out: string[] = [];
		const owner = isMine( li ) || globals.moderator;
		if ( owner && ! li.classList.contains( 'is-deleted' ) ) {
			out.push( 'edit', 'delete' );
		}
		if ( globals.moderator ) {
			out.push(
				li.classList.contains( 'is-pending' ) ? 'approve' : 'hold'
			);
			if ( Number( li.dataset.zzDepth ) === 1 ) {
				out.push(
					li.classList.contains( 'is-pinned' ) ? 'unpin' : 'pin',
					li.classList.contains( 'is-closed' ) ? 'reopen' : 'close'
				);
			}
			out.push( 'spam', 'trash' );
		} else if ( config.reports && ! owner ) {
			out.push( 'report' );
		}
		return out;
	};

	 
	const decorate = ( root: ParentNode ) => {
		const votes = load< Record< string, number > >( VOTES, {} );
		const locale = document.documentElement.lang || 'it';
		root.querySelectorAll< HTMLLIElement >( '[data-zz-comment]' ).forEach(
			( li ) => {
				const id = li.dataset.zzComment ?? '';
				const own = li.querySelector< HTMLElement >(
					':scope > article [data-zz-menu]'
				);
				if ( own ) {
					own.hidden = actions( li ).length === 0;
				}
				const share = li.querySelector< HTMLElement >(
					':scope > article [data-zz-share]'
				);
				if ( share ) {
					share.hidden = config.share === false;
				}
				
				const badge = li.querySelector< HTMLElement >(
					':scope > article [data-zz-new]'
				);
				const fresh = seen > 0 && Number( id ) > seen && ! isMine( li );
				if ( badge && fresh ) {
					badge.hidden = false;
					li.classList.add( 'is-new' );
				}
				const content = li.querySelector< HTMLElement >(
					':scope > article [data-zz-comment-content]'
				);
				if (
					config.collapseLong &&
					content &&
					! content.dataset.zzLong &&
					content.scrollHeight > LONG
				) {
					content.dataset.zzLong = '1';
					content.classList.add( 'is-clamped' );
					const more = document.createElement( 'button' );
					more.type = 'button';
					more.className = 'zz-c-comments__readmore';
					more.dataset.zzReadmore = '';
					more.setAttribute( 'aria-expanded', 'false' );
					more.textContent = t( 'readMore' );
					content.after( more );
				}
				li.querySelectorAll< HTMLButtonElement >(
					':scope > article [data-zz-vote]'
				).forEach( ( button ) => {
					button.setAttribute(
						'aria-pressed',
						String(
							votes[ id ] === Number( button.dataset.zzVote )
						)
					);
					if ( ! config.guestVotes && ! globals.user ) {
						button.disabled = true;
						button.title = t( 'loginToVote' );
					}
				} );
				
				li.querySelectorAll< HTMLElement >(
					':scope > article [data-zz-attachment-remove]'
				).forEach(
					( button ) => ( button.hidden = ! globals.moderator )
				);
				const toggle = li.querySelector< HTMLElement >(
					':scope > [data-zz-comments-toggle]'
				);
				if ( toggle ) {
					toggle.hidden = false;
				}
				const time = li.querySelector< HTMLTimeElement >(
					':scope > article time'
				);
				const ago = time
					? relative( time.dateTime, Date.now(), locale )
					: '';
				if ( time && ago ) {
					time.textContent = ago;
				}
			}
		);
	};

	const highlight = ( li: HTMLElement ) => {
		li.classList.remove( 'is-highlight' );
		
		window.requestAnimationFrame( () =>
			li.classList.add( 'is-highlight' )
		);
	};

	 
	const collapse = ( li: HTMLElement, collapsed: boolean ) => {
		const toggle = li.querySelector< HTMLElement >(
			':scope > [data-zz-comments-toggle]'
		);
		if ( ! toggle ) {
			return;
		}
		li.classList.toggle( 'is-collapsed', collapsed );
		toggle.setAttribute( 'aria-expanded', String( ! collapsed ) );
		toggle
			.querySelector< HTMLElement >( '[data-zz-label-open]' )
			?.toggleAttribute( 'hidden', collapsed );
		toggle
			.querySelector< HTMLElement >( '[data-zz-label-closed]' )
			?.toggleAttribute( 'hidden', ! collapsed );
	};

	const label = ( n: number ) =>
		n === 0 ? t( 'paraNone' ) : t( n === 1 ? 'paraOne' : 'paraMany', n );

	 
	const paint = ( para: HTMLElement | null, n: number ) => {
		const button = para?.querySelector< HTMLButtonElement >(
			':scope > [data-zz-para-btn]'
		);
		if ( ! para || ! button ) {
			return;
		}
		para.dataset.zzCount = String( n );
		button.textContent = n > 0 ? String( n ) : '+';
		button.classList.toggle( 'has-comments', n > 0 );
		button.setAttribute( 'aria-label', label( n ) );
		button.title = label( n );
	};

	const ctx: AreaContext = {
		area,
		config,
		globals,
		fetcher,
		list,
		respond,
		form,
		home: respond
			? { parent: respond.parentElement, next: respond.nextSibling }
			: null,
		cleanups,
		searching: false,
		scroller: null,
		captcha: Promise.resolve( null ),
		t,
		notice,
		item,
		actions,
		decorate,
		highlight,
		paint,
	};

	let handlers: Handlers | undefined;
	 
	const withArea = (
		run: ( found: Handlers ) => void,
		failed?: () => void
	) =>
		withMore(
			( module ) => run( ( handlers ??= module.attach( ctx ) ) ),
			failed
		);
	const warm = () => withArea( () => undefined );
	INTENT.forEach( ( type ) =>
		area.addEventListener( type, warm, { once: true, passive: true } )
	);
	cleanups.push( () =>
		INTENT.forEach( ( type ) => area.removeEventListener( type, warm ) )
	);

	
	if ( config.loadMode === 'scroll' && 'IntersectionObserver' in window ) {
		const scroller = new IntersectionObserver(
			( entries ) => {
				if (
					entries.some( ( entry ) => entry.isIntersecting ) &&
					! ctx.searching &&
					config.page < config.pages
				) {
					withArea(
						( found ) =>
							void found.loadPage( config.page + 1, false )
					);
				}
			},
			{ rootMargin: '0px 0px 300px 0px' }
		);
		ctx.scroller = scroller;
		const wrap = $( '[data-zz-comments-more]' )?.closest< HTMLElement >(
			'p'
		);
		if ( wrap ) {
			scroller.observe( wrap );
		}
		cleanups.push( () => scroller.disconnect() );
	}

	
	const searchForm = $< HTMLFormElement >( '[data-zz-comments-search]' );
	const searchToggle = $( '[data-zz-search-toggle]' );
	if ( searchForm && searchToggle ) {
		searchToggle.hidden = false;
		searchForm.addEventListener( 'submit', ( event ) => {
			event.preventDefault();
			withArea( ( found ) => void found.search() );
		} );
	}

	
	if ( config.inline ) {
		let selected: Element | null = null;
		const onPara = ( event: MouseEvent ) => {
			const para = ( event.target as HTMLElement ).closest(
				'[data-zz-para-btn]'
			)?.parentElement;
			if ( para ) {
				withArea( ( found ) => void found.openPara( para ) );
			}
		};
		document
			.querySelectorAll< HTMLElement >( '[data-zz-para]' )
			.forEach( ( para ) => {
				if ( para.querySelector( ':scope > [data-zz-para-btn]' ) ) {
					return;
				}
				const button = document.createElement( 'button' );
				button.type = 'button';
				button.className = 'zz-c-comments__para-btn';
				button.dataset.zzParaBtn = '';
				para.append( button );
				paint( para, Number( para.dataset.zzCount ?? 0 ) );
			} );
		
		const onSelect = () => {
			selected?.classList.remove( 'is-selected' );
			const selection = document.getSelection();
			const node =
				selection && ! selection.isCollapsed
					? selection.anchorNode
					: null;
			selected =
				( node instanceof Element ? node : node?.parentElement )
					?.closest( '[data-zz-para]' )
					?.querySelector( '[data-zz-para-btn]' ) ?? null;
			selected?.classList.add( 'is-selected' );
		};
		document.addEventListener( 'click', onPara );
		document.addEventListener( 'selectionchange', onSelect );
		cleanups.push( () => {
			document.removeEventListener( 'click', onPara );
			document.removeEventListener( 'selectionchange', onSelect );
		} );
	}

	if ( config.live && typeof document.visibilityState === 'string' ) {
		const timer = window.setInterval( () => {
			if (
				document.visibilityState === 'visible' &&
				Date.now() - lastActivity < LIVE_IDLE
			) {
				withArea( ( found ) => void found.showNews() );
			}
		}, LIVE_EVERY );
		cleanups.push( () => window.clearInterval( timer ) );
	}

	

	const onClick = ( event: MouseEvent ) => {
		lastActivity = Date.now();
		const target = event.target as HTMLElement;
		
		const readMore = target.closest< HTMLElement >( '[data-zz-readmore]' );
		if ( readMore ) {
			const content = readMore.previousElementSibling;
			const expanded = ! content?.classList.toggle( 'is-clamped' );
			readMore.setAttribute( 'aria-expanded', String( expanded ) );
			readMore.textContent = t( expanded ? 'readLess' : 'readMore' );
			return;
		}
		const li = target.closest< HTMLLIElement >( '[data-zz-comment]' );
		if ( li && target.closest( '[data-zz-comments-toggle]' ) ) {
			collapse( li, ! li.classList.contains( 'is-collapsed' ) );
			return;
		}
		
		const goto = target.closest< HTMLElement >( '[data-zz-goto-para]' );
		const para = goto
			? document.querySelector< HTMLElement >(
					`[data-zz-para="${ goto.dataset.zzGotoPara }"]`
				)
			: null;
		if ( para ) {
			event.preventDefault();
			para.scrollIntoView( { block: 'center' } );
			para.classList.add( 'is-flash' );
			window.setTimeout(
				() => para.classList.remove( 'is-flash' ),
				2200
			);
			return;
		}
		
		const link = loadMore.value
			? null
			: target.closest< HTMLAnchorElement >(
					respond ? `${ LINKS }, a[data-zz-reply]` : LINKS
				);
		if ( link ) {
			event.preventDefault();
		}
		withArea(
			( found ) => found.click( event ),
			() => {
				if ( link ) {
					window.location.assign( link.href );
				}
			}
		);
	};

	const onKey = ( event: KeyboardEvent ) => {
		lastActivity = Date.now();
		handlers?.key( event );
	};

	area.addEventListener( 'click', onClick );
	area.addEventListener( 'keydown', onKey );
	cleanups.push( () => {
		area.removeEventListener( 'click', onClick );
		area.removeEventListener( 'keydown', onKey );
	} );

	if ( form ) {
		
		if ( form.querySelector( CAPTCHA ) ) {
			const ready = ( module: Captcha ) => {
				module.initCaptcha( form );
				return module;
			};
			ctx.captcha = loadCaptcha.value
				? Promise.resolve( ready( loadCaptcha.value ) )
				: loadCaptcha().then( ready, () => null );
		}
		const submit = ( event: Event ) => {
			event.preventDefault();
			
			withArea(
				( found ) => void found.submit(),
				() => HTMLFormElement.prototype.submit.call( form )
			);
		};
		form.addEventListener( 'submit', submit );
		
		form.addEventListener(
			'focusin',
			() => {
				const stamp = form.querySelector< HTMLInputElement >(
					'input[name="blubiq_ts"]'
				);
				const proof = form.querySelector< HTMLInputElement >(
					'input[name="blubiq_js"]'
				);
				if ( stamp && proof ) {
					proof.value = stamp.value.split( '' ).reverse().join( '' );
				}
			},
			{ once: true }
		);
		const toolbar = form.querySelector< HTMLElement >(
			'[data-zz-comments-toolbar]'
		);
		if ( toolbar ) {
			toolbar.hidden = false;
		}
		cleanups.push( () => form.removeEventListener( 'submit', submit ) );
	}

	
	const follow = $( '[data-zz-comments-follow]' );
	const followForm = $< HTMLFormElement >( '[data-zz-follow-form]' );
	if ( follow && followForm ) {
		follow.hidden = false;
		followForm.addEventListener( 'submit', ( event ) => {
			event.preventDefault();
			withArea( ( found ) => void found.follow( followForm ) );
		} );
	}

	
	const params = new URLSearchParams( window.location.search );
	const outcome =
		params.get( 'blubiq-comments' ) ??
		params.get( oldName( 'blubiq-comments' ) );
	
	if (
		outcome ||
		params.has( 'blubiq-social' ) ||
		params.has( oldName( 'blubiq-social' ) )
	) {
		if ( outcome ) {
			notice(
				{
					subscribed: t( 'subscribed' ),
					unsubscribed: t( 'unsubscribed' ),
				}[ outcome ] ?? t( 'invalidLink' )
			);
		}
		params.delete( 'blubiq-comments' );
		params.delete( 'blubiq-social' );
		params.delete( oldName( 'blubiq-comments' ) );
		params.delete( oldName( 'blubiq-social' ) );
		const search = params.toString();
		window.history.replaceState(
			window.history.state,
			'',
			window.location.pathname +
				( search ? `?${ search }` : '' ) +
				window.location.hash
		);
	}

	decorate( area );

	
	if ( config.repliesCollapsed ) {
		list.querySelectorAll< HTMLElement >(
			':scope > [data-zz-comment]'
		).forEach( ( li ) => collapse( li, true ) );
	}

	
	if ( config.highlightNew ) {
		const since = $( '[data-zz-comments-since]' );
		const fresh = area.querySelectorAll( '.is-new' ).length;
		if ( since && fresh ) {
			since.textContent = t(
				fresh === 1 ? 'sinceOne' : 'sinceMany',
				fresh
			);
			since.hidden = false;
		}
		save( SEEN, rememberSeen( seenMap, config.post, config.latest ) );
	}

	
	const bubble = $( '[data-zz-comments-bubble]' );
	if ( bubble && 'IntersectionObserver' in window ) {
		const watcher = new IntersectionObserver( ( [ entry ] ) => {
			bubble.hidden =
				entry.isIntersecting || entry.boundingClientRect.top < 0;
		} );
		watcher.observe( area );
		cleanups.push( () => watcher.disconnect() );
	}

	
	const wanted = /^#comment-(\d+)$/.exec( window.location.hash );
	if ( wanted ) {
		const id = Number( wanted[ 1 ] );
		const present = item( id );
		if ( present ) {
			
			const up = ( node: HTMLElement ) =>
				node.parentElement?.closest< HTMLElement >(
					'[data-zz-comment]'
				);
			let root: HTMLElement = present;
			for ( let next = up( root ); next; next = up( next ) ) {
				root = next;
			}
			collapse( root, false );
			highlight( present );
		} else {
			withArea( ( found ) => found.loadComment( id ) );
		}
	}

	
	if ( loadMore.value ) {
		warm();
	}

	return () => cleanups.forEach( ( cleanup ) => cleanup() );
}









export function initRating(
	box: HTMLElement,
	globals: Globals = legacyGlobal< typeof window.blubiqComments >(
		window,
		'blubiqComments'
	) ?? {
		user: 0,
		moderator: false,
		messages: {},
	},
	fetcher: typeof fetch = ( ...args ) => window.fetch( ...args )
): void {
	const post = Number( box.dataset.zzRating );
	if ( ! post || ! box.dataset.zzRest ) {
		return;
	}
	const stars = Array.from(
		box.querySelectorAll< HTMLButtonElement >( '[data-zz-rate]' )
	);
	const show = ( value: number, average: number ) => {
		const filled = value || Math.round( average );
		stars.forEach( ( star, index ) => {
			star.classList.toggle( 'is-filled', index < filled );
			star.setAttribute( 'aria-checked', String( index + 1 === value ) );
			star.tabIndex = index === Math.max( 0, value - 1 ) ? 0 : -1;
		} );
		box.classList.toggle( 'is-rated', value > 0 );
	};
	show(
		load< Record< string, number > >( RATINGS, {} )[ String( post ) ] ?? 0,
		stars.filter( ( star ) => star.classList.contains( 'is-filled' ) )
			.length
	);

	const warm = () => void loadMore().catch( () => undefined );
	INTENT.forEach( ( type ) =>
		box.addEventListener( type, warm, { once: true, passive: true } )
	);
	box.addEventListener( 'click', ( event ) => {
		const star = ( event.target as HTMLElement ).closest< HTMLElement >(
			'[data-zz-rate]'
		);
		if ( star ) {
			withMore(
				( module ) =>
					void module.rate(
						box,
						post,
						Number( star.dataset.zzRate ),
						globals,
						fetcher,
						show
					)
			);
		}
	} );

	box.addEventListener( 'keydown', ( event ) => {
		const index = stars.indexOf( event.target as HTMLButtonElement );
		const step = (
			{
				ArrowRight: 1,
				ArrowUp: 1,
				ArrowLeft: -1,
				ArrowDown: -1,
			} as Record< string, number >
		 )[ event.key ];
		if ( index < 0 || ! step ) {
			return;
		}
		event.preventDefault();
		const next =
			stars[ Math.min( stars.length - 1, Math.max( 0, index + step ) ) ];
		stars.forEach( ( star ) => ( star.tabIndex = star === next ? 0 : -1 ) );
		next.focus();
	} );
}

 
export function initAll( root: ParentNode = document ): void {
	root.querySelectorAll< HTMLElement >( '[data-zz-comments]' ).forEach(
		( area ) => {
			if ( ! area.dataset.zzCommentsReady ) {
				area.dataset.zzCommentsReady = '1';
				initArea( area );
			}
		}
	);
	root.querySelectorAll< HTMLElement >( '[data-zz-rating]' ).forEach(
		( box ) => {
			if ( ! box.dataset.zzRatingReady ) {
				box.dataset.zzRatingReady = '1';
				initRating( box );
			}
		}
	);
}

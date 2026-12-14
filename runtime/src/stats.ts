























import { legacyGlobal } from './legacy';

 
export type StatsEvent = [ string, string, string, number, string ];

export interface StatsConfig {
	u: string;
	p?: number;
	d?: number;
	x?: StatsEvent[];
	h?: number;
	q?: number;
	r?: number;
	n?: string;
	i?: number;
}

 
export type HeatCell = [ string, number, number, number ];

 
export interface Campaign {
	m?: { s?: string; m?: string; c?: string };
	g?: number;
}

declare global {
	interface Window {
		blubiqStats?: StatsConfig;
	}
	interface Navigator {
		globalPrivacyControl?: boolean;
	}
	interface Window {
		wp_has_consent?: ( category: string ) => boolean;
	}
	interface Document {
		prerendering?: boolean;
	}
}

 
const FILES =
	/\.(pdf|zip|rar|7z|gz|docx?|xlsx?|pptx?|odt|ods|odp|csv|txt|rtf|epub|mp3|wav|mp4|mov|avi|jpe?g|png|gif|webp|svg)$/i;

 
const WHATSAPP =
	/^(whatsapp:|https?:\/\/(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com|web\.whatsapp\.com)\/)/i;

 
const SECTIONS = '[data-zz-type="page"] > [data-zz-id]';

 
const DWELL = 1000;

 
export const GRID = 40;

 
const MAX_BODY = 4000;

 
const INTERACTIVE =
	'a[href],button,input,select,textarea,label,summary,video,audio,iframe,[role=button],[role=link],[role=tab],[role=menuitem],[onclick],[tabindex],[contenteditable],[data-zz-event]';










export function heatCell(
	x: number,
	y: number,
	rect: { width: number; height: number }
): [ number, number ] {
	const at = ( value: number, size: number ) =>
		size > 0
			? Math.max(
					0,
					Math.min( GRID - 1, Math.floor( ( value / size ) * GRID ) )
				)
			: 0;
	return [ at( x, rect.width ), at( y, rect.height ) ];
}






export function isRage( recent: Array< [ number, number, number ] > ): boolean {
	const last = recent[ recent.length - 1 ];
	if ( ! last ) {
		return false;
	}
	return (
		recent.filter(
			( [ time, x, y ] ) =>
				last[ 0 ] - time <= 1000 &&
				Math.abs( last[ 1 ] - x ) <= 30 &&
				Math.abs( last[ 2 ] - y ) <= 30
		).length >= 3
	);
}







export function inpOf( durations: number[] ): number {
	if ( ! durations.length ) {
		return -1;
	}
	const sorted = [ ...durations ].sort( ( a, b ) => b - a );
	return Math.round(
		sorted[
			Math.min( sorted.length - 1, Math.floor( sorted.length / 50 ) )
		]
	);
}

 
const RETURN_KEY = 'blubiq_v';









export const abVersions = ( cookie: string ): string =>
	( cookie.match( /\b(?:blubiq|zz)_ab_\d+=[AB]\b/g ) ?? [] )
		.join( '.' )
		.replace( /(?:blubiq|zz)_ab_|=/g, '' );

 
const RETURN_DAYS = 395;







export function statsConsent( win: Window ): boolean {
	const match = win.document.cookie.match(
		/(?:^|;\s*)(?:blubiq|zz)_consent=([^;]+)/
	);
	if ( match ) {
		try {
			const parts = decodeURIComponent( match[ 1 ] ).split( '~' );
			if ( parts[ 0 ] === '1' && ( parts[ 4 ] ?? '' ).includes( 's' ) ) {
				return true;
			}
		} catch {}
	}
	try {
		return win.wp_has_consent?.( 'statistics' ) === true;
	} catch {
		return false;
	}
}










export function returnId( win: Window, mode: number, now: number ): string {
	try {
		const store = win.localStorage;
		if ( mode !== 2 && ! ( mode === 1 && statsConsent( win ) ) ) {
			store.removeItem( RETURN_KEY );
			return '';
		}
		const [ id, born ] = (
			store.getItem( RETURN_KEY ) ??
			store.getItem( 'zz_v' ) ??
			''
		).split( '.' );
		if (
			/^[a-f0-9]{32}$/.test( id ?? '' ) &&
			now - Number( born ) < RETURN_DAYS * 86400000
		) {
			return id;
		}
		const bytes = new Uint8Array( 16 );
		win.crypto.getRandomValues( bytes );
		const fresh = Array.from( bytes, ( b ) =>
			b.toString( 16 ).padStart( 2, '0' )
		).join( '' );
		store.setItem( RETURN_KEY, `${ fresh }.${ now }` );
		return fresh;
	} catch {
		return '';
	}
}







export function fit( data: Record< string, unknown > ): string {
	let body = JSON.stringify( data );
	while ( body.length > MAX_BODY && data.h ) {
		const heat = data.h as { c: HeatCell[] };
		if ( heat.c.length > 1 ) {
			heat.c.splice( Math.ceil( heat.c.length / 2 ) );
		} else {
			delete data.h;
		}
		body = JSON.stringify( data );
	}
	const events = data.x as StatsEvent[] | undefined;
	while ( body.length > MAX_BODY && events?.length ) {
		events.pop();
		body = JSON.stringify( data );
	}
	return body;
}







export function campaign( search: string ): Campaign {
	const params = new URLSearchParams( search );
	const out: Campaign = {};
	const m: NonNullable< Campaign[ 'm' ] > = {};
	for ( const [ key, name ] of [
		[ 's', 'utm_source' ],
		[ 'm', 'utm_medium' ],
		[ 'c', 'utm_campaign' ],
	] as const ) {
		const value = params.get( name );
		if ( value ) {
			m[ key ] = value.slice( 0, 100 );
		}
	}
	if ( Object.keys( m ).length ) {
		out.m = m;
	}
	if (
		[ 'gclid', 'gbraid', 'wbraid', 'fbclid', 'msclkid' ].some( ( p ) =>
			params.has( p )
		)
	) {
		out.g = 1;
	}
	return out;
}







export function referrerHost( referrer: string, host: string ): string {
	try {
		const from = new URL( referrer ).hostname;
		return from && from !== host ? from : '';
	} catch {
		return '';
	}
}






export function sectionOf( el: Element ): string {
	for ( let node: Element | null = el; node; node = node.parentElement ) {
		const parent = node.parentElement;
		if ( parent?.getAttribute( 'data-zz-type' ) === 'page' ) {
			return node.getAttribute( 'data-zz-id' ) ?? '';
		}
	}
	return '';
}










export function classify(
	el: Element,
	host: string
): [ string, string ] | null {
	const custom = el
		.closest( '[data-zz-event]' )
		?.getAttribute( 'data-zz-event' );
	if ( custom ) {
		return [ custom, '' ];
	}
	
	const link = el
		.closest( 'a[data-zz-link]' )
		?.getAttribute( 'data-zz-link' );
	if ( link ) {
		return [ 'affiliate', link.slice( 0, 100 ) ];
	}
	const href = el.getAttribute( 'href' )?.trim() ?? '';
	if ( /^tel:/i.test( href ) ) {
		return [ 'call', href.slice( 4 ) ];
	}
	if ( /^mailto:/i.test( href ) ) {
		return [ 'email', href.slice( 7 ).split( '?' )[ 0 ] ];
	}
	if ( WHATSAPP.test( href ) ) {
		return [ 'whatsapp', '' ];
	}
	if ( href && el.tagName === 'A' ) {
		try {
			const url = new URL( href, `https://${ host }/` );
			if ( FILES.test( url.pathname ) ) {
				return [ 'download', url.pathname.split( '/' ).pop() ?? '' ];
			}
			if ( /^https?:$/.test( url.protocol ) && url.hostname !== host ) {
				return [ 'outbound', url.hostname ];
			}
		} catch {}
	}
	if ( el.closest( '.zz-button, [data-zz-type="button"]' ) ) {
		return [ 'cta', ( el.textContent ?? '' ).trim().slice( 0, 60 ) ];
	}
	return null;
}







export function initStats( win: Window ): ( () => void ) | null {
	const config = legacyGlobal< typeof window.blubiqStats >(
		win,
		'blubiqStats'
	);
	const nav = win.navigator;
	if (
		! config?.u ||
		( config.d &&
			( nav.doNotTrack === '1' || nav.globalPrivacyControl === true ) )
	) {
		return null;
	}
	const doc = win.document;
	const host = win.location.hostname;
	
	const base = {
		u: win.location.pathname,
		p: config.p ?? 0,
		...( config.i && statsConsent( win ) ? { c: 1 } : {} ),
	};

	let engaged = 0;
	let visibleSince = doc.visibilityState === 'visible' ? Date.now() : 0;
	let depth = 0;
	let sentDepth = 0;
	let seen: string[] = [];
	let clicks: Record< string, number > = {};
	let events: StatsEvent[] = [];
	let heat: HeatCell[] = [];
	const vitals = { lcp: -1, inp: -1, cls: -1, ttfb: -1 };
	let sentVitals = '';

	const send = ( data: Record< string, unknown > ) => {
		const body = fit( data );
		if ( ! nav.sendBeacon?.( config.u, body ) ) {
			win.fetch?.( config.u, {
				method: 'POST',
				body,
				keepalive: true,
				credentials: 'omit',
			} ).catch( () => {} );
		}
	};

	const view = () => {
		const lang = nav.language;
		let zone = '';
		try {
			zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
		} catch {}
		const person = config.r ? returnId( win, config.r, Date.now() ) : '';
		const ab = abVersions( doc.cookie );
		send( {
			...base,
			v: 1,
			...( person ? { i: person } : {} ),
			...( ab ? { ab } : {} ),
			r: referrerHost( doc.referrer, host ),
			w: win.innerWidth,
			l: lang,
			...( config.n ? { n: config.n } : {} ),
			z: zone,
			...campaign( win.location.search ),
			...( config.x?.length ? { x: config.x } : {} ),
		} );
	};

	const measure = () => {
		const height = doc.documentElement.scrollHeight;
		const bottom = win.scrollY + win.innerHeight;
		depth = Math.max(
			depth,
			height > 0
				? Math.min( 100, Math.round( ( bottom / height ) * 100 ) )
				: 100
		);
	};

	const flush = () => {
		if ( visibleSince ) {
			engaged += Date.now() - visibleSince;
			visibleSince = doc.visibilityState === 'visible' ? Date.now() : 0;
		}
		measure();
		const seconds = Math.round( engaged / 1000 );
		const data: Record< string, unknown > = { ...base };
		if ( seconds ) {
			data.a = seconds;
		}
		if ( depth > sentDepth ) {
			data.y = depth;
		}
		if ( seen.length ) {
			data.s = seen;
		}
		if ( Object.keys( clicks ).length ) {
			data.k = clicks;
		}
		if ( events.length ) {
			data.x = events;
		}
		if ( heat.length ) {
			data.h = { w: win.innerWidth, c: heat };
		}
		const measured = [
			vitals.lcp,
			vitals.inp,
			vitals.cls < 0 ? -1 : Math.round( vitals.cls * 1000 ),
			vitals.ttfb,
		];
		if ( config.q && measured.some( ( v ) => v >= 0 ) ) {
			const key = measured.join();
			if ( key !== sentVitals ) {
				data.q = measured;
				sentVitals = key;
			}
		}
		if ( Object.keys( data ).length === Object.keys( base ).length ) {
			return;
		}
		send( data );
		engaged -= seconds * 1000;
		sentDepth = depth;
		seen = [];
		clicks = {};
		events = [];
		heat = [];
	};

	const add = ( event: StatsEvent ) => {
		if ( events.length < 50 ) {
			events.push( event );
		}
	};

	const node = ( el: Element | null ) =>
		el?.closest( '[data-zz-id]' )?.getAttribute( 'data-zz-id' ) ?? '';

	
	const recent: Array< [ number, number, number ] > = [];
	let watching = false;
	const addHeat = (
		section: Element,
		x: number,
		y: number,
		kind: number
	) => {
		const id = section.getAttribute( 'data-zz-id' );
		if ( id && heat.length < 60 ) {
			heat.push( [
				id,
				...heatCell( x, y, section.getBoundingClientRect() ),
				kind,
			] );
		}
	};
	const onHeat = ( event: MouseEvent ) => {
		const target = event.target as Element | null;
		
		const section = event.detail ? target?.closest?.( SECTIONS ) : null;
		if ( ! target || ! section ) {
			return;
		}
		const box = section.getBoundingClientRect();
		const x = event.clientX - box.left;
		const y = event.clientY - box.top;
		const now = Date.now();
		recent.push( [ now, event.pageX, event.pageY ] );
		while ( recent.length > 6 ) {
			recent.shift();
		}
		
		const rage = isRage( recent ) && ! isRage( recent.slice( 0, -1 ) );
		const sectionId = section.getAttribute( 'data-zz-id' ) ?? '';
		if ( rage ) {
			add( [ 'rage', node( target ), sectionId, 0, '' ] );
		}
		const Mutations = ( win as Window & typeof globalThis )
			.MutationObserver;
		if (
			rage ||
			target.closest( INTERACTIVE ) ||
			watching ||
			! Mutations
		) {
			addHeat( section, x, y, rage ? 1 : 0 );
			return;
		}
		
		
		
		watching = true;
		let changed = false;
		const scroll = win.scrollY;
		const href = win.location.href;
		const observer = new Mutations( () => {
			changed = true;
		} );
		observer.observe( doc.body, {
			childList: true,
			subtree: true,
			attributes: true,
			characterData: true,
		} );
		win.setTimeout( () => {
			observer.disconnect();
			watching = false;
			const dead =
				! changed &&
				win.scrollY === scroll &&
				win.location.href === href &&
				! win.getSelection?.()?.toString();
			if ( dead ) {
				add( [ 'dead', node( target ), sectionId, 0, '' ] );
			}
			addHeat( section, x, y, dead ? 2 : 0 );
		}, 1000 );
	};
	if ( config.h ) {
		doc.addEventListener( 'click', onHeat, {
			capture: true,
			passive: true,
		} );
	}

	doc.addEventListener(
		'click',
		( event ) => {
			const el = ( event.target as Element | null )?.closest?.(
				'a[href], button, [data-zz-event]'
			);
			if ( ! el ) {
				return;
			}
			const section = sectionOf( el );
			if ( section ) {
				clicks[ section ] = ( clicks[ section ] ?? 0 ) + 1;
			}
			const found = classify( el, host );
			if ( found ) {
				add( [ found[ 0 ], node( el ), section, 0, found[ 1 ] ] );
			}
		},
		{ capture: true, passive: true }
	);
	doc.addEventListener( 'zz:form-success', ( event ) => {
		const form = event.target as Element;
		add( [
			'form',
			node( form ),
			sectionOf( form ),
			0,
			form.getAttribute?.( 'data-zz-label' ) ?? '',
		] );
	} );
	doc.addEventListener( 'zz:cart-added', ( event ) => {
		const detail = ( event as CustomEvent ).detail ?? {};
		add( [
			'cart',
			'',
			'',
			Number( detail.quantity ) || 1,
			String( detail.productId ?? '' ),
		] );
	} );
	doc.addEventListener( 'zz:popup-open', ( event ) => {
		const dialog = event.target as Element;
		add( [
			'popup',
			'',
			'',
			0,
			dialog.getAttribute?.( 'aria-label' ) ?? '',
		] );
	} );

	let ticking = false;
	win.addEventListener(
		'scroll',
		() => {
			if ( ! ticking ) {
				ticking = true;
				win.requestAnimationFrame( () => {
					ticking = false;
					measure();
				} );
			}
		},
		{ passive: true }
	);

	const Observer = ( win as Window & typeof globalThis ).IntersectionObserver;
	if ( Observer ) {
		const timers = new Map< Element, number >();
		const observer = new Observer(
			( entries ) => {
				for ( const entry of entries ) {
					const id = entry.target.getAttribute( 'data-zz-id' ) ?? '';
					const visible =
						entry.intersectionRatio >= 0.5 ||
						entry.intersectionRect.height >= win.innerHeight * 0.5;
					if ( visible && ! timers.has( entry.target ) ) {
						timers.set(
							entry.target,
							win.setTimeout( () => {
								seen.push( id );
								observer.unobserve( entry.target );
							}, DWELL )
						);
					} else if ( ! visible ) {
						win.clearTimeout( timers.get( entry.target ) );
						timers.delete( entry.target );
					}
				}
			},
			{ threshold: [ 0, 0.25, 0.5, 0.75, 1 ] }
		);
		doc.querySelectorAll( SECTIONS ).forEach( ( el ) => {
			if ( el.getAttribute( 'data-zz-id' ) ) {
				observer.observe( el );
			}
		} );
	}

	
	const Perf = ( win as Window & typeof globalThis ).PerformanceObserver;
	if ( config.q && Perf ) {
		const watch = (
			type: string,
			cb: ( entries: PerformanceEntry[] ) => void,
			extra: Record< string, unknown > = {}
		) => {
			try {
				new Perf( ( list ) => cb( list.getEntries() ) ).observe( {
					type,
					buffered: true,
					...extra,
				} as PerformanceObserverInit );
			} catch {}
		};
		watch( 'largest-contentful-paint', ( entries ) => {
			const last = entries[ entries.length - 1 ];
			if ( last ) {
				vitals.lcp = Math.round( last.startTime );
			}
		} );
		
		let windowValue = 0;
		let windowStart = 0;
		let windowLast = 0;
		
		if ( Perf.supportedEntryTypes?.includes( 'layout-shift' ) ) {
			vitals.cls = 0;
		}
		watch( 'layout-shift', ( entries ) => {
			for ( const entry of entries as Array<
				PerformanceEntry & { value: number; hadRecentInput: boolean }
			> ) {
				if ( entry.hadRecentInput ) {
					continue;
				}
				if (
					windowValue &&
					entry.startTime - windowLast < 1000 &&
					entry.startTime - windowStart < 5000
				) {
					windowValue += entry.value;
				} else {
					windowValue = entry.value;
					windowStart = entry.startTime;
				}
				windowLast = entry.startTime;
				vitals.cls = Math.max( vitals.cls, windowValue );
			}
		} );
		const interactions = new Map< number, number >();
		watch(
			'event',
			( entries ) => {
				for ( const entry of entries as Array<
					PerformanceEntry & { interactionId?: number }
				> ) {
					if ( entry.interactionId ) {
						interactions.set(
							entry.interactionId,
							Math.max(
								interactions.get( entry.interactionId ) ?? 0,
								entry.duration
							)
						);
					}
				}
				vitals.inp = inpOf( [ ...interactions.values() ] );
			},
			{ durationThreshold: 16 }
		);
		const navigation = win.performance?.getEntriesByType?.(
			'navigation'
		)[ 0 ] as PerformanceNavigationTiming | undefined;
		if ( navigation && navigation.responseStart > 0 ) {
			vitals.ttfb = Math.round( navigation.responseStart );
		}
	}

	doc.addEventListener( 'visibilitychange', () => {
		if ( doc.visibilityState === 'hidden' ) {
			flush();
		} else {
			visibleSince = Date.now();
		}
	} );
	win.addEventListener( 'pagehide', flush );
	
	win.addEventListener( 'pageshow', ( event ) => {
		if ( event.persisted ) {
			visibleSince = Date.now();
			view();
		}
	} );

	const start = () => {
		const ready = () =>
			(
				win.requestIdleCallback ??
				( ( cb: () => void ) => win.setTimeout( cb, 1 ) )
			)( view, {
				timeout: 2000,
			} );
		if ( doc.readyState === 'complete' ) {
			ready();
		} else {
			win.addEventListener( 'load', ready, { once: true } );
		}
	};
	if ( doc.prerendering ) {
		doc.addEventListener( 'prerenderingchange', start, { once: true } );
	} else {
		start();
	}
	return flush;
}

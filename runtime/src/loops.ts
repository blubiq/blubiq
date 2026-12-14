











import { oldName } from './legacy';

export interface LoopsConfig {
	root: string;
	text: { loaded: string; results: string; error: string; loading: string };
}

interface LoopResponse {
	html: string;
	css: string;
	filters: Record< string, string >;
	page: number;
	pages: number;
	total: number;
	count: number;
}

const SUFFIXES = [ '-min', '-max', '-from', '-to' ];

 
const bare = ( name: string ) => name.replace( /\[\]$/, '' );

 
export function filterForms(
	doc: Document,
	loopId: string
): HTMLFormElement[] {
	return Array.from(
		doc.querySelectorAll< HTMLFormElement >( 'form[data-zz-loop-filter]' )
	).filter( ( form ) => form.dataset.zzLoopFilter === loopId );
}

 
export function ownNames( forms: HTMLFormElement[] ): string[] {
	const names: string[] = [];
	for ( const form of forms ) {
		const param = form.dataset.zzFilterParam ?? '';
		if ( param ) {
			names.push( param, ...SUFFIXES.map( ( end ) => param + end ) );
		}
	}
	return names;
}







export function filterParams( forms: HTMLFormElement[] ): URLSearchParams {
	const values = new Map< string, string[] >();
	for ( const form of forms ) {
		const own = new Set( ownNames( [ form ] ) );
		for ( const [ name, value ] of new FormData( form ) ) {
			const key = bare( name );
			const text = String( value ).trim();
			if ( ! own.has( key ) || ! text ) {
				continue;
			}
			values.set( key, [ ...( values.get( key ) ?? [] ), text ] );
		}
	}
	const params = new URLSearchParams();
	[ ...values.keys() ].sort().forEach( ( key ) => {
		params.set( key, values.get( key )!.join( ',' ) );
	} );
	return params;
}











export function loopUrl(
	href: string,
	loopId: string,
	names: string[],
	params: URLSearchParams,
	page = 1
): string {
	const url = new URL( href );
	for ( const key of [ ...url.searchParams.keys() ] ) {
		if (
			names.includes( bare( key ) ) ||
			key === `blubiq-p-${ loopId }` ||
			key === oldName( `blubiq-p-${ loopId }` )
		) {
			url.searchParams.delete( key );
		}
	}
	params.forEach( ( value, key ) => url.searchParams.set( key, value ) );
	if ( page > 1 ) {
		url.searchParams.set( `blubiq-p-${ loopId }`, String( page ) );
	}
	return url.toString();
}

 
export function paramsOf(
	href: string,
	loopId: string,
	names: string[]
): { params: URLSearchParams; page: number } {
	const url = new URL( href );
	const params = new URLSearchParams();
	url.searchParams.forEach( ( value, key ) => {
		if ( names.includes( bare( key ) ) ) {
			params.append( bare( key ), value );
		}
	} );
	const page = Math.max(
		1,
		parseInt(
			url.searchParams.get( `blubiq-p-${ loopId }` ) ??
				url.searchParams.get( oldName( `blubiq-p-${ loopId }` ) ) ??
				'1',
			10
		) || 1
	);
	return { params, page };
}

 
export const archivePath = ( path: string ) =>
	path.replace( /\/page\/\d+\/?$/, '/' );










export function archiveUrl(
	href: string,
	names: string[],
	params: URLSearchParams,
	page = 1
): string {
	const url = new URL( loopUrl( href, '', names, params ) );
	url.pathname = archivePath( url.pathname );
	if ( url.searchParams.has( 'paged' ) ) {
		url.searchParams.delete( 'paged' );
		if ( page > 1 ) {
			url.searchParams.set( 'paged', String( page ) );
		}
	} else if ( page > 1 ) {
		url.pathname = url.pathname.replace( /\/?$/, `/page/${ page }/` );
	}
	return url.toString();
}

 
export function archivePage( href: string ): number {
	const url = new URL( href );
	const match = /\/page\/(\d+)\/?$/.exec( url.pathname );
	return Math.max(
		1,
		parseInt(
			match?.[ 1 ] ?? url.searchParams.get( 'paged' ) ?? '1',
			10
		) || 1
	);
}

 
export function restUrl(
	root: string,
	loop: HTMLElement,
	params: URLSearchParams,
	page: number,
	path: string
): string {
	const query = new URLSearchParams( params );
	const archive = loop.dataset.zzLoopArchive;
	query.set( 'page', String( page ) );
	query.set( 'path', archive ? archivePath( path ) : path );
	const context = loop.dataset.zzLoopContext;
	if ( context ) {
		query.set( 'ctx', context );
	}
	if ( archive ) {
		query.set( 'arc', archive );
	}
	return `${ root }${ loop.dataset.zzLoopPost }/${ loop.dataset.zzLoop }?${ query }`;
}

 
export const archiveLoop = ( loop: HTMLElement ) =>
	loop.dataset.zzLoopSource === 'current' && !! loop.dataset.zzLoopArchive;

 
export const wholePage = ( loop: HTMLElement ) =>
	( loop.dataset.zzLoopSource === 'current' && ! archiveLoop( loop ) ) ||
	loop.hasAttribute( 'data-zz-loop-user' );










export function swapLoop(
	loop: HTMLElement,
	fresh: HTMLElement,
	append: boolean
): HTMLElement[] {
	const items = loop.querySelector< HTMLElement >( '[data-zz-loop-items]' );
	const next = fresh.querySelector< HTMLElement >( '[data-zz-loop-items]' );
	if ( ! items || ! next ) {
		return [];
	}
	const added = Array.from( next.children ) as HTMLElement[];
	if ( append ) {
		items.append( ...added );
	} else {
		items.replaceChildren( ...added );
	}
	for ( const part of [ '[data-zz-loop-empty]', '[data-zz-loop-nav]' ] ) {
		loop.querySelector( `:scope > ${ part }` )?.remove();
	}
	let after: Element = items;
	for ( const part of [ '[data-zz-loop-empty]', '[data-zz-loop-nav]' ] ) {
		const el = fresh.querySelector( `:scope > ${ part }` );
		if ( el ) {
			after.after( el );
			after = el;
		}
	}
	for ( const name of [
		'zzLoopPage',
		'zzLoopPages',
		'zzLoopTotal',
	] as const ) {
		const value = fresh.dataset[ name ];
		if ( value !== undefined ) {
			loop.dataset[ name ] = value;
		}
	}
	return added;
}









export function syncFilter(
	el: Element,
	html: string,
	focus: Element | null
): Element {
	const template = el.ownerDocument.createElement( 'template' );
	template.innerHTML = html;
	const fresh = template.content.firstElementChild;
	if ( ! fresh ) {
		return el;
	}
	if ( focus && el.contains( focus ) ) {
		fresh
			.querySelectorAll< HTMLElement >( '[data-zz-count]' )
			.forEach( ( count ) => {
				const old = Array.from(
					el.querySelectorAll< HTMLElement >( '[data-zz-count]' )
				).find(
					( one ) => one.dataset.zzCount === count.dataset.zzCount
				);
				if ( old ) {
					old.innerHTML = count.innerHTML;
				}
			} );
		return el;
	}
	el.replaceWith( fresh );
	return fresh;
}

interface Runtime {
	mount: ( root?: ParentNode ) => void;
	unmount: ( root?: ParentNode ) => void;
}







export function startLoops( win: Window, config: LoopsConfig ): () => void {
	const doc = win.document;
	const runtime = () => ( win as Window & { blubiq?: Runtime } ).blubiq;
	const observers: IntersectionObserver[] = [];
	const busy = new Set< string >();
	const find = ( id: string ) =>
		doc.querySelector< HTMLElement >(
			`[data-zz-loop="${ CSS.escape( id ) }"]`
		);

	const announce = ( loop: HTMLElement, text: string ) => {
		const status = loop.querySelector( '.zz-loop__status' );
		if ( status ) {
			status.textContent = text;
		}
	};

	async function fetchLoop(
		loop: HTMLElement,
		params: URLSearchParams,
		page: number,
		pageUrl: string
	): Promise< {
		fresh: HTMLElement;
		filters: Record< string, string >;
		css: string;
	} | null > {
		const id = loop.dataset.zzLoop ?? '';
		if ( wholePage( loop ) ) {
			const response = await win.fetch( pageUrl, {
				credentials: 'same-origin',
			} );
			if ( ! response.ok ) {
				return null;
			}
			const parsed = new DOMParser().parseFromString(
				await response.text(),
				'text/html'
			);
			const fresh = parsed.querySelector< HTMLElement >(
				`[data-zz-loop="${ CSS.escape( id ) }"]`
			);
			const filters: Record< string, string > = {};
			filterForms( parsed, id ).forEach( ( form ) => {
				const wrap = form.closest( '[data-zz-id]' );
				if ( wrap ) {
					filters[ wrap.getAttribute( 'data-zz-id' )! ] =
						wrap.outerHTML;
				}
			} );
			return fresh ? { fresh, filters, css: '' } : null;
		}
		const response = await win.fetch(
			restUrl( config.root, loop, params, page, win.location.pathname ),
			{ credentials: 'omit' }
		);
		if ( ! response.ok ) {
			return null;
		}
		const data = ( await response.json() ) as LoopResponse;
		const template = doc.createElement( 'template' );
		template.innerHTML = data.html;
		const fresh = template.content.firstElementChild as HTMLElement | null;
		return fresh
			? { fresh, filters: data.filters ?? {}, css: data.css ?? '' }
			: null;
	}

	








	async function load(
		loop: HTMLElement,
		page: number,
		append: boolean,
		history: boolean,
		href?: string
	): Promise< void > {
		const id = loop.dataset.zzLoop ?? '';
		if ( busy.has( id ) ) {
			return;
		}
		const forms = filterForms( doc, id );
		const names = ownNames( forms );
		const params = filterParams( forms );
		
		let pageUrl = loopUrl( win.location.href, id, names, params, page );
		if ( loop.dataset.zzLoopSource === 'current' ) {
			pageUrl =
				href ?? archiveUrl( win.location.href, names, params, page );
		}
		busy.add( id );
		loop.setAttribute( 'aria-busy', 'true' );
		try {
			const result = await fetchLoop( loop, params, page, pageUrl );
			if ( ! result ) {
				throw new Error( 'loop' );
			}
			if (
				result.css &&
				! doc.querySelector(
					`style[data-zz-loop-css="${ CSS.escape( id ) }"]`
				)
			) {
				const style = doc.createElement( 'style' );
				style.dataset.zzLoopCss = id;
				style.textContent = result.css;
				doc.head.appendChild( style );
			}
			const added = swapLoop( loop, result.fresh, append );
			added.forEach( ( el ) => runtime()?.mount( el ) );
			for ( const [ filterId, html ] of Object.entries(
				result.filters
			) ) {
				const el = doc.querySelector(
					`[data-zz-id="${ CSS.escape( filterId ) }"]`
				);
				if ( el ) {
					const now = syncFilter( el, html, doc.activeElement );
					if ( now !== el ) {
						bindFilters( now );
						runtime()?.mount( now );
					}
				}
			}
			if ( history && ! append ) {
				win.history.pushState( { zzLoop: id }, '', pageUrl );
			}
			if ( append ) {
				announce(
					loop,
					config.text.loaded.replace( '%d', String( added.length ) )
				);
				added[ 0 ]
					?.querySelector< HTMLElement >( 'a, button, [tabindex]' )
					?.focus( { preventScroll: true } );
			} else {
				announce(
					loop,
					config.text.results.replace(
						'%d',
						loop.dataset.zzLoopTotal ?? '0'
					)
				);
			}
			watch( loop );
		} catch {
			
			win.location.assign( pageUrl );
		} finally {
			busy.delete( id );
			loop.removeAttribute( 'aria-busy' );
		}
	}

	 
	function watch( loop: HTMLElement ): void {
		if (
			loop.dataset.zzLoopMode !== 'infinite' ||
			typeof IntersectionObserver === 'undefined'
		) {
			return;
		}
		const more = loop.querySelector< HTMLElement >( '[data-zz-loop-more]' );
		if ( ! more ) {
			return;
		}
		const observer = new IntersectionObserver(
			( entries ) => {
				if ( entries.some( ( entry ) => entry.isIntersecting ) ) {
					observer.disconnect();
					void load(
						loop,
						parseInt( loop.dataset.zzLoopPage ?? '1', 10 ) + 1,
						true,
						false,
						( more as HTMLAnchorElement ).href || undefined
					);
				}
			},
			{ rootMargin: '400px 0px' }
		);
		observer.observe( more );
		observers.push( observer );
	}

	const onClick = ( event: MouseEvent ) => {
		const target = event.target instanceof Element ? event.target : null;
		const link = target?.closest< HTMLAnchorElement >(
			'a[data-zz-loop-more], a[data-zz-loop-page-link], a[data-zz-filter-link], a[data-zz-loop-reset]'
		);
		if (
			! link ||
			event.metaKey ||
			event.ctrlKey ||
			event.shiftKey ||
			event.button !== 0
		) {
			return;
		}
		const form = link.closest< HTMLElement >( '[data-zz-loop-filter]' );
		const loop = form
			? find( form.dataset.zzLoopFilter ?? '' )
			: link.closest< HTMLElement >( '[data-zz-loop]' );
		if ( ! loop ) {
			return;
		}
		if ( link.hasAttribute( 'data-zz-loop-more' ) ) {
			event.preventDefault();
			void load(
				loop,
				parseInt( loop.dataset.zzLoopPage ?? '1', 10 ) + 1,
				true,
				false,
				link.href
			);
			return;
		}
		if ( link.hasAttribute( 'data-zz-loop-page-link' ) ) {
			if ( ! loop.hasAttribute( 'data-zz-loop-ajax' ) ) {
				return;
			}
			event.preventDefault();
			void load(
				loop,
				parseInt( link.dataset.zzLoopPageLink ?? '1', 10 ),
				false,
				true,
				link.href
			).then( () => {
				loop.scrollIntoView( { block: 'start', behavior: 'smooth' } );
				loop.focus( { preventScroll: true } );
			} );
			return;
		}
		
		event.preventDefault();
		const id = loop.dataset.zzLoop ?? '';
		const forms = filterForms( doc, id );
		applyUrl( forms, link.href );
		void load( loop, 1, false, true );
	};

	 
	function applyUrl( forms: HTMLFormElement[], href: string ): void {
		const url = new URL( href, win.location.href );
		for ( const form of forms ) {
			const own = new Set( ownNames( [ form ] ) );
			for ( const field of Array.from(
				form.elements
			) as HTMLInputElement[] ) {
				const key = bare( field.name ?? '' );
				if ( ! own.has( key ) ) {
					continue;
				}
				const values = ( url.searchParams.get( key ) ?? '' )
					.split( ',' )
					.filter( Boolean );
				if ( field.type === 'checkbox' || field.type === 'radio' ) {
					field.checked = values.length
						? values.includes( field.value )
						: field.value === '';
				} else if (
					field instanceof HTMLSelectElement ||
					'value' in field
				) {
					field.value = values.join( ',' );
				}
			}
		}
	}

	const timers = new WeakMap< HTMLFormElement, number >();
	function bindFilters( root: ParentNode ): void {
		root.querySelectorAll< HTMLFormElement >(
			'form[data-zz-loop-filter]'
		).forEach( ( form ) => {
			if ( form.dataset.zzReady !== undefined ) {
				return;
			}
			form.dataset.zzReady = '';
			const loop = () => find( form.dataset.zzLoopFilter ?? '' );
			const auto = !! form.querySelector( '[data-zz-filter-auto]' );
			const run = () => {
				const el = loop();
				if ( el ) {
					void load( el, 1, false, true );
				}
			};
			form.addEventListener( 'submit', ( event ) => {
				event.preventDefault();
				run();
			} );
			form.addEventListener( 'input', ( event ) => {
				const field = event.target as HTMLInputElement;
				if ( field.dataset.zzRange ) {
					
					const box = form.querySelector< HTMLInputElement >(
						`[data-zz-range-field="${ field.dataset.zzRange }"]`
					);
					if ( box ) {
						box.value = field.value;
					}
					return;
				}
				if ( auto && field.matches( '[data-zz-filter-search]' ) ) {
					win.clearTimeout( timers.get( form ) );
					timers.set( form, win.setTimeout( run, 350 ) );
				}
			} );
			form.addEventListener( 'change', ( event ) => {
				const field = event.target as HTMLInputElement;
				if ( auto && ! field.matches( '[data-zz-filter-search]' ) ) {
					run();
				}
			} );
		} );
	}

	const onPop = () => {
		doc.querySelectorAll< HTMLElement >( '[data-zz-loop]' ).forEach(
			( loop ) => {
				const id = loop.dataset.zzLoop ?? '';
				const forms = filterForms( doc, id );
				if (
					! forms.length &&
					! loop.hasAttribute( 'data-zz-loop-ajax' )
				) {
					return;
				}
				applyUrl( forms, win.location.href );
				if ( loop.dataset.zzLoopSource === 'current' ) {
					void load(
						loop,
						archivePage( win.location.href ),
						false,
						false,
						win.location.href
					);
					return;
				}
				const { page } = paramsOf(
					win.location.href,
					id,
					ownNames( forms )
				);
				void load( loop, page, false, false );
			}
		);
	};

	doc.querySelectorAll< HTMLElement >( '[data-zz-loop]' ).forEach(
		( loop ) => {
			loop.tabIndex = -1;
			watch( loop );
		}
	);
	bindFilters( doc );
	doc.addEventListener( 'click', onClick );
	win.addEventListener( 'popstate', onPop );
	return () => {
		observers.forEach( ( observer ) => observer.disconnect() );
		doc.removeEventListener( 'click', onClick );
		win.removeEventListener( 'popstate', onPop );
	};
}












export interface LightboxConfig {
	images: 'links' | 'all';
	group: boolean;
	counter: boolean;
	fullscreen: boolean;
	zoom: boolean;
	download: boolean;
	caption: 'none' | 'alt' | 'caption' | 'auto';
	animation: 'zoom' | 'fade' | 'slide' | 'none';
	background: string;
	ui: string;
	uiHover: string;
	text: string;
	iconSize: number;
	labels: Record<
		| 'dialog'
		| 'close'
		| 'prev'
		| 'next'
		| 'zoom'
		| 'fullscreen'
		| 'download'
		| 'counter',
		string
	>;
}

export interface LightboxItem {
	src: string;
	alt: string;
	caption: string;
	 
	opener: HTMLElement;
}

 
const IMAGE_FILE = /\.(?:jpe?g|png|gif|webp|avif|svg|bmp)(?:[?#].*)?$/i;

 
const GROUP =
	'[data-zz-lightbox-group], .wp-block-gallery, .gallery, .zz-lightbox-group';

 
const PLAIN_IMAGE = '.zz-image img';






export const LIGHTBOX_ITEM = '[data-zz-lightbox-item]';

 
const ICONS: Record< string, string > = {
	close: '<path d="M18 6 6 18M6 6l12 12"/>',
	prev: '<path d="m15 18-6-6 6-6"/>',
	next: '<path d="m9 18 6-6-6-6"/>',
	zoom: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3M11 8v6M8 11h6"/>',
	fullscreen:
		'<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
	download:
		'<path d="M12 15V3M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5"/>',
};

const icon = ( name: string ) =>
	`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ ICONS[ name ] }</svg>`;






const escape = ( text: string ) =>
	text.replace( /[&<>"]/g, ( c ) => `&#${ c.charCodeAt( 0 ) };` );

const reduced = ( win: Window ) =>
	win.matchMedia?.( '(prefers-reduced-motion: reduce)' ).matches ?? false;






export function isImageLink( link: HTMLAnchorElement ): boolean {
	const href = link.getAttribute( 'href' ) ?? '';
	return (
		IMAGE_FILE.test( href ) &&
		! link.hasAttribute( 'download' ) &&
		! link.closest( '[data-zz-lightbox="off"]' )
	);
}






export function lightboxItem( target: Element | null ): HTMLElement | null {
	const item = target?.closest?.( LIGHTBOX_ITEM ) as HTMLElement | null;
	return item &&
		! item.closest( 'a[href]' ) &&
		! item.closest( '[data-zz-lightbox="off"]' )
		? item
		: null;
}






export function largestSource( img: HTMLImageElement ): string {
	const set = img.getAttribute( 'srcset' );
	if ( set ) {
		let best = '';
		let width = 0;
		for ( const part of set.split( ',' ) ) {
			const [ url, size ] = part.trim().split( /\s+/ );
			const value = parseFloat( size ?? '' ) || 0;
			if ( url && value >= width ) {
				best = url;
				width = value;
			}
		}
		if ( best ) {
			return best;
		}
	}
	return img.currentSrc || img.src;
}









export function captionOf(
	opener: Element,
	img: HTMLImageElement | null,
	mode: LightboxConfig[ 'caption' ]
): string {
	if ( mode === 'none' ) {
		return '';
	}
	const own =
		opener.getAttribute( 'data-caption' ) ||
		opener
			.closest( 'figure' )
			?.querySelector( 'figcaption' )
			?.textContent?.trim() ||
		opener.getAttribute( 'title' ) ||
		'';
	const alt = img?.getAttribute( 'alt' )?.trim() ?? '';
	if ( mode === 'caption' ) {
		return own;
	}
	if ( mode === 'alt' ) {
		return alt;
	}
	return own || alt;
}








export function itemsFor(
	doc: Document,
	opener: HTMLElement,
	config: Pick< LightboxConfig, 'images' | 'group' | 'caption' >
): { items: LightboxItem[]; index: number } {
	const toItem = ( element: HTMLElement ): LightboxItem => {
		const img =
			element instanceof HTMLImageElement
				? element
				: element.querySelector( 'img' );
		const own = element.getAttribute( 'data-zz-lightbox-item' );
		let src = '';
		if ( own ) {
			src = own;
		} else if ( element instanceof HTMLAnchorElement ) {
			src = element.href;
		} else if ( img ) {
			src = largestSource( img );
		}
		return {
			src,
			alt: img?.getAttribute( 'alt' ) ?? '',
			caption: captionOf( element, img, config.caption ),
			opener: element,
		};
	};
	if ( ! config.group ) {
		return { items: [ toItem( opener ) ], index: 0 };
	}
	const all = Array.from(
		doc.querySelectorAll< HTMLElement >(
			config.images === 'all'
				? `a[href], ${ LIGHTBOX_ITEM }, ${ PLAIN_IMAGE }`
				: `a[href], ${ LIGHTBOX_ITEM }`
		)
	).filter( ( element ) => {
		if ( element instanceof HTMLAnchorElement ) {
			return isImageLink( element );
		}
		if ( element.matches( LIGHTBOX_ITEM ) ) {
			return lightboxItem( element ) === element;
		}
		
		return (
			! element.closest( 'a' ) &&
			! element.closest( LIGHTBOX_ITEM ) &&
			! element.closest( '[data-zz-lightbox="off"]' )
		);
	} );
	
	const group = opener.closest( GROUP );
	const members = all.filter( ( element ) =>
		group ? group.contains( element ) : ! element.closest( GROUP )
	);
	const index = Math.max( 0, members.indexOf( opener ) );
	return { items: members.map( toItem ), index };
}










export function startLightbox(
	win: Window,
	config: LightboxConfig,
	itemsOnly = false
): () => void {
	const doc = win.document;
	const onClick = ( event: MouseEvent ) => {
		if (
			event.defaultPrevented ||
			event.button !== 0 ||
			event.metaKey ||
			event.ctrlKey ||
			event.shiftKey ||
			event.altKey
		) {
			return;
		}
		const target = event.target as Element | null;
		const link = target?.closest?.( 'a[href]' ) as HTMLAnchorElement | null;
		
		let opener: HTMLElement | null = lightboxItem( target );
		if ( itemsOnly ) {
			
		} else if ( ! opener && link ) {
			opener = isImageLink( link ) ? link : null;
		} else if ( ! opener && config.images === 'all' ) {
			const img = target?.closest?.( PLAIN_IMAGE ) as HTMLElement | null;
			opener =
				img && ! img.closest( '[data-zz-lightbox="off"]' ) ? img : null;
		}
		if ( ! opener ) {
			return;
		}
		event.preventDefault();
		const { items, index } = itemsFor( doc, opener, config );
		open( win, config, items, index );
	};
	
	const onKey = ( event: KeyboardEvent ) => {
		if ( event.key !== 'Enter' && event.key !== ' ' ) {
			return;
		}
		const opener = lightboxItem( event.target as Element | null );
		if ( ! opener || opener !== event.target ) {
			return;
		}
		event.preventDefault();
		const { items, index } = itemsFor( doc, opener, config );
		open( win, config, items, index );
	};
	doc.querySelectorAll< HTMLElement >( LIGHTBOX_ITEM ).forEach( ( item ) => {
		if ( lightboxItem( item ) !== item || item.matches( 'button' ) ) {
			return;
		}
		item.tabIndex = 0;
		item.setAttribute( 'role', 'button' );
		const alt = (
			item instanceof HTMLImageElement
				? item
				: item.querySelector( 'img' )
		)?.getAttribute( 'alt' );
		item.setAttribute(
			'aria-label',
			alt ? `${ config.labels.zoom }: ${ alt }` : config.labels.zoom
		);
	} );
	doc.addEventListener( 'click', onClick );
	doc.addEventListener( 'keydown', onKey );
	doc.documentElement.classList.toggle(
		'zz-has-lightbox',
		config.images === 'all' && ! itemsOnly
	);
	doc.documentElement.classList.add( 'zz-has-lightbox-items' );
	
	return () => {
		doc.removeEventListener( 'click', onClick );
		doc.removeEventListener( 'keydown', onKey );
		doc.documentElement.classList.remove(
			'zz-has-lightbox',
			'zz-has-lightbox-items'
		);
	};
}









function open(
	win: Window,
	config: LightboxConfig,
	items: LightboxItem[],
	start: number
): void {
	const doc = win.document;
	const labels = config.labels;
	const many = items.length > 1;
	const quick = reduced( win );
	let index = start;
	let zoomed = false;

	const box = doc.createElement( 'div' );
	box.className = `zz-lb zz-lb--${ quick ? 'none' : config.animation }`;
	box.setAttribute( 'role', 'dialog' );
	box.setAttribute( 'aria-modal', 'true' );
	box.setAttribute( 'aria-label', labels.dialog );
	box.style.setProperty( '--zz-lb-bg', config.background );
	box.style.setProperty( '--zz-lb-ui', config.ui );
	box.style.setProperty( '--zz-lb-ui-hover', config.uiHover );
	box.style.setProperty( '--zz-lb-text', config.text );
	box.style.setProperty( '--zz-lb-icon', `${ config.iconSize }px` );
	const button = ( name: string, label: string, extra = '' ) =>
		`<button type="button" class="zz-lb__button zz-lb__${ name }${ extra }" aria-label="${ escape( label ) }">${ icon(
			name
		) }</button>`;
	box.innerHTML = `
		<div class="zz-lb__bar">
			<span class="zz-lb__count" aria-live="polite"></span>
			<span class="zz-lb__tools">
				${ config.zoom ? button( 'zoom', labels.zoom ) : '' }
				${
					config.fullscreen && doc.fullscreenEnabled
						? button( 'fullscreen', labels.fullscreen )
						: ''
				}
				${
					config.download
						? `<a class="zz-lb__button zz-lb__download" download aria-label="${ escape( labels.download ) }">${ icon(
								'download'
							) }</a>`
						: ''
				}
				${ button( 'close', labels.close ) }
			</span>
		</div>
		<figure class="zz-lb__stage">
			<img class="zz-lb__img" alt="" decoding="async" />
			<figcaption class="zz-lb__caption"></figcaption>
		</figure>
		${
			many
				? button( 'prev', labels.prev, ' zz-lb__nav' ) +
					button( 'next', labels.next, ' zz-lb__nav' )
				: ''
		}`;
	const img = box.querySelector( '.zz-lb__img' ) as HTMLImageElement;
	const caption = box.querySelector( '.zz-lb__caption' ) as HTMLElement;
	const count = box.querySelector( '.zz-lb__count' ) as HTMLElement;
	const download = box.querySelector(
		'.zz-lb__download'
	) as HTMLAnchorElement | null;

	const setZoom = ( on: boolean ) => {
		zoomed = on && config.zoom;
		box.classList.toggle( 'is-zoomed', zoomed );
		if ( ! zoomed ) {
			img.style.transformOrigin = '';
		}
	};
	const show = ( next: number, direction = 0 ) => {
		index = ( next + items.length ) % items.length;
		const item = items[ index ];
		setZoom( false );
		box.style.setProperty( '--zz-lb-from', `${ direction * 40 }px` );
		box.classList.remove( 'is-changing' );
		void box.offsetWidth;
		box.classList.add( 'is-changing' );
		img.src = item.src;
		img.alt = item.alt;
		caption.textContent = item.caption;
		caption.hidden = ! item.caption;
		count.textContent =
			many && config.counter
				? labels.counter
						.replace( '%1$s', String( index + 1 ) )
						.replace( '%2$s', String( items.length ) )
				: '';
		if ( download ) {
			download.href = item.src;
		}
		
		if ( many ) {
			for ( const near of [ index + 1, index - 1 ] ) {
				const ahead = doc.createElement( 'img' );
				ahead.src = items[ ( near + items.length ) % items.length ].src;
			}
		}
	};

	const root = doc.documentElement;
	const overflow = root.style.overflow;
	root.style.overflow = 'hidden';
	
	root.classList.add( 'zz-lb-open' );
	doc.body.appendChild( box );
	show( index );
	void box.offsetWidth;
	box.classList.add( 'is-open' );
	( box.querySelector( '.zz-lb__close' ) as HTMLElement ).focus( {
		preventScroll: true,
	} );

	const close = () => {
		if ( doc.fullscreenElement === box ) {
			void doc.exitFullscreen?.();
		}
		doc.removeEventListener( 'keydown', onKey, true );
		box.classList.remove( 'is-open' );
		root.style.overflow = overflow;
		root.classList.remove( 'zz-lb-open' );
		const opener = items[ index ].opener;
		opener.focus?.( { preventScroll: true } );
		win.setTimeout( () => box.remove(), quick ? 0 : 250 );
	};
	const onKey = ( event: KeyboardEvent ) => {
		if ( event.key === 'Escape' ) {
			event.preventDefault();
			close();
		} else if ( many && event.key === 'ArrowRight' ) {
			show( index + 1, 1 );
		} else if ( many && event.key === 'ArrowLeft' ) {
			show( index - 1, -1 );
		} else if ( event.key === 'Tab' ) {
			
			const focusable = Array.from(
				box.querySelectorAll< HTMLElement >( 'button, a[href]' )
			);
			const at = focusable.indexOf( doc.activeElement as HTMLElement );
			const next = event.shiftKey ? at - 1 : at + 1;
			event.preventDefault();
			focusable[
				( next + focusable.length ) % focusable.length
			]?.focus();
		}
	};
	doc.addEventListener( 'keydown', onKey, true );

	box.addEventListener( 'click', ( event ) => {
		const target = event.target as Element;
		if ( target.closest( '.zz-lb__close' ) ) {
			close();
		} else if ( target.closest( '.zz-lb__prev' ) ) {
			show( index - 1, -1 );
		} else if ( target.closest( '.zz-lb__next' ) ) {
			show( index + 1, 1 );
		} else if ( target.closest( '.zz-lb__zoom' ) ) {
			setZoom( ! zoomed );
		} else if ( target.closest( '.zz-lb__fullscreen' ) ) {
			if ( doc.fullscreenElement ) {
				void doc.exitFullscreen();
			} else {
				void box.requestFullscreen?.();
			}
		} else if ( target === img ) {
			setZoom( ! zoomed );
		} else if ( ! target.closest( '.zz-lb__bar, .zz-lb__caption' ) ) {
			
			close();
		}
	} );
	
	box.addEventListener( 'pointermove', ( event ) => {
		if ( ! zoomed ) {
			return;
		}
		const rect = img.getBoundingClientRect();
		const x = ( ( event.clientX - rect.left ) / rect.width ) * 100;
		const y = ( ( event.clientY - rect.top ) / rect.height ) * 100;
		img.style.transformOrigin = `${ Math.min( 100, Math.max( 0, x ) ) }% ${ Math.min(
			100,
			Math.max( 0, y )
		) }%`;
	} );
	
	let startX: number | null = null;
	box.addEventListener(
		'touchstart',
		( event ) => {
			startX =
				event.touches.length === 1 ? event.touches[ 0 ].clientX : null;
		},
		{ passive: true }
	);
	box.addEventListener(
		'touchend',
		( event ) => {
			if ( startX === null || zoomed || ! many ) {
				return;
			}
			const delta = event.changedTouches[ 0 ].clientX - startX;
			startX = null;
			if ( Math.abs( delta ) > 50 ) {
				show( index + ( delta < 0 ? 1 : -1 ), delta < 0 ? 1 : -1 );
			}
		},
		{ passive: true }
	);
}

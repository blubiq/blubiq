

















import { legacyGlobal } from './legacy';

export interface Money {
	amount: number;
	currency: string;
	decimals: number;
	formatted: string;
}

export interface CartItem {
	key: string;
	productId: number;
	variationId: number | null;
	name: string;
	url: string;
	image: { url: string; alt: string; srcset?: string } | null;
	attributes: { label: string; value: string }[];
	quantity: number;
	limits: { min: number; max: number | null; step: number };
	price: Money;
	total: Money;
	backorder: boolean;
}

export interface Cart {
	items: CartItem[];
	count: number;
	totals: {
		subtotal: Money;
		discount: Money | null;
		shipping: Money | null;
		tax: Money | null;
		total: Money;
	};
	coupons: { code: string; discount: Money }[];
	needsShipping: boolean;
	urls: { cart: string; checkout: string };
	notices: { code: string; message: string }[];
}

export interface CommerceConfig {
	 
	rest: string;
	 
	wpNonce?: string;
	messages?: {
		added?: string;
		error?: string;
		 
		expired?: string;
	};
}

export interface CartApi {
	get: () => Promise< Cart >;
	add: (
		productId: number,
		quantity?: number,
		variationId?: number | null,
		attributes?: Record< string, string >
	) => Promise< Cart >;
	update: ( key: string, quantity: number ) => Promise< Cart >;
	remove: ( key: string ) => Promise< Cart >;
	 
	count: () => number;
	




	read: (
		path: string,
		init?: { signal?: AbortSignal }
	) => Promise< Response >;
}

declare global {
	interface Window {
		blubiqCommerce?: CommerceConfig;
		blubiqCart?: CartApi;
	}
}

export const CART_EVENT = 'zz:cart-updated';

 
export const ADDED_EVENT = 'zz:cart-added';
export const COOKIE = 'blubiq_cart';
const NONCE_HEADER = 'X-Blubiq-Commerce-Nonce';
 
export const EXPIRED = 'rest_cookie_invalid_nonce';
 
export const QUEUE_WAIT = 10000;

 
export class CartError extends Error {
	constructor(
		message: string,
		public code: string,
		public notices: { code: string; message: string }[] = []
	) {
		super( message );
	}
}

 
export function restUrl( root: string, path: string ): string {
	const url = new URL( root, 'http://localhost/' );
	const route = url.searchParams.get( 'rest_route' );
	if ( route !== null ) {
		url.searchParams.set(
			'rest_route',
			`${ route.replace( /\/$/, '' ) }/${ path }`
		);
	} else {
		url.pathname = `${ url.pathname.replace( /\/?$/, '/' ) }${ path }`;
	}
	return url.toString();
}

 
export function commerceUrl( root: string, path: string ): string {
	const at = path.indexOf( '?' );
	const url = new URL(
		restUrl(
			root,
			`blubiq/v1/commerce/${ at < 0 ? path : path.slice( 0, at ) }`
		)
	);
	if ( at >= 0 ) {
		new URLSearchParams( path.slice( at + 1 ) ).forEach( ( value, key ) =>
			url.searchParams.append( key, value )
		);
	}
	return url.toString();
}

 
export function cookieCount( cookie: string ): number {
	const match = cookie.match( /(?:^|;\s*)(?:blubiq|zz)_cart=(\d+)/ );
	return match ? Number( match[ 1 ] ) : 0;
}

 
export function updateCounters( root: ParentNode, count: number ): void {
	root.querySelectorAll< HTMLElement >( '[data-zz-cart-count]' ).forEach(
		( el ) => {
			el.textContent = String( count );
			el.toggleAttribute( 'data-zz-empty', count === 0 );
		}
	);
}

export function createCart(
	config: CommerceConfig,
	doc: Document = document,
	fetcher: typeof fetch = ( ...args ) => fetch( ...args )
): CartApi {
	let nonce = '';
	
	let sent = 0;
	let applied = 0;
	let latest: Cart | null = null;

	
	
	
	const headers = (): Record< string, string > =>
		config.wpNonce
			? { Accept: 'application/json', 'X-WP-Nonce': config.wpNonce }
			: { Accept: 'application/json' };

	const request = async (
		method: string,
		path: string,
		body?: unknown,
		retry = true
	): Promise< Cart > => {
		if ( method !== 'GET' && ! nonce ) {
			await request( 'GET', 'cart' );
		}
		const sending = headers();
		if ( body !== undefined ) {
			sending[ 'Content-Type' ] = 'application/json';
		}
		if ( nonce ) {
			sending[ NONCE_HEADER ] = nonce;
		}
		const number = ++sent;
		let response: Response;
		try {
			response = await fetcher( commerceUrl( config.rest, path ), {
				method,
				credentials: 'same-origin',
				headers: sending,
				body: body === undefined ? undefined : JSON.stringify( body ),
			} );
		} catch {
			throw new CartError(
				config.messages?.error ??
					'Errore di rete: controlla la connessione.',
				'blubiq_network'
			);
		}
		nonce = response.headers.get( NONCE_HEADER ) ?? nonce;
		const data = await response.json().catch( () => ( {} ) );
		if ( ! response.ok ) {
			nonce = data?.data?.nonce ?? nonce;
			if ( data?.code === 'blubiq_bad_nonce' && retry ) {
				return request( method, path, body, false );
			}
			
			const expired =
				data?.code === EXPIRED ? config.messages?.expired : undefined;
			throw new CartError(
				expired ?? data?.message ?? config.messages?.error ?? 'Errore',
				data?.code ?? 'blubiq_error',
				Array.isArray( data?.data?.errors ) ? data.data.errors : []
			);
		}
		
		if (
			! Array.isArray( data?.items ) ||
			typeof data.count !== 'number'
		) {
			throw new CartError(
				config.messages?.error ?? 'Errore',
				'blubiq_invalid_response'
			);
		}
		const cart = data as Cart;
		
		
		if ( number < applied ) {
			return latest ?? cart;
		}
		applied = number;
		latest = cart;
		updateCounters( doc, cart.count );
		doc.dispatchEvent(
			new CustomEvent( CART_EVENT, { bubbles: true, detail: cart } )
		);
		return cart;
	};

	
	
	
	
	
	
	let queue: Promise< void > = Promise.resolve();
	const enqueue = (
		method: string,
		path: string,
		body?: unknown
	): Promise< Cart > => {
		const result = queue.then( () => request( method, path, body ) );
		queue = queue.then(
			() =>
				new Promise< void >( ( resolve ) => {
					const timer = setTimeout( resolve, QUEUE_WAIT );
					const done = () => {
						clearTimeout( timer );
						resolve();
					};
					result.then( done, done );
				} )
		);
		return result;
	};

	const item = ( key: string ) => `cart/items/${ encodeURIComponent( key ) }`;
	return {
		get: () => enqueue( 'GET', 'cart' ),
		add: ( productId, quantity = 1, variationId = null, attributes ) =>
			enqueue( 'POST', 'cart/items', {
				productId,
				quantity,
				variationId,
				attributes,
			} ).then( ( cart ) => {
				
				doc.dispatchEvent(
					new CustomEvent( ADDED_EVENT, {
						bubbles: true,
						detail: { productId, quantity },
					} )
				);
				return cart;
			} ),
		update: ( key, quantity ) =>
			enqueue( 'PATCH', item( key ), { quantity } ),
		remove: ( key ) => enqueue( 'DELETE', item( key ) ),
		count: () => cookieCount( doc.cookie ),
		read: ( path, init = {} ) =>
			fetcher( commerceUrl( config.rest, path ), {
				credentials: 'same-origin',
				headers: headers(),
				signal: init.signal,
			} ),
	};
}





function topDialog( doc: Document ): HTMLElement | null {
	const open = Array.from(
		doc.querySelectorAll< HTMLElement >( 'dialog[open]' )
	).reverse();
	const active = doc.activeElement;
	return (
		open.find( ( dialog ) => active && dialog.contains( active ) ) ??
		open[ 0 ] ??
		null
	);
}






function liveRegion(
	doc: Document,
	parent: HTMLElement
): { live: HTMLElement; created: boolean } {
	const own =
		parent === doc.body
			? null
			: parent.querySelector< HTMLElement >( '[data-zz-cart-live]' );
	const live =
		own ??
		Array.from( parent.children ).find( ( child ): child is HTMLElement =>
			child.classList.contains( 'zz-cart-live' )
		);
	if ( live ) {
		return { live, created: false };
	}
	const region = doc.createElement( 'div' );
	region.className = 'zz-cart-live zz-visually-hidden';
	region.setAttribute( 'aria-live', 'polite' );
	parent.append( region );
	return { live: region, created: true };
}

 
function announce( doc: Document, message: string ): void {
	const { live, created } = liveRegion( doc, topDialog( doc ) ?? doc.body );
	live.textContent = '';
	
	
	setTimeout(
		() => {
			live.textContent = message;
		},
		created ? 250 : 50
	);
}

 
function feedback( el: HTMLElement, state: 'busy' | 'added' | 'error' ) {
	el.classList.remove( 'is-busy', 'is-added', 'is-error' );
	el.classList.add( `is-${ state }` );
	el.setAttribute( 'aria-busy', state === 'busy' ? 'true' : 'false' );
	if ( state !== 'busy' ) {
		setTimeout( () => el.classList.remove( `is-${ state }` ), 2500 );
	}
}






export function readForm( form: HTMLFormElement ): {
	productId: number;
	variationId: number | null;
	quantity: number;
	attributes: Record< string, string >;
} {
	const data = new FormData( form );
	
	const min = Math.max(
		1,
		Number(
			form.querySelector( '[name="quantity"]' )?.getAttribute( 'min' ) ??
				1
		) || 1
	);
	const attributes: Record< string, string > = {};
	data.forEach( ( value, key ) => {
		const match =
			key.match( /^attributes\[(.+)\]$/ ) ??
			key.match( /^attribute_(.+)$/ );
		if ( match && String( value ) ) {
			attributes[ match[ 1 ] ] = String( value );
		}
	} );
	return {
		productId: Number(
			data.get( 'product_id' ) ??
				data.get( 'add-to-cart' ) ??
				form.dataset.zzProductId ??
				0
		),
		variationId: Number( data.get( 'variation_id' ) ?? 0 ) || null,
		quantity: Math.max( min, Number( data.get( 'quantity' ) ) || min ),
		attributes,
	};
}

 
function submitters(
	form: HTMLFormElement,
	submitter: HTMLElement | null
): HTMLElement[] {
	const buttons = Array.from( form.elements ).filter(
		( el ): el is HTMLElement =>
			[ 'submit', 'image' ].includes( ( el as HTMLInputElement ).type )
	);
	if ( submitter && ! buttons.includes( submitter ) ) {
		buttons.push( submitter );
	}
	return buttons;
}






function submitNatively( form: HTMLFormElement, error: unknown ): boolean {
	const action = form.getAttribute( 'action' )?.trim() ?? '';
	if (
		! ( error instanceof CartError ) ||
		! error.notices.some(
			( notice ) => notice.code === 'not_purchasable'
		) ||
		! action ||
		action.startsWith( '#' ) ||
		/^javascript:/i.test( action )
	) {
		return false;
	}
	HTMLFormElement.prototype.submit.call( form );
	return true;
}

export function initCart( win: Window ): CartApi | null {
	const config = legacyGlobal< typeof window.blubiqCommerce >(
		win,
		'blubiqCommerce'
	);
	if ( ! config ) {
		return null;
	}
	const doc = win.document;
	const cart = createCart( config, doc );
	win.blubiqCart = cart;
	updateCounters( doc, cart.count() );
	
	liveRegion( doc, doc.body );

	
	
	
	
	const status = (
		form: Element | null,
		message: string | null
	): boolean => {
		const added = form?.querySelector< HTMLElement >(
			'[data-zz-cart-added]'
		);
		const failed = form?.querySelector< HTMLElement >(
			'[data-zz-cart-error]'
		);
		if ( added ) {
			added.hidden = message !== null;
		}
		if ( ! failed ) {
			return false;
		}
		const text = message ?? '';
		
		const changed = failed.hidden || failed.textContent !== text;
		failed.hidden = message === null;
		if ( failed.textContent !== text ) {
			failed.textContent = text;
		}
		return (
			message !== null &&
			changed &&
			!! failed.closest(
				'[role="alert"], [role="status"], [aria-live="polite"], [aria-live="assertive"]'
			)
		);
	};

	const run = async (
		els: HTMLElement[],
		add: () => Promise< Cart >,
		name: string,
		form: HTMLFormElement | null = null
	) => {
		els.forEach( ( el ) => feedback( el, 'busy' ) );
		try {
			await add();
			els.forEach( ( el ) => feedback( el, 'added' ) );
			status( form, null );
			announce(
				doc,
				(
					config.messages?.added ?? 'Aggiunto al carrello: %s'
				).replace( '%s', name )
			);
		} catch ( error ) {
			if ( form && submitNatively( form, error ) ) {
				return;
			}
			
			const expired =
				error instanceof CartError && error.code === EXPIRED
					? ( form ?? els[ 0 ] )?.dataset.zzTextExpired
					: undefined;
			const message =
				expired ??
				( error instanceof Error
					? error.message
					: ( config.messages?.error ?? 'Errore' ) );
			els.forEach( ( el ) => feedback( el, 'error' ) );
			if ( ! status( form, message ) ) {
				announce( doc, message );
			}
		}
	};

	doc.addEventListener( 'click', ( event ) => {
		const el = ( event.target as Element | null )?.closest< HTMLElement >(
			'[data-zz-add-to-cart]'
		);
		if ( ! el || el.getAttribute( 'aria-busy' ) === 'true' ) {
			return;
		}
		event.preventDefault();
		void run(
			[ el ],
			() =>
				cart.add(
					Number( el.dataset.zzAddToCart ),
					Number( el.dataset.zzQuantity ?? 1 ) || 1
				),
			el.dataset.zzProductName ?? ''
		);
	} );

	
	const pending = new WeakSet< HTMLFormElement >();
	doc.addEventListener( 'submit', ( event ) => {
		const form = (
			event.target as Element | null
		 )?.closest< HTMLFormElement >( 'form[data-zz-add-to-cart-form]' );
		if ( ! form ) {
			return;
		}
		event.preventDefault();
		if ( pending.has( form ) ) {
			return;
		}
		pending.add( form );
		const buttons = submitters(
			form,
			( event as SubmitEvent ).submitter as HTMLElement | null
		);
		const values = readForm( form );
		void run(
			buttons.length ? buttons : [ form ],
			() =>
				cart.add(
					values.productId,
					values.quantity,
					values.variationId,
					values.attributes
				),
			form.dataset.zzProductName ?? '',
			form
		).finally( () => pending.delete( form ) );
	} );
	return cart;
}

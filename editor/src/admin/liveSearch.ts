







import { fillIcons } from './icons';

 
const DELAY = 250;







export function liveSearchUrl( form: HTMLFormElement, base: string ): URL {
	const url = new URL( base );
	new FormData( form ).forEach( ( value, key ) => {
		const text = String( value );
		if ( text === '' ) {
			url.searchParams.delete( key );
		} else {
			url.searchParams.set( key, text );
		}
	} );
	url.searchParams.delete( 'paged' );
	return url;
}

function setup( form: HTMLFormElement ): void {
	const id = form.dataset.zzLiveSearch ?? '';
	if ( ! id ) {
		return;
	}
	let timer = 0;
	let request: AbortController | null = null;
	let last = liveSearchUrl( form, window.location.href ).search;
	const run = async () => {
		const box = document.getElementById( id );
		const url = liveSearchUrl( form, window.location.href );
		if ( ! box || url.search === last ) {
			return;
		}
		last = url.search;
		request?.abort();
		request = new AbortController();
		box.setAttribute( 'aria-busy', 'true' );
		try {
			const response = await fetch( url, {
				credentials: 'same-origin',
				signal: request.signal,
			} );
			const html = await response.text();
			const fresh = new DOMParser()
				.parseFromString( html, 'text/html' )
				.getElementById( id );
			if ( fresh ) {
				box.innerHTML = fresh.innerHTML;
				fillIcons( box );
				window.history.replaceState( null, '', url );
			}
		} catch {
			
		} finally {
			box.removeAttribute( 'aria-busy' );
		}
	};
	
	form.addEventListener( 'input', ( event ) => {
		if ( ( event.target as HTMLElement ).tagName === 'SELECT' ) {
			return;
		}
		window.clearTimeout( timer );
		timer = window.setTimeout( () => void run(), DELAY );
	} );
	form.addEventListener( 'change', ( event ) => {
		if ( ( event.target as HTMLElement ).tagName === 'SELECT' ) {
			window.clearTimeout( timer );
			void run();
		}
	} );
	form.addEventListener( 'submit', ( event ) => {
		event.preventDefault();
		window.clearTimeout( timer );
		void run();
	} );
}






export function initLiveSearch( root: ParentNode = document ): void {
	root.querySelectorAll< HTMLFormElement >(
		'form[data-zz-live-search]'
	).forEach( setup );
}

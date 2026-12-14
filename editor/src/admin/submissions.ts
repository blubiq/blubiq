











import { fillIcons } from './icons';
import { resetBulk } from './bulkTable';
import { menus } from './settings';
import {
	digitsOf,
	isoFromDigits,
	type Order,
} from '../../../runtime/src/picker';

 
const DELAY = 250;

 
export type Filters = Record< string, string >;

 
export type SubmissionFilters = Filters;








export function isoOf( text: string, order: string ): string | null {
	if ( text.trim() === '' ) {
		return '';
	}
	return isoFromDigits(
		digitsOf( text ),
		( [ 'dmy', 'mdy', 'ymd' ].includes( order ) ? order : 'dmy' ) as Order
	);
}









export function filterParams(
	filters: Filters,
	page = 1,
	perPage = ''
): URLSearchParams {
	const params = new URLSearchParams();
	Object.keys( filters ).forEach( ( key ) => {
		if ( filters[ key ] ) {
			params.set( key, filters[ key ] );
		}
	} );
	if ( page > 1 ) {
		params.set( 'paged', String( page ) );
	}
	if ( perPage !== '' ) {
		params.set( 'per_page', perPage );
	}
	return params;
}








export function formFilters( form: HTMLFormElement ): Filters | null {
	const filters: Filters = {};
	for ( const element of Array.from( form.elements ) ) {
		const input = element as HTMLInputElement;
		if (
			! input.name ||
			input.disabled ||
			input.type === 'hidden' ||
			( [ 'checkbox', 'radio' ].includes( input.type ) &&
				! input.checked )
		) {
			continue;
		}
		let value = input.value.trim();
		if ( input.dataset.zzPicker === 'date' ) {
			const iso = isoOf( value, input.dataset.zzOrder ?? '' );
			
			if ( iso === null ) {
				return null;
			}
			value = iso;
		}
		filters[ input.name ] = value;
	}
	return filters;
}

export function initSubmissions( box: HTMLElement ): void {
	const form = box.querySelector< HTMLFormElement >( '[data-zz-filters]' );
	const results = box.querySelector< HTMLElement >( '[data-zz-results]' );
	const endpoint = box.dataset.zzLiveList ?? box.dataset.zzSubmissions;
	if ( ! form || ! results || ! endpoint ) {
		return;
	}
	let timer = 0;
	let controller: AbortController | null = null;
	let last = '';
	let perPage = '';

	const values = () => formFilters( form );

	const load = async ( page = 1 ) => {
		const filters = values();
		if ( ! filters ) {
			return;
		}
		const params = filterParams( filters, page, perPage );
		const key = params.toString();
		if ( key === last ) {
			return;
		}
		last = key;
		controller?.abort();
		controller = new AbortController();
		box.classList.add( 'is-loading' );
		try {
			const response = await fetch( `${ endpoint }&${ key }`, {
				credentials: 'same-origin',
				signal: controller.signal,
			} );
			const json = await response.json();
			if ( ! json?.success ) {
				throw new Error( 'zz-submissions' );
			}
			results.innerHTML = json.data.html;
			fillIcons( results );
			
			menus( results );
			resetBulk();
			box.querySelectorAll< HTMLAnchorElement >(
				'[data-zz-export]'
			).forEach( ( link ) => {
				const url = json.data[ link.dataset.zzExport ?? '' ];
				if ( url ) {
					link.href = url;
				}
			} );
		} catch ( error ) {
			if ( ( error as Error ).name !== 'AbortError' ) {
				last = '';
			}
		} finally {
			box.classList.remove( 'is-loading' );
		}
	};

	const later = () => {
		window.clearTimeout( timer );
		timer = window.setTimeout( () => void load(), DELAY );
	};

	form.addEventListener( 'input', later );
	form.addEventListener( 'change', later );
	
	form.addEventListener( 'submit', ( event ) => {
		event.preventDefault();
		window.clearTimeout( timer );
		void load();
	} );
	
	results.addEventListener( 'click', ( event ) => {
		const link = (
			event.target as HTMLElement
		 ).closest< HTMLAnchorElement >( 'a.page-numbers' );
		if ( ! link ) {
			return;
		}
		event.preventDefault();
		const query = new URL( link.href, window.location.href ).searchParams;
		const page = Number( query.get( 'paged' ) ?? 1 );
		perPage = query.get( 'per_page' ) ?? perPage;
		void load( page ).then( () =>
			box.scrollIntoView( { block: 'start', behavior: 'smooth' } )
		);
	} );
	
	results.addEventListener( 'change', ( event ) => {
		const select = event.target as HTMLSelectElement;
		if ( ! select.matches( '[data-zz-per-page]' ) ) {
			return;
		}
		perPage = select.value;
		void load( 1 );
	} );
	
	last = filterParams( values() ?? {} ).toString();
}

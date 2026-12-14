

















import { __, _n, sprintf } from '../i18n';
import { fillIcons } from './icons';
import { anchorBulkBar } from '../ui/bulkPlace';
import '../ui/bulk.css';

 
let bar: HTMLElement | null = null;
 
let release: ( () => void ) | null = null;
let anchoredTo: HTMLFormElement | null = null;
let current: HTMLFormElement | null = null;

const rowsOf = ( form: HTMLFormElement ) =>
	Array.from(
		form.querySelectorAll< HTMLInputElement >( '[data-zz-bulk-row]' )
	);







const rowsIn = ( head: HTMLElement, form: HTMLFormElement ) => {
	const table = head.closest( 'table' );
	return table
		? Array.from(
				table.querySelectorAll< HTMLInputElement >(
					'[data-zz-bulk-row]'
				)
			)
		: rowsOf( form );
};

const everyOf = ( form: HTMLFormElement ) =>
	form.querySelector< HTMLInputElement >( '[data-zz-bulk-every]' );






export function selectedCount( form: HTMLFormElement ): number {
	if ( everyOf( form )?.value === '1' ) {
		return Number( form.dataset.zzBulkTotal ?? 0 );
	}
	return rowsOf( form ).filter( ( input ) => input.checked ).length;
}

function close(): void {
	const leaving = bar;
	bar = null;
	release?.();
	release = null;
	if ( ! leaving ) {
		return;
	}
	leaving.classList.add( 'is-leaving' );
	const remove = () => leaving.remove();
	leaving.addEventListener( 'animationend', remove, { once: true } );
	window.setTimeout( remove, 300 );
}

function clear( form: HTMLFormElement ): void {
	rowsOf( form ).forEach( ( input ) => ( input.checked = false ) );
	const every = everyOf( form );
	if ( every ) {
		every.value = '0';
	}
	sync( form );
}

function button(
	label: string,
	icon: string,
	onClick: () => void,
	className = ''
): HTMLButtonElement {
	const element = document.createElement( 'button' );
	element.type = 'button';
	element.className = `zz-bulkbar__btn ${ className }`.trim();
	element.innerHTML = `<span class="zz-icon" data-zz-icon="${ icon }" style="--zz-icon-size:16px" aria-hidden="true"></span><span></span>`;
	( element.lastElementChild as HTMLElement ).textContent = label;
	element.addEventListener( 'click', onClick );
	return element;
}

function render( form: HTMLFormElement, count: number ): void {
	if ( ! bar ) {
		bar = document.createElement( 'div' );
		bar.className = 'zz-bulkbar';
		bar.setAttribute( 'role', 'toolbar' );
		bar.setAttribute( 'aria-label', __( 'Selected rows', 'blubiq' ) );
		document.body.appendChild( bar );
	}
	const total = Number( form.dataset.zzBulkTotal ?? 0 );
	const onPage = rowsOf( form ).length;
	const every = everyOf( form );
	const all = every?.value === '1';
	bar.replaceChildren();

	const number = document.createElement( 'span' );
	number.className = 'zz-bulkbar__count';
	number.textContent = String( count );
	number.dataset.zzTip = sprintf(
		/* translators: %d: Selected rows. */
		_n( '%d row selected', '%d rows selected', count, 'blubiq' ),
		count
	);
	bar.appendChild( number );
	bar.appendChild(
		Object.assign( document.createElement( 'span' ), {
			className: 'zz-bulkbar__sep',
		} )
	);

	const actions = document.createElement( 'div' );
	actions.className = 'zz-bulkbar__actions';
	
	if ( every && total > onPage ) {
		const toggle = button(
			all
				? sprintf(
						/* translators: %d: Rows on the page. */
						__( 'This page only (%d)', 'blubiq' ),
						onPage
					)
				: sprintf(
						/* translators: %d: Total rows. */
						__( 'All %d', 'blubiq' ),
						total
					),
			'check-check',
			() => {
				every.value = all ? '0' : '1';
				rowsOf( form ).forEach( ( input ) => ( input.checked = true ) );
				sync( form );
			},
			all ? 'is-pressed' : ''
		);
		toggle.setAttribute( 'aria-pressed', all ? 'true' : 'false' );
		actions.appendChild( toggle );
	}
	form.querySelectorAll< HTMLButtonElement >(
		'[data-zz-bulk-action]'
	).forEach( ( original ) => {
		actions.appendChild(
			button(
				original.dataset.zzBulkLabel ??
					original.textContent?.trim() ??
					'',
				original.dataset.zzBulkIcon ?? 'check',
				() => original.click(),
				original.dataset.zzBulkTone === 'danger' ? 'is-danger' : ''
			)
		);
	} );
	bar.appendChild( actions );
	bar.appendChild(
		Object.assign( document.createElement( 'span' ), {
			className: 'zz-bulkbar__sep',
		} )
	);

	const x = document.createElement( 'button' );
	x.type = 'button';
	x.className = 'zz-bulkbar__close';
	x.setAttribute( 'aria-label', __( 'Clear selection', 'blubiq' ) );
	x.dataset.zzTip = __( 'Clear selection', 'blubiq' );
	x.innerHTML =
		'<span class="zz-icon" data-zz-icon="x" style="--zz-icon-size:16px" aria-hidden="true"></span>';
	x.addEventListener( 'click', () => clear( form ) );
	bar.appendChild( x );
	fillIcons( bar );
	
	if ( anchoredTo !== form || ! release ) {
		release?.();
		release = anchorBulkBar(
			bar,
			form.querySelector< HTMLElement >( 'table' ) ?? form
		);
		anchoredTo = form;
	}
}







export function sync( form: HTMLFormElement ): void {
	const rows = rowsOf( form );
	const checked = rows.filter( ( input ) => input.checked ).length;
	const every = everyOf( form );
	
	if ( every && every.value === '1' && checked < rows.length ) {
		every.value = '0';
	}
	rows.forEach( ( input ) =>
		input.closest( 'tr' )?.classList.toggle( 'is-selected', input.checked )
	);
	
	form.querySelectorAll< HTMLInputElement >( '[data-zz-bulk-all]' ).forEach(
		( head ) => {
			const own = rowsIn( head, form );
			const on = own.filter( ( input ) => input.checked ).length;
			head.checked = own.length > 0 && on === own.length;
			head.indeterminate = on > 0 && on < own.length;
		}
	);
	const count = selectedCount( form );
	if ( count > 0 ) {
		current = form;
		render( form, count );
	} else if ( current === form || ! current?.isConnected ) {
		current = null;
		close();
	}
}





export function initBulkTables(): void {
	document.addEventListener( 'change', ( event ) => {
		const input = event.target as HTMLInputElement;
		const form = input.closest< HTMLFormElement >( 'form[data-zz-bulk]' );
		if ( ! form ) {
			return;
		}
		if ( input.matches( '[data-zz-bulk-all]' ) ) {
			rowsIn( input, form ).forEach(
				( row ) => ( row.checked = input.checked )
			);
			const every = everyOf( form );
			if ( every && ! input.checked ) {
				every.value = '0';
			}
		}
		if ( input.matches( '[data-zz-bulk-all], [data-zz-bulk-row]' ) ) {
			sync( form );
		}
	} );
	
	document.addEventListener( 'change', ( event ) => {
		const select = event.target as HTMLSelectElement;
		if (
			! select.matches?.( 'select[data-zz-per-page]' ) ||
			select.closest( '[data-zz-live-list], [data-zz-submissions]' )
		) {
			return;
		}
		const url = new URL( window.location.href );
		url.searchParams.set( 'per_page', select.value );
		url.searchParams.delete( 'paged' );
		window.location.assign( url.toString() );
	} );
	
	document.addEventListener( 'keydown', ( event ) => {
		if ( event.key === 'Escape' && bar && current ) {
			clear( current );
		}
	} );
}





export function resetBulk(): void {
	if ( current && ! current.isConnected ) {
		current = null;
		close();
	}
}

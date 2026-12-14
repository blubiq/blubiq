













import { __, sprintf } from '../i18n';
import './overview.css';
import { uiLocale } from '../ui/locale';

 
export interface CacheTileState {
	settings?: { page?: { enabled?: boolean } };
	page?: { ready?: boolean; conflicts?: string[] };
	stats?: {
		size?: { pages?: number; bytes?: number };
		days?: Array< { hits?: number; stored?: number } >;
	};
}

export interface CacheTileView {
	 
	enabled: boolean;
	tone: 'ok' | 'warning';
	badge: string;
	note: string;
	pages: number;
	 
	bars: number[];
}

const locale = (): string | undefined => uiLocale();







export const hitRate = ( hits: number, stored: number ): number =>
	hits + stored > 0 ? Math.round( ( hits / ( hits + stored ) ) * 100 ) : 0;







export function formatBytes( value: number, lang = locale() ): string {
	const units = [ 'B', 'KB', 'MB', 'GB', 'TB' ];
	let size = Math.max( 0, value );
	let unit = 0;
	while ( size >= 1024 && unit < units.length - 1 ) {
		size /= 1024;
		unit++;
	}
	return `${ new Intl.NumberFormat( lang, {
		maximumFractionDigits: 0,
	} ).format( size ) } ${ units[ unit ] }`;
}








export function cacheTileView(
	state: CacheTileState,
	lang = locale()
): CacheTileView {
	const enabled = !! state.settings?.page?.enabled;
	const ready = !! state.page?.ready;
	const conflicts = state.page?.conflicts ?? [];
	const week = ( state.stats?.days ?? [] ).slice( -7 );
	const hits = week.map( ( day ) => Number( day.hits ) || 0 );
	const stored = week.reduce(
		( sum, day ) => sum + ( Number( day.stored ) || 0 ),
		0
	);
	const total = hits.reduce( ( sum, value ) => sum + value, 0 );
	const view: CacheTileView = {
		enabled,
		tone: 'warning',
		badge: __( 'Off', 'blubiq' ),
		note: __( 'Pages are rebuilt on every visit', 'blubiq' ),
		pages: Number( state.stats?.size?.pages ) || 0,
		bars: ready && total > 0 ? hits : [],
	};
	if ( ready ) {
		return {
			...view,
			tone: 'ok',
			badge: __( 'On', 'blubiq' ),
			note: sprintf(
				/* translators: 1: Percentage of pages served from the cache, 2: Space used. */
				__( '%1$d%% from cache in 7 days · %2$s', 'blubiq' ),
				hitRate( total, stored ),
				formatBytes( Number( state.stats?.size?.bytes ) || 0, lang )
			),
		};
	}
	if ( conflicts.length ) {
		return {
			...view,
			badge: conflicts[ 0 ],
			note: __( 'Another cache plugin is active', 'blubiq' ),
		};
	}
	if ( enabled ) {
		return {
			...view,
			badge: __( 'To complete', 'blubiq' ),
			note: __(
				'One step is missing: you’ll find it in bqCache',
				'blubiq'
			),
		};
	}
	return view;
}






export function errorText( body: unknown ): string {
	const message =
		body && typeof body === 'object' && 'message' in body
			? String( ( body as { message: unknown } ).message )
			: '';
	return (
		message ||
		__( 'I couldn’t save: check the connection and try again.', 'blubiq' )
	);
}








function showMessages(
	box: HTMLElement,
	tone: 'ok' | 'warning' | 'error',
	messages: string[]
): void {
	box.className = `zz-overview__message is-${ tone }`;
	box.replaceChildren(
		...messages.map( ( text ) => {
			const line = document.createElement( 'p' );
			line.textContent = text;
			return line;
		} )
	);
}







function paint( tile: HTMLElement, view: CacheTileView ): void {
	const value = tile.querySelector< HTMLElement >( '.zz-overview__value' );
	if ( value ) {
		value.dataset.zzCount = String( view.pages );
		value.textContent = new Intl.NumberFormat( locale() ).format(
			view.pages
		);
	}
	const note = tile.querySelector( '.zz-overview__note' );
	if ( note ) {
		note.textContent = view.note;
	}
	const badge = tile.querySelector( '.zz-overview__foot .zz-admin-badge' );
	if ( badge ) {
		badge.className = `zz-admin-badge is-${ view.tone }`;
		badge.textContent = view.badge;
	}
	tile.querySelector( '.zz-overview__bars' )?.remove();
	if ( view.bars.length ) {
		const max = Math.max( 1, ...view.bars );
		const bars = document.createElement( 'span' );
		bars.className = 'zz-overview__bars';
		bars.setAttribute( 'aria-hidden', 'true' );
		view.bars.forEach( ( bar, i ) => {
			const item = document.createElement( 'i' );
			item.style.setProperty(
				'--zz-h',
				`${ Math.max( 4, Math.round( ( bar / max ) * 100 ) ) }%`
			);
			item.style.setProperty( '--zz-i', String( i ) );
			bars.append( item );
		} );
		tile.querySelector( '.zz-overview__foot' )?.before( bars );
	}
}






export function initCacheToggle( form: HTMLFormElement ): void {
	const input = form.querySelector< HTMLInputElement >(
		'input[name="enabled"]'
	);
	const tile = form.closest< HTMLElement >( '.zz-overview__tile' );
	const box = form.querySelector< HTMLElement >( '.zz-overview__message' );
	const url = form.dataset.zzRest ?? '';
	if ( ! input || ! tile || ! box || ! url ) {
		return;
	}
	const state = form.querySelector< HTMLElement >(
		'.zz-overview__switch-state'
	);
	const spinner = form.querySelector< HTMLElement >(
		'.zz-overview__spinner'
	);
	const done = form.querySelector< HTMLElement >( '.zz-overview__done' );
	
	form.querySelector< HTMLElement >( '.zz-overview__save' )?.setAttribute(
		'hidden',
		''
	);
	const setState = ( on: boolean ) => {
		input.checked = on;
		if ( state ) {
			state.textContent = on
				? __( 'on', 'blubiq' )
				: __( 'off', 'blubiq' );
		}
	};
	const busy = ( on: boolean ) => {
		input.disabled = on;
		form.setAttribute( 'aria-busy', String( on ) );
		form.classList.toggle( 'is-busy', on );
		if ( spinner ) {
			spinner.hidden = ! on;
		}
	};
	form.addEventListener( 'submit', ( event ) => event.preventDefault() );
	input.addEventListener( 'change', async () => {
		const wanted = input.checked;
		setState( wanted );
		busy( true );
		box.replaceChildren();
		if ( done ) {
			done.hidden = true;
		}
		try {
			const response = await window.fetch( url, {
				method: 'POST',
				credentials: 'same-origin',
				headers: {
					'Content-Type': 'application/json',
					'X-WP-Nonce': form.dataset.zzNonce ?? '',
				},
				body: JSON.stringify( {
					changes: { page: { enabled: wanted } },
				} ),
			} );
			const body: unknown = await response.json().catch( () => null );
			if ( ! response.ok || ! body || typeof body !== 'object' ) {
				throw new Error( errorText( body ) );
			}
			const result = body as {
				state?: CacheTileState;
				warnings?: string[];
			};
			const view = cacheTileView( result.state ?? {} );
			const warnings = ( result.warnings ?? [] ).map( String );
			setState( view.enabled );
			paint( tile, view );
			if ( view.enabled !== wanted ) {
				showMessages( box, 'error', [
					__( 'The page cache didn’t start.', 'blubiq' ),
					...warnings,
				] );
			} else if ( warnings.length ) {
				showMessages( box, 'warning', warnings );
			} else {
				
				showMessages( box, 'ok', [
					wanted
						? __( 'Page cache turned on.', 'blubiq' )
						: __( 'Page cache turned off.', 'blubiq' ),
				] );
				box.classList.add( 'screen-reader-text' );
				if ( done ) {
					done.hidden = false;
				}
			}
		} catch ( error ) {
			setState( ! wanted );
			showMessages( box, 'error', [
				error instanceof Error && error.message
					? error.message
					: errorText( null ),
			] );
		} finally {
			busy( false );
			input.focus();
		}
	} );
}







export function rowsThatFit( available: number, row: number ): number {
	return row > 0 ? Math.max( 1, Math.floor( available / row ) ) : 1;
}









export function pageOf( first: number, per: number, total: number ): number {
	const pages = Math.max( 1, Math.ceil( total / per ) );
	return Math.min( pages - 1, Math.max( 0, Math.floor( first / per ) ) );
}










export function initRecentList( list: HTMLElement ): void {
	const items = Array.from(
		list.querySelectorAll< HTMLLIElement >( '.zz-overview__list > li' )
	);
	if ( items.length < 2 ) {
		return;
	}
	list.classList.add( 'is-paged' );

	const pager = document.createElement( 'nav' );
	pager.className = 'zz-overview__pager';
	pager.setAttribute( 'aria-label', __( 'Recent changes pages', 'blubiq' ) );
	const button = ( label: string ) => {
		const el = document.createElement( 'button' );
		el.type = 'button';
		el.className = 'button button-small';
		el.textContent = label;
		return el;
	};
	const newer = button( __( '‹ Newer', 'blubiq' ) );
	const older = button( __( 'Older ›', 'blubiq' ) );
	const status = document.createElement( 'span' );
	status.className = 'zz-overview__pager-status';
	status.setAttribute( 'aria-live', 'polite' );
	pager.append( newer, status, older );
	list.after( pager );

	let first = 0;
	let per = items.length;
	let row = 0;

	const show = ( animate: boolean ) => {
		const page = pageOf( first, per, items.length );
		const pages = Math.max( 1, Math.ceil( items.length / per ) );
		first = page * per;
		items.forEach( ( item, i ) => {
			const visible = i >= first && i < first + per;
			item.hidden = ! visible;
			item.classList.toggle( 'is-in', visible && animate );
			item.style.setProperty( '--zz-i', String( i - first ) );
		} );
		pager.hidden = pages < 2;
		newer.disabled = page === 0;
		older.disabled = page >= pages - 1;
		status.textContent = sprintf(
			/* translators: 1: Page, 2: Total pages. */
			__( '%1$d of %2$d', 'blubiq' ),
			page + 1,
			pages
		);
	};

	const measure = () => {
		
		row = items[ first ]?.offsetHeight || row;
		const next = rowsThatFit( list.clientHeight, row );
		if ( next !== per ) {
			per = next;
			show( false );
		}
	};

	newer.addEventListener( 'click', () => {
		first = Math.max( 0, first - per );
		show( true );
	} );
	older.addEventListener( 'click', () => {
		first += per;
		show( true );
	} );

	show( false );
	measure();
	if ( typeof ResizeObserver !== 'undefined' ) {
		let frame = 0;
		new ResizeObserver( () => {
			window.cancelAnimationFrame( frame );
			frame = window.requestAnimationFrame( measure );
		} ).observe( list );
	}
}

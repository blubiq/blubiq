












import { initBulkTables } from './bulkTable';
import { initForms } from './forms';
import { initMail } from './mail';
import { initCacheToggle, initRecentList } from './overview';
import { initSaveBars } from './savebar';
import { initDirtySections } from './dirtySections';
import { edgeScroll } from './edgeScroll';
import { initSettings } from './settings';
import { initTransfer } from './transfer';
import { initStatusExport } from './status';
import { initSubmissions } from './submissions';

const VIEW_KEY = 'blubiq:templates-view';
const VIEWS = [ '3', '2', '1', 'table' ];

 
export const PREVIEW_WIDTH = 1280;






export const previewScale = ( width: number ): number =>
	width > 0 ? Math.round( ( width / PREVIEW_WIDTH ) * 10000 ) / 10000 : 0.3;






export const validView = ( value: string | null | undefined ): string =>
	value && VIEWS.includes( value ) ? value : '3';

function views( root: HTMLElement ): void {
	const apply = ( view: string ) => {
		root.dataset.zzView = view;
		root.querySelectorAll< HTMLButtonElement >(
			'[data-zz-view-set]'
		).forEach( ( button ) =>
			button.setAttribute(
				'aria-pressed',
				String( button.dataset.zzViewSet === view )
			)
		);
	};
	let saved: string | null = null;
	try {
		saved = window.localStorage.getItem( VIEW_KEY );
	} catch {}
	apply( validView( saved ) );
	root.addEventListener( 'click', ( event ) => {
		const button = ( event.target as HTMLElement ).closest< HTMLElement >(
			'[data-zz-view-set]'
		);
		if ( ! button ) {
			return;
		}
		const view = validView( button.dataset.zzViewSet );
		apply( view );
		try {
			window.localStorage.setItem( VIEW_KEY, view );
		} catch {}
	} );
}

function previews( root: HTMLElement ): void {
	const resize = new ResizeObserver( ( entries ) => {
		for ( const entry of entries ) {
			( entry.target as HTMLElement ).style.setProperty(
				'--zz-scale',
				String( previewScale( entry.contentRect.width ) )
			);
		}
	} );
	root.querySelectorAll< HTMLElement >( '.zz-tpl-card__frame' ).forEach(
		( frame ) => {
			resize.observe( frame );
			const iframe = frame.querySelector( 'iframe' );
			iframe?.addEventListener( 'load', () =>
				frame.classList.add( 'is-loaded' )
			);
		}
	);
}

 
function toggles( root: HTMLElement ): void {
	root.addEventListener( 'click', ( event ) => {
		const button = ( event.target as HTMLElement ).closest< HTMLElement >(
			'[data-zz-toggle]'
		);
		const target = button
			? document.getElementById( button.dataset.zzToggle ?? '' )
			: null;
		if ( ! button || ! target ) {
			return;
		}
		target.hidden = ! target.hidden;
		button.setAttribute( 'aria-expanded', String( ! target.hidden ) );
		if ( ! target.hidden ) {
			target.classList.add( 'zz-pop' );
			target.querySelector< HTMLElement >( 'input, select' )?.focus();
		}
	} );
}










export function dialogs( wrap: HTMLElement ): void {
	wrap.querySelectorAll< HTMLElement >( '[data-zz-dialog]' ).forEach(
		( button ) => {
			const dialog = document.getElementById(
				button.dataset.zzDialog ?? ''
			) as HTMLDialogElement | null;
			if ( ! dialog || typeof dialog.showModal !== 'function' ) {
				return;
			}
			if ( button.hasAttribute( 'data-zz-dialog-js' ) ) {
				button.hidden = false;
			}
			button.addEventListener( 'click', () => dialog.showModal() );
			dialog.addEventListener( 'click', ( event ) => {
				
				const box = dialog.getBoundingClientRect();
				if (
					event.target === dialog &&
					( event.clientX < box.left ||
						event.clientX > box.right ||
						event.clientY < box.top ||
						event.clientY > box.bottom )
				) {
					dialog.close();
				}
			} );
		}
	);
}

export function initPages( wrap: HTMLElement ): void {
	const templates = wrap.matches( '[data-zz-view-root]' )
		? wrap
		: wrap.querySelector< HTMLElement >( '[data-zz-view-root]' );
	if ( templates ) {
		views( templates );
		previews( templates );
	}
	toggles( wrap );
	dialogs( wrap );
	initStatusExport( wrap );
	initTransfer( wrap );
	initSaveBars( wrap );
	
	initDirtySections( wrap );
	initSettings( wrap );
	wrap.querySelectorAll< HTMLElement >(
		'[data-zz-submissions], [data-zz-live-list]'
	).forEach( initSubmissions );
	
	initBulkTables();
	
	wrap.querySelectorAll< HTMLElement >(
		'.zz-toolbar > .zz-toolbar__center'
	).forEach( ( center ) =>
		
		edgeScroll(
			center,
			'[aria-pressed="true"], .is-active',
			center.classList.contains( 'zz-px-switch' )
				? 'zz-edge-scroll--pill'
				: ''
		)
	);
	initMail( wrap );
	initForms( wrap );
	wrap.querySelectorAll< HTMLFormElement >(
		'form[data-zz-cache-toggle]'
	).forEach( initCacheToggle );
	wrap.querySelectorAll< HTMLElement >( '[data-zz-recent]' ).forEach(
		initRecentList
	);
}

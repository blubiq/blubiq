











import { oldName } from './legacy';

export interface PopupSettings {
	id: number;
	trigger: 'load' | 'scroll' | 'exit' | 'inactivity' | 'click';
	delay: number;
	scroll: number;
	idle: number;
	frequency: 'days' | 'session' | 'once' | 'always';
	days: number;
	overlay: boolean;
	closeOnOverlay: boolean;
}

 
export const DONE = 'done';
const DAY = 86_400_000;

export const storageKey = ( id: number ) => `blubiq-popup-${ id }`;





export function shouldOpen(
	settings: Pick< PopupSettings, 'frequency' | 'days' >,
	stored: string | null,
	seenInSession: boolean,
	now: number
): boolean {
	if ( stored === DONE ) {
		return false;
	}
	switch ( settings.frequency ) {
		case 'always':
			return true;
		case 'session':
			return ! seenInSession;
		case 'once':
			return stored === null;
		default:
			return (
				stored === null || now - Number( stored ) >= settings.days * DAY
			);
	}
}

 
export function scrolledPercent(
	y: number,
	pageHeight: number,
	viewportHeight: number
): number {
	const max = pageHeight - viewportHeight;
	return max <= 0 ? 100 : ( y / max ) * 100;
}

 
function read( storage: () => Storage, key: string ): string | null {
	try {
		return storage().getItem( key ) ?? storage().getItem( oldName( key ) );
	} catch {
		return null;
	}
}
function write( storage: () => Storage, key: string, value: string ): void {
	try {
		storage().setItem( key, value );
	} catch {}
}

export interface PopupControl {
	open: () => void;
	close: () => void;
	destroy: () => void;
}

export function initPopup(
	dialog: HTMLDialogElement,
	view: Window
): PopupControl {
	const settings = JSON.parse(
		dialog.dataset.zzPopup ?? '{}'
	) as PopupSettings;
	const key = storageKey( settings.id );
	const local = () => view.localStorage;
	const session = () => view.sessionStorage;
	const cleanups: ( () => void )[] = [];
	const reduced = view.matchMedia?.(
		'(prefers-reduced-motion: reduce)'
	).matches;
	let automatic = true;

	const open = () => {
		if ( dialog.open ) {
			return;
		}
		dialog.classList.remove( 'is-closing' );
		if ( settings.overlay ) {
			dialog.showModal();
		} else {
			dialog.show();
		}
		automatic = false;
		
		dialog.dispatchEvent(
			new CustomEvent( 'zz:popup-open', { bubbles: true } )
		);
		write( session, key, '1' );
		if ( read( local, key ) !== DONE ) {
			write( local, key, String( Date.now() ) );
		}
	};

	const close = () => {
		if ( ! dialog.open || dialog.classList.contains( 'is-closing' ) ) {
			return;
		}
		if ( reduced ) {
			dialog.close();
			return;
		}
		dialog.classList.add( 'is-closing' );
		const done = () => {
			dialog.classList.remove( 'is-closing' );
			dialog.close();
		};
		dialog.addEventListener( 'animationend', done, { once: true } );
		
		view.setTimeout( done, 400 );
	};

	const on = < K extends keyof WindowEventMap >(
		target: Window | Document,
		type: K | string,
		handler: ( event: Event ) => void,
		options?: AddEventListenerOptions
	) => {
		target.addEventListener( type, handler, options );
		cleanups.push( () => target.removeEventListener( type, handler ) );
	};
	const once = ( handler: () => void ) => () => {
		if ( automatic ) {
			handler();
		}
	};

	
	dialog.addEventListener( 'click', ( event ) => {
		const target = event.target as HTMLElement;
		const link = target.closest( 'a[href$="#zz-popup-close"]' );
		if ( link || target.closest( '[data-zz-popup-close]' ) ) {
			event.preventDefault();
			close();
		} else if ( target === dialog && settings.closeOnOverlay ) {
			
			close();
		}
	} );
	dialog.addEventListener( 'cancel', ( event ) => {
		event.preventDefault();
		close();
	} );
	dialog.addEventListener( 'zz:form-success', () =>
		write( local, key, DONE )
	);

	const allowed = shouldOpen(
		settings,
		read( local, key ),
		read( session, key ) !== null,
		Date.now()
	);
	if ( allowed && settings.trigger !== 'click' ) {
		switch ( settings.trigger ) {
			case 'load': {
				const timer = view.setTimeout(
					once( open ),
					settings.delay * 1000
				);
				cleanups.push( () => view.clearTimeout( timer ) );
				break;
			}
			case 'scroll': {
				const check = () => {
					const percent = scrolledPercent(
						view.scrollY,
						view.document.documentElement.scrollHeight,
						view.innerHeight
					);
					if ( percent >= settings.scroll ) {
						once( open )();
					}
				};
				on( view, 'scroll', check, { passive: true } );
				break;
			}
			case 'exit':
				
				if ( view.matchMedia?.( '(pointer: fine)' ).matches ) {
					on( view.document, 'mouseout', ( event ) => {
						const mouse = event as MouseEvent;
						if ( ! mouse.relatedTarget && mouse.clientY <= 0 ) {
							once( open )();
						}
					} );
				}
				break;
			case 'inactivity': {
				let timer = 0;
				const restart = () => {
					view.clearTimeout( timer );
					timer = view.setTimeout(
						once( open ),
						settings.idle * 1000
					);
				};
				for ( const type of [
					'mousemove',
					'keydown',
					'scroll',
					'touchstart',
				] ) {
					on( view, type, restart, { passive: true } );
				}
				cleanups.push( () => view.clearTimeout( timer ) );
				restart();
				break;
			}
		}
	}

	return {
		open,
		close,
		destroy: () => cleanups.forEach( ( cleanup ) => cleanup() ),
	};
}




export function initPopups( view: Window ): Map< string, PopupControl > {
	const popups = new Map< string, PopupControl >();
	view.document
		.querySelectorAll< HTMLDialogElement >( 'dialog[data-zz-popup]' )
		.forEach( ( dialog ) =>
			popups.set( dialog.id, initPopup( dialog, view ) )
		);

	view.document.addEventListener( 'click', ( event ) => {
		const link = (
			event.target as HTMLElement
		 ).closest< HTMLAnchorElement >( 'a[href*="#zz-popup-"]' );
		const id = link?.hash.slice( 1 ) ?? '';
		const popup = popups.get( id );
		if ( popup ) {
			event.preventDefault();
			popup.open();
		}
	} );
	
	view.document.addEventListener( 'zz:popup', ( event ) => {
		const { id, state } = ( event as CustomEvent ).detail ?? {};
		const popup = popups.get( `zz-popup-${ id }` );
		if ( ! popup ) {
			return;
		}
		const dialog = view.document.getElementById( `zz-popup-${ id }` );
		if (
			state === 'close' ||
			( state === 'toggle' && ( dialog as HTMLDialogElement )?.open )
		) {
			popup.close();
		} else {
			popup.open();
		}
	} );
	return popups;
}

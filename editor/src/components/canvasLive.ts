







import { __ } from '../i18n';
import {
	scrollTopClasses,
	scrollTopVars,
	type ScrollTopSettings,
} from './scrollTop';
import { smoothCss, type SmoothScrollSettings } from './smoothScroll';

const FRAME = '.zz-canvas__frame';

 
export function canvasDocument(): Document | null {
	const frame = document.querySelector< HTMLIFrameElement >( FRAME );
	try {
		return frame?.contentDocument ?? null;
	} catch {
		return null;
	}
}








export function onCanvasLoad(
	callback: ( doc: Document ) => void
): () => void {
	const listener = ( event: Event ) => {
		const frame = event.target as HTMLIFrameElement | null;
		if ( frame?.matches?.( FRAME ) && frame.contentDocument ) {
			callback( frame.contentDocument );
		}
	};
	document.addEventListener( 'load', listener, true );
	return () => document.removeEventListener( 'load', listener, true );
}

















export function applyScrollTop(
	doc: Document,
	settings: ScrollTopSettings,
	options: { svg?: string; replay?: boolean; pin?: boolean } = {}
): boolean {
	const button = doc.querySelector< HTMLButtonElement >( '.zz-scrolltop' );
	if ( ! button ) {
		return false;
	}
	for ( const [ name, value ] of Object.entries(
		scrollTopVars( settings )
	) ) {
		button.style.setProperty( name, value );
	}
	button.className = scrollTopClasses( settings ).join( ' ' );
	button.setAttribute(
		'aria-label',
		settings.label || __( 'Back to top', 'blubiq' )
	);
	button.dataset.ms = String( settings.duration );
	button.dataset.smooth = settings.smooth ? '1' : '0';
	button.dataset.trigger = settings.trigger;
	button.dataset.after = String( settings.after );
	if ( options.svg ) {
		button.innerHTML = options.svg;
	}
	if ( settings.enabled ) {
		delete button.dataset.off;
	} else {
		button.dataset.off = '1';
	}
	if ( options.pin === false ) {
		
		delete button.dataset.pin;
		const Sync = doc.defaultView?.Event ?? Event;
		button.dispatchEvent( new Sync( 'zz:sync' ) );
		return true;
	}
	button.dataset.pin = '1';
	button.hidden = ! settings.enabled;
	if ( ! settings.enabled ) {
		return true;
	}
	const view = doc.defaultView;
	if ( ! options.replay || ! view ) {
		button.classList.add( 'is-in' );
		return true;
	}
	
	button.style.transition = 'none';
	void button.offsetWidth;
	button.style.transition = '';
	view.requestAnimationFrame( () =>
		view.requestAnimationFrame( () => button.classList.add( 'is-in' ) )
	);
	return true;
}

interface CanvasScroll {
	configure?: ( config: SmoothScrollSettings ) => void;
}








export function applySmoothScroll(
	doc: Document,
	settings: SmoothScrollSettings
): void {
	let style = doc.getElementById( 'zz-smooth-css' );
	if ( ! style ) {
		style = doc.createElement( 'style' );
		style.id = 'zz-smooth-css';
		doc.head.appendChild( style );
	}
	style.textContent = smoothCss( settings );
	(
		doc.defaultView as ( Window & { blubiqScroll?: CanvasScroll } ) | null
	 )?.blubiqScroll?.configure?.( settings );
}

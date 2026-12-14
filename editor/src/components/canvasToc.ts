











import { __, _x } from '../i18n';
import {
	type EffectsConfig,
	type TocConfig,
	startToc,
	tocHeadings,
} from '../../../runtime/src/page-effects';

 
export const TOC_ATTR = 'data-zz-editor-toc';

 
export const TOC_DELAY = 400;

 
const CANVAS_EVENTS = [
	'click',
	'dblclick',
	'contextmenu',
	'mouseover',
	'mousemove',
	'pointerdown',
	'mousedown',
	'dragstart',
] as const;

 
export interface PanelToc {
	enabled: boolean;
	levels: TocConfig[ 'levels' ];
	position: TocConfig[ 'position' ];
	title: string;
	open: boolean;
}







export function tocRuntimeConfig( toc: PanelToc ): TocConfig | null {
	if ( ! toc.enabled ) {
		return null;
	}
	return {
		levels: toc.levels,
		position: toc.position,
		title:
			toc.title.trim() ||
			_x( 'Table of contents', 'page option, effects', 'blubiq' ),
		open: toc.open,
		show: __( 'Show the table of contents', 'blubiq' ),
		hide: __( 'Hide the table of contents', 'blubiq' ),
	};
}







export function tocKey( doc: Document, config: TocConfig | null ): string {
	if ( ! config ) {
		return '';
	}
	return JSON.stringify( [
		config,
		tocHeadings( doc, config.levels ).map( ( heading ) => [
			heading.tagName,
			heading.id,
			( heading.textContent ?? '' ).trim(),
		] ),
	] );
}

 
let chosen: { config: TocConfig | null } | undefined;
const updaters = new Set< () => void >();






export function setCanvasToc( config: TocConfig | null ): void {
	chosen = { config };
	updaters.forEach( ( update ) => update() );
}







export function startCanvasToc( doc: Document ): () => void {
	const win = doc.defaultView as
		( Window & { blubiqEffectsPreview?: EffectsConfig | null } ) | null;
	if ( ! win ) {
		return () => {};
	}
	const current = (): TocConfig | null =>
		chosen ? chosen.config : ( win.blubiqEffectsPreview?.toc ?? null );
	let stop: ( () => void ) | null = null;
	let nav: Element | null = null;
	let key = '';
	let timer: ReturnType< typeof setTimeout > | undefined;

	const stopEvent = ( event: Event ) => event.stopPropagation();
	const draw = () => {
		const config = current();
		const next = tocKey( doc, config );
		if ( next === key && ( ! nav || nav.isConnected ) ) {
			return;
		}
		
		const wasOpen = nav?.classList.contains( 'is-open' );
		stop?.();
		stop = null;
		nav = null;
		key = next;
		if ( ! config ) {
			return;
		}
		stop = startToc(
			win,
			{ ...config, open: wasOpen ?? config.open },
			true
		);
		nav = stop ? doc.querySelector( '.zz-toc' ) : null;
		if ( nav ) {
			nav.setAttribute( TOC_ATTR, '' );
			nav.setAttribute( 'contenteditable', 'false' );
			for ( const type of CANVAS_EVENTS ) {
				nav.addEventListener( type, stopEvent );
			}
		}
	};
	const later = () => {
		clearTimeout( timer );
		timer = setTimeout( draw, TOC_DELAY );
	};

	draw();
	
	const Observer = ( win as Window & typeof globalThis ).MutationObserver;
	const observer = new Observer( ( records: MutationRecord[] ) => {
		
		if (
			records.some(
				( record ) => ! nav || ! nav.contains( record.target )
			)
		) {
			later();
		}
	} );
	observer.observe( doc.body ?? doc.documentElement, {
		childList: true,
		subtree: true,
		characterData: true,
	} );
	updaters.add( draw );
	return () => {
		updaters.delete( draw );
		observer.disconnect();
		clearTimeout( timer );
		stop?.();
	};
}

 
export function resetCanvasToc(): void {
	chosen = undefined;
}

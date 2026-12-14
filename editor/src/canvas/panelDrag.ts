















import type { PointerEvent as ReactPointerEvent } from 'react';
import { getEditorStore } from '../store';
import { insertSection } from '../library/insertSection';
import { insertWidget } from '../library/insertWidget';
import { inSection, type Widget } from '../library/widgets';
import { fillMenus } from '../library/fillMenus';
import { openSlot } from '../components/AddSlot';
import { renderSection } from '../components/SectionPreview';
import type { RenderResult } from '../api/types';
import { dropTarget } from './drop';
import { LiveInsert } from './liveInsert';
import { dropSpot, edgeScroll, holds, type Spot, spotPlace } from './nodeDrop';
import { findNodeById, findNodeElement } from './nodes';

export type PanelItem =
	{ kind: 'widget'; widget: Widget } | { kind: 'section'; name: string };

 
const THRESHOLD = 6;
 
const STEADY = 2;

 
let canvas: HTMLIFrameElement | null = null;
export const setPanelDropFrame = ( frame: HTMLIFrameElement | null ) =>
	( canvas = frame );

 
let active = false;
export const panelDragging = () => active;

const renders = new Map< string, Promise< RenderResult > >();









function renderOf( item: PanelItem ): Promise< RenderResult > {
	if ( item.kind === 'section' ) {
		return renderSection( item.name );
	}
	const key = item.widget.key;
	if ( ! renders.has( key ) ) {
		const { api, library } = getEditorStore().getState();
		const node = fillMenus(
			item.widget.node,
			library.components,
			library.menus[ 0 ]?.id
		);
		const request = api
			.renderNode( node.type === 'section' ? node : inSection( node ) )
			.catch( ( error ) => {
				renders.delete( key );
				throw error;
			} );
		renders.set( key, request );
	}
	return renders.get( key )!;
}

class PanelDrag {
	private readonly item: PanelItem;
	private readonly label: HTMLElement;
	private client = { x: 0, y: 0 };
	private point = { x: 0, y: 0 };
	private inside = false;
	private dirty = false;
	private live: LiveInsert | null = null;
	private placed: string | null = null;
	private pending: { key: string; frames: number } | null = null;
	private spot: Spot | null = null;
	private section: number | null = null;
	private frame = 0;
	private scale = 1;
	private scrolled: number | null = null;
	private result: RenderResult | null = null;
	 
	private slot: HTMLElement | null = null;

	constructor( item: PanelItem, source: HTMLElement ) {
		this.item = item;
		
		this.label = document.createElement( 'div' );
		this.label.className = 'zz-panel-drag';
		this.label.setAttribute( 'aria-hidden', 'true' );
		const icon = source.querySelector(
			'.zz-widgets__icon, .zz-sections__row-icon, .zz-sections__thumb img'
		);
		if ( icon ) {
			
			const clone = icon.cloneNode( true ) as HTMLElement;
			const style = window.getComputedStyle( icon );
			clone.style.backgroundColor = style.backgroundColor;
			clone.style.color = style.color;
			this.label.appendChild( clone );
		}
		const text = document.createElement( 'span' );
		text.textContent =
			source
				.querySelector(
					'.zz-widgets__label, .zz-sections__title, .zz-sections__row-name'
				)
				?.textContent?.trim() ??
			source.getAttribute( 'aria-label' ) ??
			source.textContent?.trim() ??
			'';
		this.label.appendChild( text );
		document.body.appendChild( this.label );
		document.documentElement.classList.add( 'zz-is-panel-dragging' );
		active = true;
		void renderOf( item )
			.then( ( result ) => {
				this.result = result;
				this.fill();
			} )
			.catch( () => {} );
		this.frame = requestAnimationFrame( this.tick );
	}

	private get doc(): Document | null {
		return canvas?.contentDocument ?? null;
	}

	private fill(): void {
		if ( this.live && this.result ) {
			this.live.fill(
				this.result,
				this.item.kind === 'widget'
					? this.item.widget.node.type
					: 'section'
			);
		}
	}

	





	move( x: number, y: number ): void {
		this.client = { x, y };
		this.label.style.translate = `${ x + 14 }px ${ y + 10 }px`;
		const rect = canvas?.getBoundingClientRect();
		const inside =
			!! rect &&
			!! this.doc &&
			x >= rect.left &&
			x <= rect.right &&
			y >= rect.top &&
			y <= rect.bottom;
		if ( rect && canvas && inside ) {
			const scale = rect.width / ( canvas.offsetWidth || rect.width );
			this.scale = scale;
			this.point = {
				x: ( x - rect.left ) / scale,
				y: ( y - rect.top ) / scale,
			};
		}
		if ( inside !== this.inside ) {
			this.inside = inside;
			this.label.classList.toggle( 'is-over-page', inside );
			if ( ! inside ) {
				
				this.live?.clear();
				this.showSlot();
				this.live = null;
				this.placed = null;
				this.spot = null;
				this.section = null;
			}
		}
		this.dirty = true;
	}

	 
	private tick = (): void => {
		const view = this.doc?.defaultView;
		if ( this.inside && view ) {
			const delta = edgeScroll(
				this.point.y,
				view.innerHeight,
				this.scale
			);
			if ( delta ) {
				view.scrollBy( 0, delta );
			}
			
			if ( view.scrollY !== this.scrolled ) {
				this.scrolled = view.scrollY;
				this.dirty = true;
			}
		}
		if ( this.dirty || this.pending ) {
			this.dirty = false;
			this.compute();
		}
		this.frame = requestAnimationFrame( this.tick );
	};

	




	private compute( now = false ): void {
		const doc = this.doc;
		if ( ! this.inside || ! doc ) {
			return;
		}
		if ( ! this.live ) {
			this.live = new LiveInsert( doc );
			this.fill();
		}
		const live = this.live;
		const { x, y } = this.point;
		if ( now ) {
			live.snap();
		} else if ( live.moving ) {
			
			this.dirty = true;
			return;
		}
		
		
		if (
			this.placed !== null &&
			live.el.isConnected &&
			holds( live.el.getBoundingClientRect(), x, y )
		) {
			this.pending = null;
			return;
		}
		const rectOf = ( id: string ) => {
			const el = findNodeById( doc, id );
			if ( ! el ) {
				return null;
			}
			const { top, left, width, height } = el.getBoundingClientRect();
			return { top, left, width, height };
		};
		let key: string | null = null;
		let place: ( () => void ) | null = null;
		const document = getEditorStore().getState().document;
		if ( this.item.kind === 'widget' && document ) {
			const under = findNodeElement( doc.elementFromPoint( x, y ) )
				?.dataset.zzId;
			const spot = under
				? dropSpot(
						document,
						this.item.widget.node.type,
						under,
						{ x, y },
						rectOf,
						null
					)
				: null;
			const target = spot && findNodeById( doc, spot.targetId );
			if ( spot && target ) {
				key = `${ spot.targetId }:${ spot.position }`;
				place = () => {
					this.showSlot();
					live.place( target, spot.position );
					this.spot = spot;
					this.section = null;
				};
			}
		}
		const page = doc.querySelector< HTMLElement >(
			'[data-zz-type="page"]'
		);
		if ( ! key && page ) {
			
			const between = dropTarget( doc, y );
			if ( between ) {
				
				const slot =
					getEditorStore().getState().addSlot === between.index
						? openSlot( doc )
						: null;
				key = `${ slot ? 'slot' : 'section' }:${ between.index }`;
				place = () => {
					if ( slot ) {
						live.placeInSlot( slot );
						this.slot = slot;
					} else {
						this.showSlot();
						live.placeAmongSections( page, between.index );
					}
					this.section = between.index;
					this.spot = null;
				};
			}
		}
		if ( ! key || ! place || key === this.placed ) {
			this.pending = null;
			return;
		}
		this.pending =
			this.pending?.key === key
				? { key, frames: this.pending.frames + 1 }
				: { key, frames: 1 };
		
		if ( ! now && this.placed !== null && this.pending.frames < STEADY ) {
			return;
		}
		place();
		this.placed = key;
		this.pending = null;
	}

	 
	private showSlot(): void {
		if ( this.slot ) {
			this.slot.style.display = '';
			this.slot = null;
		}
	}

	 
	drop(): void {
		this.stop();
		const live = this.live;
		if ( ! this.inside || ! live ) {
			live?.clear();
			this.showSlot();
			return;
		}
		
		this.compute( true );
		const { document, setAddSlot } = getEditorStore().getState();
		if ( this.slot ) {
			
			this.slot = null;
			setAddSlot( null );
		}
		const root = document?.root.id;
		live.settle();
		if ( this.item.kind === 'widget' ) {
			const place =
				this.spot && document ? spotPlace( document, this.spot ) : null;
			if ( place ) {
				void insertWidget( this.item.widget, place );
			} else if ( root ) {
				void insertWidget(
					this.item.widget,
					{ parentId: root, index: this.section ?? 0 },
					this.item.widget.node.type !== 'section'
				);
			}
			return;
		}
		void insertSection( this.item.name, this.section ?? undefined ).catch(
			() => {}
		);
	}

	 
	cancel(): void {
		this.stop();
		this.live?.clear();
		this.showSlot();
	}

	private stop(): void {
		cancelAnimationFrame( this.frame );
		this.label.remove();
		document.documentElement.classList.remove( 'zz-is-panel-dragging' );
		active = false;
	}
}








export function pressPanelItem(
	event: ReactPointerEvent< HTMLElement >,
	item: PanelItem
): void {
	if ( event.button !== 0 ) {
		return;
	}
	const source = event.currentTarget;
	const pointerId = event.pointerId;
	const start = { x: event.clientX, y: event.clientY };
	let drag: PanelDrag | null = null;
	try {
		
		source.setPointerCapture( pointerId );
	} catch {}

	const move = ( e: PointerEvent ) => {
		if ( ! drag ) {
			if (
				Math.hypot( e.clientX - start.x, e.clientY - start.y ) <
				THRESHOLD
			) {
				return;
			}
			drag = new PanelDrag( item, source );
		}
		drag.move( e.clientX, e.clientY );
	};
	const finish = ( commit: boolean ) => {
		source.removeEventListener( 'pointermove', move );
		source.removeEventListener( 'pointerup', up );
		source.removeEventListener( 'pointercancel', cancel );
		source.removeEventListener( 'lostpointercapture', cancel );
		window.removeEventListener( 'keydown', onKey, true );
		if ( source.hasPointerCapture?.( pointerId ) ) {
			source.releasePointerCapture( pointerId );
		}
		if ( ! drag ) {
			return;
		}
		
		const stopClick = ( e: Event ) => {
			e.preventDefault();
			e.stopImmediatePropagation();
		};
		source.addEventListener( 'click', stopClick, {
			capture: true,
			once: true,
		} );
		setTimeout(
			() => source.removeEventListener( 'click', stopClick, true ),
			0
		);
		if ( commit ) {
			drag.drop();
		} else {
			drag.cancel();
		}
		drag = null;
	};
	const up = () => finish( true );
	const cancel = () => finish( false );
	const onKey = ( e: KeyboardEvent ) => {
		if ( e.key === 'Escape' && drag ) {
			e.preventDefault();
			e.stopPropagation();
			finish( false );
		}
	};
	source.addEventListener( 'pointermove', move );
	source.addEventListener( 'pointerup', up );
	source.addEventListener( 'pointercancel', cancel );
	source.addEventListener( 'lostpointercapture', cancel );
	window.addEventListener( 'keydown', onKey, true );
}

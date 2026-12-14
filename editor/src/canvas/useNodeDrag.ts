












import { useEffect, useRef, useState } from 'react';
import { __, sprintf } from '../i18n';
import { moveOperation } from '../document/move';
import { describeNode, locate } from '../document/tree';
import { getEditorStore } from '../store';
import { playAll } from '../../../runtime/src/motion';
import { LiveDrag } from './liveDrag';
import { ENTERS } from './sync';
import { findNodeById, findNodeElement, typeLabel } from './nodes';
import { dropSpot, edgeScroll, holds, type Spot } from './nodeDrop';

 
const THRESHOLD = 6;




const STEADY = 2;





const DEAD_ZONE = 14;

interface Point {
	x: number;
	y: number;
}

interface Session {
	id: string;
	type: string;
	point: Point;
	 
	dirty: boolean;
	 
	spot: Spot | null;
	placed: string | null;
	 
	start: Point;
	 
	placedAt: Point | null;
	pending: { key: string; frames: number } | null;
	live: LiveDrag;
	frame?: number;
	cleanup: () => void;
}

type Listen = ( session: Session ) => () => void;

export function useNodeDrag(
	doc: Document | null,
	frame: HTMLIFrameElement | null,
	scale: number,
	isEditing: ( el: Element | null ) => boolean
) {
	const [ draggingId, setDraggingId ] = useState< string | null >( null );
	const session = useRef< Session | null >( null );

	




	const update = ( now = false ) => {
		const s = session.current;
		if ( ! s || ! doc ) {
			return;
		}
		if ( now ) {
			s.live.snap();
		} else if ( s.live.moving ) {
			
			s.dirty = true;
			return;
		}
		
		
		const anchor = s.placedAt ?? s.start;
		if (
			Math.hypot( s.point.x - anchor.x, s.point.y - anchor.y ) <
			( s.placedAt ? DEAD_ZONE : THRESHOLD )
		) {
			s.pending = null;
			return;
		}
		
		
		const hole = s.live.el.getBoundingClientRect();
		if ( holds( hole, s.point.x, s.point.y ) ) {
			s.pending = null;
			return;
		}
		const under = findNodeElement(
			doc.elementFromPoint( s.point.x, s.point.y )
		)?.dataset.zzId;
		
		const rectOf = ( id: string ) => {
			const el = id === s.id ? null : findNodeById( doc, id );
			if ( ! el ) {
				return null;
			}
			const { top, left, width, height } = el.getBoundingClientRect();
			return { top, left, width, height };
		};
		const spot = under
			? dropSpot(
					getEditorStore().getState().document!,
					s.type,
					under,
					s.point,
					rectOf,
					s.id
				)
			: null;
		if ( ! spot ) {
			s.pending = null;
			return;
		}
		const key = `${ spot.targetId }:${ spot.position }`;
		if ( key === s.placed ) {
			s.pending = null;
			return;
		}
		s.pending =
			s.pending?.key === key
				? { key, frames: s.pending.frames + 1 }
				: { key, frames: 1 };
		if ( ! now && s.pending.frames < STEADY ) {
			return;
		}
		const target = findNodeById( doc, spot.targetId );
		if ( target ) {
			s.live.place( target, spot.position );
			s.spot = spot;
			s.placed = key;
			s.placedAt = { ...s.point };
		}
		s.pending = null;
	};

	const end = ( commit: boolean ) => {
		const s = session.current;
		if ( ! s ) {
			return;
		}
		session.current = null;
		s.cleanup();
		setDraggingId( null );
		const { apply, select, document } = getEditorStore().getState();
		if ( ! s.live.el.isConnected ) {
			s.live.destroy();
			return;
		}
		const operation =
			commit && s.spot && document
				? moveOperation(
						document,
						s.id,
						s.spot.targetId,
						s.spot.position
					)
				: null;
		
		void s.live.finish( !! operation );
		if ( ! operation ) {
			return;
		}
		void apply(
			[ operation ],
			sprintf(
				/* translators: %s: Element name. */
				__( 'Moved: %s', 'blubiq' ),
				describeNode( locate( document, s.id )?.node, typeLabel )
			)
		)
			.then( () => {
				select( s.id );
				
				const moved = doc && findNodeById( doc, s.id );
				if ( moved?.matches( ENTERS ) ) {
					playAll( moved as HTMLElement );
				}
			} )
			
			.catch( () => s.live.restore() );
	};

	const begin = ( id: string, point: Point, listen: Listen ) => {
		const view = doc?.defaultView;
		const element = doc && findNodeById( doc, id );
		const type = locate( getEditorStore().getState().document, id )?.node
			.type;
		if ( ! doc || ! view || ! element || ! type ) {
			return;
		}
		end( false );
		doc.getSelection()?.removeAllRanges();
		const s: Session = {
			id,
			type,
			point,
			dirty: true,
			spot: null,
			placed: null,
			start: { ...point },
			placedAt: null,
			pending: null,
			live: new LiveDrag( element, point ),
			cleanup: () => {},
		};
		session.current = s;
		doc.documentElement.classList.add( 'zz-is-dragging' );

		const onKey = ( event: KeyboardEvent ) => {
			if ( event.key === 'Escape' ) {
				event.preventDefault();
				event.stopPropagation();
				end( false );
			}
		};
		doc.addEventListener( 'keydown', onKey, true );
		window.addEventListener( 'keydown', onKey, true );

		
		let scrolled = view.scrollY;
		const tick = () => {
			if ( session.current !== s ) {
				return;
			}
			const delta = edgeScroll( s.point.y, view.innerHeight, scale );
			if ( delta ) {
				view.scrollBy( 0, delta );
			}
			
			if ( view.scrollY !== scrolled ) {
				scrolled = view.scrollY;
				s.dirty = true;
			}
			if ( s.dirty || s.pending ) {
				s.dirty = false;
				update();
			}
			s.live.updateSpot();
			s.frame = view.requestAnimationFrame( tick );
		};
		s.frame = view.requestAnimationFrame( tick );

		const stopListening = listen( s );
		s.cleanup = () => {
			stopListening();
			view.cancelAnimationFrame( s.frame ?? 0 );
			doc.removeEventListener( 'keydown', onKey, true );
			window.removeEventListener( 'keydown', onKey, true );
			doc.documentElement.classList.remove( 'zz-is-dragging' );
		};
		setDraggingId( id );
	};

	 
	const follow =
		(
			target: Element,
			pointerId: number,
			toFrame: ( event: PointerEvent ) => Point,
			onRelease?: () => void
		): Listen =>
		( s ) => {
			const move = ( event: PointerEvent ) => {
				s.point = toFrame( event );
				
				s.live.follow( s.point );
				s.dirty = true;
			};
			
			const up = ( event: PointerEvent ) => {
				onRelease?.();
				s.point = toFrame( event );
				update( true );
				end( true );
			};
			const cancel = () => end( false );
			try {
				target.setPointerCapture( pointerId );
			} catch {
				
			}
			target.addEventListener( 'pointermove', move as EventListener );
			target.addEventListener( 'pointerup', up as EventListener );
			target.addEventListener( 'pointercancel', cancel );
			
			const owner = target.ownerDocument;
			const orphan = () => {
				if ( ! target.isConnected ) {
					end( false );
				}
			};
			owner.addEventListener( 'pointerup', orphan, true );
			owner.addEventListener( 'pointercancel', orphan, true );
			window.addEventListener( 'blur', cancel );
			return () => {
				owner.removeEventListener( 'pointerup', orphan, true );
				owner.removeEventListener( 'pointercancel', orphan, true );
				window.removeEventListener( 'blur', cancel );
				target.removeEventListener(
					'pointermove',
					move as EventListener
				);
				target.removeEventListener( 'pointerup', up as EventListener );
				target.removeEventListener( 'pointercancel', cancel );
				if ( target.hasPointerCapture?.( pointerId ) ) {
					target.releasePointerCapture( pointerId );
				}
			};
		};

	 
	const startFromHandle = (
		event: React.PointerEvent< HTMLElement >,
		id: string
	) => {
		if ( event.button !== 0 || ! frame ) {
			return;
		}
		event.preventDefault();
		event.stopPropagation();
		const toFrame = ( e: PointerEvent | MouseEvent ): Point => {
			const rect = frame.getBoundingClientRect();
			return {
				x: ( e.clientX - rect.left ) / scale,
				y: ( e.clientY - rect.top ) / scale,
			};
		};
		
		
		
		const handle = event.currentTarget;
		const pointerId = event.pointerId;
		const from = { x: event.clientX, y: event.clientY };
		try {
			handle.setPointerCapture( pointerId );
		} catch {
			
		}
		const stop = () => {
			handle.removeEventListener( 'pointermove', move );
			handle.removeEventListener( 'pointerup', stop );
			handle.removeEventListener( 'pointercancel', stop );
		};
		const move = ( e: PointerEvent ) => {
			if (
				Math.hypot( e.clientX - from.x, e.clientY - from.y ) < THRESHOLD
			) {
				return;
			}
			stop();
			begin( id, toFrame( e ), follow( handle, pointerId, toFrame ) );
		};
		handle.addEventListener( 'pointermove', move );
		handle.addEventListener( 'pointerup', stop );
		handle.addEventListener( 'pointercancel', stop );
	};

	
	useEffect( () => {
		if ( ! doc ) {
			return;
		}
		let pressed: ( Point & { id: string; pointerId: number } ) | null =
			null;
		const onDown = ( event: PointerEvent ) => {
			const el = findNodeElement( event.target );
			const { selectedId, document } = getEditorStore().getState();
			pressed =
				event.button === 0 &&
				! session.current &&
				el &&
				selectedId &&
				el.dataset.zzId === selectedId &&
				selectedId !== document?.root.id &&
				! isEditing( event.target as Element )
					? {
							id: selectedId,
							x: event.clientX,
							y: event.clientY,
							pointerId: event.pointerId,
						}
					: null;
		};
		const onMove = ( event: PointerEvent ) => {
			if (
				! pressed ||
				Math.hypot(
					event.clientX - pressed.x,
					event.clientY - pressed.y
				) < THRESHOLD
			) {
				return;
			}
			const { id, pointerId } = pressed;
			pressed = null;
			
			const suppressClick = () => {
				const stop = ( e: Event ) => {
					e.preventDefault();
					e.stopPropagation();
				};
				doc.addEventListener( 'click', stop, {
					capture: true,
					once: true,
				} );
				setTimeout(
					() => doc.removeEventListener( 'click', stop, true ),
					0
				);
			};
			begin(
				id,
				{ x: event.clientX, y: event.clientY },
				
				
				
				follow(
					doc.documentElement,
					pointerId,
					( e ) => ( { x: e.clientX, y: e.clientY } ),
					suppressClick
				)
			);
		};
		const onUp = () => ( pressed = null );
		
		const onNativeDrag = ( event: DragEvent ) => event.preventDefault();
		doc.addEventListener( 'pointerdown', onDown );
		doc.addEventListener( 'pointermove', onMove );
		doc.addEventListener( 'pointerup', onUp );
		doc.addEventListener( 'dragstart', onNativeDrag );
		return () => {
			doc.removeEventListener( 'pointerdown', onDown );
			doc.removeEventListener( 'pointermove', onMove );
			doc.removeEventListener( 'pointerup', onUp );
			doc.removeEventListener( 'dragstart', onNativeDrag );
			end( false );
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps -- begin ed end leggono lo stato dai ref.
	}, [ doc ] );

	return { draggingId, startFromHandle };
}

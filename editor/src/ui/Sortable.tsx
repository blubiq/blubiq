


















import {
	type PointerEvent as ReactPointerEvent,
	type KeyboardEvent as ReactKeyboardEvent,
	type CSSProperties,
	useRef,
	useState,
} from 'react';
import { __ } from '../i18n';
import './sortable.css';

 
const THRESHOLD = 5;

interface Drag {
	from: number;
	to: number;
	 
	dy: number;
	 
	size: number;
}









export function sortTarget(
	centers: number[],
	from: number,
	center: number
): number {
	return centers.filter( ( each, i ) => i !== from && each < center ).length;
}







export function sortOffset( index: number, drag: Drag ): number {
	const { from, to, dy, size } = drag;
	if ( index === from ) {
		return dy;
	}
	if ( from < to && index > from && index <= to ) {
		return -size;
	}
	if ( to < from && index >= to && index < from ) {
		return size;
	}
	return 0;
}







export function useSortable(
	count: number,
	onMove: ( from: number, to: number ) => void
) {
	const list = useRef< HTMLElement | null >( null );
	const [ drag, setDrag ] = useState< Drag | null >( null );
	const latest = useRef< Drag | null >( null );
	const moveRef = useRef( onMove );
	moveRef.current = onMove;

	const rows = () =>
		Array.from(
			list.current?.querySelectorAll< HTMLElement >(
				':scope > [data-zz-sort]'
			) ?? []
		);

	const press = (
		index: number,
		event: ReactPointerEvent< HTMLElement >
	) => {
		const target = event.target as HTMLElement;
		if (
			event.button !== 0 ||
			count < 2 ||
			target.closest( '[data-zz-no-sort]' )
		) {
			return;
		}
		const handle = event.currentTarget;
		const pointerId = event.pointerId;
		const startY = event.clientY;
		const rects = rows().map( ( row ) => row.getBoundingClientRect() );
		if ( ! rects[ index ] ) {
			return;
		}
		const gap =
			rects.length > 1
				? Math.max( 0, rects[ 1 ].top - rects[ 0 ].bottom )
				: 0;
		const size = rects[ index ].height + gap;
		const centers = rects.map( ( rect ) => rect.top + rect.height / 2 );
		let moving = false;

		const move = ( e: PointerEvent ) => {
			const dy = e.clientY - startY;
			if ( ! moving ) {
				if ( Math.abs( dy ) < THRESHOLD ) {
					return;
				}
				moving = true;
				try {
					handle.setPointerCapture( pointerId );
				} catch {}
				document.documentElement.classList.add( 'zz-is-sorting' );
			}
			const next = {
				from: index,
				to: sortTarget( centers, index, centers[ index ] + dy ),
				dy,
				size,
			};
			latest.current = next;
			setDrag( next );
		};
		const finish = ( commit: boolean ) => {
			handle.removeEventListener( 'pointermove', move );
			handle.removeEventListener( 'pointerup', up );
			handle.removeEventListener( 'pointercancel', cancel );
			if ( handle.hasPointerCapture?.( pointerId ) ) {
				handle.releasePointerCapture( pointerId );
			}
			if ( ! moving ) {
				return;
			}
			document.documentElement.classList.remove( 'zz-is-sorting' );
			
			const stopClick = ( e: Event ) => {
				e.preventDefault();
				e.stopImmediatePropagation();
			};
			handle.addEventListener( 'click', stopClick, {
				capture: true,
				once: true,
			} );
			setTimeout(
				() => handle.removeEventListener( 'click', stopClick, true ),
				0
			);
			const done = latest.current;
			latest.current = null;
			setDrag( null );
			if ( commit && done && done.to !== done.from ) {
				moveRef.current( done.from, done.to );
			}
		};
		const up = () => finish( true );
		const cancel = () => finish( false );
		handle.addEventListener( 'pointermove', move );
		handle.addEventListener( 'pointerup', up );
		handle.addEventListener( 'pointercancel', cancel );
	};

	const keyDown = (
		index: number,
		event: ReactKeyboardEvent< HTMLElement >
	) => {
		if ( ! event.altKey ) {
			return;
		}
		const to =
			{ ArrowUp: index - 1, ArrowDown: index + 1 }[ event.key ] ?? null;
		if ( to !== null && to >= 0 && to < count ) {
			event.preventDefault();
			moveRef.current( index, to );
		}
	};

	return {
		list,
		 
		dragging: drag !== null,
		item: ( index: number ) => {
			const offset = drag ? sortOffset( index, drag ) : 0;
			return {
				'data-zz-sort': '',
				className: `zz-sortable__item${
					drag?.from === index ? ' is-dragging' : ''
				}${ drag ? ' is-sorting' : '' }`,
				style: offset
					? ( { translate: `0 ${ offset }px` } as CSSProperties )
					: undefined,
			};
		},
		handle: ( index: number ) => ( {
			onPointerDown: ( event: ReactPointerEvent< HTMLElement > ) =>
				press( index, event ),
			onKeyDown: ( event: ReactKeyboardEvent< HTMLElement > ) =>
				keyDown( index, event ),
		} ),
		 
		hint: __(
			'Drag to move; from the keyboard Alt+up or down arrow.',
			'blubiq'
		),
	};
}

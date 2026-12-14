







import { useEffect, useRef } from 'react';
import { __ } from '../i18n';
import { VIEWPORT_MAX, VIEWPORT_MIN } from '../document/responsive';
import { getEditorStore } from '../store';
import { Tooltip } from '../ui/Tooltip';

type Side = 'left' | 'right' | 'bottom';

interface Session {
	side: Side;
	x: number;
	y: number;
	width: number;
	height: number;
	scale: number;
	frame: number;
	last: { x: number; y: number };
}

 
export function clampSize( value: number ): number {
	return Math.min(
		VIEWPORT_MAX,
		Math.max( VIEWPORT_MIN, Math.round( value ) )
	);
}






export function draggedSize(
	side: Side,
	start: number,
	delta: number,
	scale: number
): number {
	const real = delta / ( scale || 1 );
	if ( side === 'bottom' ) {
		return clampSize( start + real );
	}
	return clampSize( start + ( side === 'right' ? 2 : -2 ) * real );
}

const KEY_STEP = 10;
const KEY_STEP_BIG = 50;

const apply = ( side: Side, next: number ) => {
	const state = getEditorStore().getState();
	state.setViewport(
		side === 'bottom'
			? { ...state.viewport, height: next }
			: { ...state.viewport, width: next }
	);
};

 
const sizeAt = ( current: Session, x: number, y: number ) => {
	const bottom = current.side === 'bottom';
	return draggedSize(
		current.side,
		bottom ? current.height : current.width,
		bottom ? y - current.y : x - current.x,
		current.scale
	);
};

export function FrameHandles( {
	width,
	height,
	scale,
	onDragging,
}: {
	 
	width: number;
	height: number;
	scale: number;
	onDragging: ( dragging: boolean ) => void;
} ) {
	const session = useRef< Session | null >( null );

	useEffect(
		() => () => {
			if ( session.current ) {
				cancelAnimationFrame( session.current.frame );
			}
		},
		[]
	);

	const onDown = ( side: Side, event: React.PointerEvent< HTMLElement > ) => {
		if ( event.button !== 0 ) {
			return;
		}
		event.preventDefault();
		event.currentTarget.setPointerCapture( event.pointerId );
		session.current = {
			side,
			x: event.clientX,
			y: event.clientY,
			width,
			height,
			scale,
			frame: 0,
			last: { x: event.clientX, y: event.clientY },
		};
		onDragging( true );
	};

	const onMove = ( event: React.PointerEvent< HTMLElement > ) => {
		const current = session.current;
		if ( ! current ) {
			return;
		}
		current.last = { x: event.clientX, y: event.clientY };
		if ( current.frame ) {
			return;
		}
		
		current.frame = requestAnimationFrame( () => {
			current.frame = 0;
			apply(
				current.side,
				sizeAt( current, current.last.x, current.last.y )
			);
		} );
	};

	const onUp = ( event: React.PointerEvent< HTMLElement > ) => {
		const current = session.current;
		if ( ! current ) {
			return;
		}
		if ( current.frame ) {
			
			cancelAnimationFrame( current.frame );
			apply(
				current.side,
				sizeAt( current, event.clientX, event.clientY )
			);
		}
		session.current = null;
		if ( event.currentTarget.hasPointerCapture( event.pointerId ) ) {
			event.currentTarget.releasePointerCapture( event.pointerId );
		}
		onDragging( false );
	};

	const reset = ( side: Side ) => {
		const state = getEditorStore().getState();
		if ( side === 'bottom' ) {
			state.setViewport( { ...state.viewport, height: null } );
			return;
		}
		state.setViewport( { ...state.viewport, width: null } );
		state.followDevice( state.manualDevice );
	};

	const onKey = ( side: Side, event: React.KeyboardEvent ) => {
		const step = event.shiftKey ? KEY_STEP_BIG : KEY_STEP;
		const keys: Record< string, number > =
			side === 'bottom'
				? { ArrowDown: step, ArrowUp: -step }
				: { ArrowRight: step, ArrowLeft: -step };
		const change = keys[ event.key ];
		if ( change === undefined ) {
			return;
		}
		event.preventDefault();
		apply(
			side,
			clampSize( ( side === 'bottom' ? height : width ) + change )
		);
	};

	const handle = ( side: Side ) => {
		const vertical = side === 'bottom';
		const label = vertical
			? __( 'Page height', 'blubiq' )
			: __( 'Page width', 'blubiq' );
		
		const mouseOnly = side === 'left';
		
		const tip = vertical
			? __(
					'Drag to lengthen or shorten the page. Double-click: full height.',
					'blubiq'
				)
			: __(
					'Drag to widen or narrow the page. Double-click: the device width.',
					'blubiq'
				);
		const sides: Record< Side, 'left' | 'right' | 'top' > = {
			left: 'left',
			right: 'right',
			bottom: 'top',
		};
		return (
			<Tooltip text={ tip } side={ sides[ side ] } wrap contents>
				{   }
				{ /* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */ }
				<div
					className={ `zz-canvas__handle zz-canvas__handle--${ side }` }
					role="separator"
					aria-orientation={ vertical ? 'horizontal' : 'vertical' }
					aria-label={ label }
					aria-valuemin={ VIEWPORT_MIN }
					aria-valuemax={ VIEWPORT_MAX }
					aria-valuenow={ Math.round( vertical ? height : width ) }
					aria-hidden={ mouseOnly || undefined }
					tabIndex={ mouseOnly ? -1 : 0 }
					onPointerDown={ ( event ) => onDown( side, event ) }
					onPointerMove={ onMove }
					onPointerUp={ onUp }
					onPointerCancel={ onUp }
					onDoubleClick={ () => reset( side ) }
					onKeyDown={ ( event ) => onKey( side, event ) }
				>
					<span className="zz-canvas__grip" />
				</div>
			</Tooltip>
		);
	};

	return (
		<>
			{ handle( 'left' ) }
			{ handle( 'right' ) }
			{ handle( 'bottom' ) }
		</>
	);
}

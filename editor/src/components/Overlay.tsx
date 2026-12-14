import { useEffect, useRef, useState } from 'react';
import { __ } from '../i18n';
import type { Rect } from '../canvas/useNodeRect';
import {
	fittingEdges,
	type ResizeEdge,
	type ResizeSession,
} from '../canvas/resize';
import { reducedMotion } from '../ui/easing';
import { Icon } from '../ui/Icon';
import { keys, NODE_KEYS } from '../ui/shortcuts';
import { Tooltip } from '../ui/Tooltip';
import './overlay-motion.css';

interface OverlayProps {
	rect: Rect | null;
	label: string;
	



	variant: 'hover' | 'selected' | 'site' | 'page';
	 
	scale?: number;
	



	glideKey?: string | null;
	 
	warning?: string;
	



	outside?: boolean;
	 
	onHandlePointerDown?: ( event: React.PointerEvent< HTMLElement > ) => void;
	 
	resize?: {
		edges: ResizeEdge[];
		 
		height?: 'minHeight' | 'height';
		onStart: (
			edge: ResizeEdge,
			event: React.PointerEvent< HTMLElement >
		) => void;
		 
		session: ResizeSession | null;
		 
		onReset?: ( edge: ResizeEdge ) => void;
	};
	 
	actions?: {
		 
		onDuplicate?: () => void;
		 
		onAdd?: () => void;
		 
		addLabel?: string;
		onDelete?: () => void;
		 
		onTryPopup?: () => void;
		onMenu: ( x: number, y: number ) => void;
	};
}

 
const ICONS = {
	popup: 'eye',
	add: 'plus',
	duplicate: 'copy',
	menu: 'ellipsis',
	delete: 'trash',
};

 
const Grip = () => (
	<svg
		className="zz-overlay__grip"
		width="8"
		height="12"
		viewBox="0 0 8 12"
		aria-hidden="true"
	>
		{ [ 2, 6, 10 ].map( ( cy ) =>
			[ 2, 6 ].map( ( cx ) => (
				<circle key={ `${ cx }-${ cy }` } cx={ cx } cy={ cy } r="1.2" />
			) )
		) }
	</svg>
);







const resizeTip = ( edge: ResizeEdge, height?: 'minHeight' | 'height' ) => {
	if ( edge !== 'bottom' ) {
		return __( 'Drag to change the width', 'blubiq' );
	}
	return height === 'height'
		? __(
				'Drag to change the height. Double-click: starting height.',
				'blubiq'
			)
		: __(
				'Drag to change the minimum height. Double-click: removes the minimum height.',
				'blubiq'
			);
};






const COMPACT_HEIGHT = 160;

 
const ROOM_ABOVE = 40;










export function labelAbove(
	rect: Rect,
	scale: number,
	outside = false
): boolean {
	return (
		rect.height * scale < COMPACT_HEIGHT ||
		( outside && rect.top * scale >= ROOM_ABOVE )
	);
}










export function labelBelow(
	rect: Rect,
	scale: number,
	outside = false
): boolean {
	return labelAbove( rect, scale, outside ) && rect.top * scale < ROOM_ABOVE;
}

 
export const GLIDE_MS = 200;













export function useGlide( key: string | null | undefined ): boolean {
	const last = useRef( key );
	const [ gliding, setGliding ] = useState( false );
	useEffect( () => {
		const before = last.current;
		last.current = key;
		if ( ! before || ! key || before === key || reducedMotion() ) {
			setGliding( false );
			return undefined;
		}
		setGliding( true );
		const timer = setTimeout( () => setGliding( false ), GLIDE_MS + 60 );
		return () => clearTimeout( timer );
	}, [ key ] );
	return gliding;
}

 
export function Overlay( {
	rect,
	label,
	variant,
	scale = 1,
	glideKey,
	warning,
	outside,
	onHandlePointerDown,
	actions,
	resize,
}: OverlayProps ) {
	const gliding = useGlide( glideKey );
	if ( ! rect ) {
		return null;
	}
	return (
		<div
			className={ `zz-overlay zz-overlay--${ variant }${
				labelAbove( rect, scale, outside ) ? ' is-compact' : ''
			}${ labelBelow( rect, scale, outside ) ? ' is-below' : '' }${
				gliding ? ' is-gliding' : ''
			}` }
			style={ {
				top: rect.top,
				left: rect.left,
				width: rect.width,
				height: rect.height,
			} }
		>
			<Tooltip
				text={
					onHandlePointerDown ? __( 'Drag to move', 'blubiq' ) : ''
				}
				side="top"
				contents
			>
				<span
					className={ `zz-overlay__label${
						onHandlePointerDown ? ' zz-overlay__label--handle' : ''
					}` }
					style={
						scale !== 1 ? { scale: String( 1 / scale ) } : undefined
					}
					onPointerDown={ onHandlePointerDown }
				>
					{ onHandlePointerDown && <Grip /> }
					{ label }
					{ warning && (
						<span className="zz-overlay__warn">
							<Icon name="triangle-alert" size={ 12 } />
							{ warning }
						</span>
					) }
				</span>
			</Tooltip>
			{   }
			{ ( resize
				? fittingEdges(
						resize.edges,
						rect.width * scale,
						rect.height * scale
					)
				: []
			).map( ( edge ) => (
				
				<Tooltip
					key={ edge }
					side={ edge }
					wrap
					contents
					text={ resizeTip( edge, resize?.height ) }
				>
					<span
						className={ `zz-overlay__resize zz-overlay__resize--${ edge }${
							resize?.session?.edge === edge ? ' is-active' : ''
						}` }
						style={
							scale !== 1
								? ( {
										'--zz-resize-scale': String(
											1 / scale
										),
									} as React.CSSProperties )
								: undefined
						}
						onPointerDown={ ( event ) => {
							if ( event.button === 0 ) {
								event.preventDefault();
								event.stopPropagation();
								resize?.onStart( edge, event );
							}
						} }
						onDoubleClick={
							edge === 'bottom' && resize?.onReset
								? ( event ) => {
										event.preventDefault();
										event.stopPropagation();
										resize.onReset?.( edge );
									}
								: undefined
						}
					/>
				</Tooltip>
			) ) }
			{ resize?.session && (
				<span
					className={ `zz-overlay__size zz-overlay__size--${ resize.session.edge }` }
					style={
						scale !== 1 ? { scale: String( 1 / scale ) } : undefined
					}
				>
					{ resize.session.value }
				</span>
			) }
			{ actions && (
				<span
					className="zz-overlay__actions"
					style={
						scale !== 1 ? { scale: String( 1 / scale ) } : undefined
					}
				>
					{ (
						[
							[
								'popup',
								__( 'Try the popup', 'blubiq' ),
								actions.onTryPopup,
							],
							[
								'duplicate',
								`${ __( 'Duplicate', 'blubiq' ) } (${ keys(
									NODE_KEYS.duplicate
								) })`,
								actions.onDuplicate,
							],
							[
								'add',
								actions.addLabel ??
									__( 'Add a widget', 'blubiq' ),
								actions.onAdd,
							],
							[ 'menu', __( 'More actions', 'blubiq' ), null ],
							[
								'delete',
								`${ __( 'Delete', 'blubiq' ) } (${ keys(
									'delete'
								) })`,
								actions.onDelete,
							],
						] as const
					 )
						.filter(
							( [ key, , onClick ] ) => key === 'menu' || onClick
						)
						.map( ( [ key, title, onClick ] ) => (
							
							<Tooltip
								key={ key }
								text={ title }
								side="top"
								contents
							>
								<button
									type="button"
									className={ `zz-overlay__action${
										key === 'delete'
											? ' zz-overlay__action--danger'
											: ''
									}` }
									aria-label={ title }
									aria-haspopup={
										key === 'menu' ? 'menu' : undefined
									}
									tabIndex={ -1 }
									onPointerDown={ ( event ) =>
										event.stopPropagation()
									}
									onClick={ ( event ) => {
										if ( onClick ) {
											onClick();
											return;
										}
										const box =
											event.currentTarget.getBoundingClientRect();
										actions.onMenu( box.left, box.bottom );
									} }
								>
									<Icon name={ ICONS[ key ] } size={ 16 } />
								</button>
							</Tooltip>
						) ) }
				</span>
			) }
		</div>
	);
}









import { useEffect, useState } from 'react';
import { __ } from '../i18n';
import { Tooltip } from './Tooltip';

 
export interface PanelSpec {
	key: string;
	min: number;
	max: number;
	initial: number;
	side: 'left' | 'right';
	 
	cssVar: string;
}

export const PANEL_MIN = 300;
export const PANEL_MAX = 640;
export const PANEL_DEFAULT = 352;

export const LEFT_PANEL: PanelSpec = {
	key: 'blubiq:left-width',
	min: PANEL_MIN,
	max: PANEL_MAX,
	initial: PANEL_DEFAULT,
	side: 'left',
	cssVar: '--zz-left-width',
};

export const RIGHT_PANEL: PanelSpec = {
	key: 'blubiq:right-width',
	min: 280,
	max: 640,
	initial: 340,
	side: 'right',
	cssVar: '--zz-right-width',
};

const STEP = 16;

export const clampWidth = ( width: number, spec = LEFT_PANEL ): number =>
	Math.round( Math.min( spec.max, Math.max( spec.min, width ) ) );

export function readPanelWidth( spec = LEFT_PANEL ): number {
	try {
		const saved = Number( window.localStorage.getItem( spec.key ) );
		return saved ? clampWidth( saved, spec ) : spec.initial;
	} catch {
		return spec.initial;
	}
}

function savePanelWidth( width: number, spec: PanelSpec ): void {
	try {
		window.localStorage.setItem( spec.key, String( width ) );
	} catch {}
}

 
export function usePanelWidth(
	spec = LEFT_PANEL
): [ number, ( width: number, save?: boolean ) => void ] {
	const [ width, setWidth ] = useState( () => readPanelWidth( spec ) );
	useEffect( () => {
		document.body.style.setProperty( spec.cssVar, `${ width }px` );
	}, [ width, spec ] );
	const update = ( next: number, save = true ) => {
		const clamped = clampWidth( next, spec );
		setWidth( clamped );
		if ( save ) {
			savePanelWidth( clamped, spec );
		}
	};
	return [ width, update ];
}

export function PanelResizer( {
	width,
	onResize,
	spec = LEFT_PANEL,
}: {
	width: number;
	onResize: ( width: number, save?: boolean ) => void;
	spec?: PanelSpec;
} ) {
	
	const sign = spec.side === 'right' ? -1 : 1;
	return (
		<Tooltip
			text={ __(
				'Drag to widen or narrow. Double-click: initial width.',
				'blubiq'
			) }
			side={ spec.side === 'right' ? 'left' : 'right' }
			wrap
			contents
		>
			{   }
			{ /* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */ }
			<div
				className={ `zz-resizer${
					spec.side === 'right' ? ' zz-resizer--right' : ''
				}` }
				role="separator"
				aria-orientation="vertical"
				aria-label={ __( 'Panel width', 'blubiq' ) }
				aria-valuenow={ width }
				aria-valuemin={ spec.min }
				aria-valuemax={ spec.max }
				tabIndex={ 0 }
				onPointerDown={ ( event ) => {
					if ( event.button !== 0 ) {
						return;
					}
					event.preventDefault();
					const target = event.currentTarget;
					const start = event.clientX;
					const from = width;
					let last = from;
					target.setPointerCapture( event.pointerId );
					
					document.body.classList.add( 'zz-resizing' );
					const move = ( e: PointerEvent ) => {
						last = from + sign * ( e.clientX - start );
						onResize( last, false );
					};
					const up = () => {
						onResize( last );
						document.body.classList.remove( 'zz-resizing' );
						target.removeEventListener( 'pointermove', move );
						target.removeEventListener( 'pointerup', up );
						target.removeEventListener( 'pointercancel', up );
					};
					target.addEventListener( 'pointermove', move );
					target.addEventListener( 'pointerup', up );
					target.addEventListener( 'pointercancel', up );
				} }
				onDoubleClick={ () => onResize( spec.initial ) }
				onKeyDown={ ( event ) => {
					const keys: Record< string, number > = {
						ArrowLeft: width - sign * STEP,
						ArrowRight: width + sign * STEP,
						Home: spec.initial,
						End: spec.max,
					};
					if ( event.key in keys ) {
						event.preventDefault();
						onResize( keys[ event.key ] );
					}
				} }
			/>
		</Tooltip>
	);
}

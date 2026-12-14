







import { useRef, useState } from 'react';
import { __ } from '../i18n';
import { Tooltip } from './Tooltip';
import './resize-handle.css';

 
const MIN = 44;

export function ResizeHandle( {
	target,
	content,
	min = MIN,
}: {
	 
	target: () => HTMLElement | null;
	



	content?: ( el: HTMLElement ) => number;
	min?: number;
} ) {
	const start = useRef< { y: number; height: number } | null >( null );
	const fitted = useRef( false );
	
	const [ now, setNow ] = useState( min );
	const label = __(
		'Drag to lengthen the field. Double-click: as large as the text',
		'blubiq'
	);

	const setHeight = ( el: HTMLElement, height: number ) => {
		const next = Math.max( min, Math.round( height ) );
		el.style.maxHeight = 'none';
		el.style.height = `${ next }px`;
		setNow( next );
	};

	 
	const measure = ( el: HTMLElement | null ) => {
		if ( el ) {
			setNow( Math.round( el.getBoundingClientRect().height ) );
		}
	};

	 
	const fit = () => {
		const el = target();
		if ( ! el ) {
			return;
		}
		if ( fitted.current ) {
			fitted.current = false;
			el.style.removeProperty( 'height' );
			el.style.removeProperty( 'max-height' );
			measure( el );
			return;
		}
		
		el.style.height = 'auto';
		el.style.maxHeight = 'none';
		const borders = el.offsetHeight - el.clientHeight;
		setHeight(
			el,
			( content ? content( el ) : el.scrollHeight ) + borders
		);
		fitted.current = true;
	};

	return (
		<Tooltip text={ label } side="top" contents>
			{   }
			{ /* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */ }
			<span
				className="zz-resize-handle"
				role="separator"
				aria-orientation="horizontal"
				aria-label={ label }
				aria-valuenow={ now }
				aria-valuemin={ min }
				tabIndex={ 0 }
				onFocus={ () => measure( target() ) }
				onPointerDown={ ( event ) => {
					const el = target();
					if ( ! el || event.button !== 0 ) {
						return;
					}
					event.preventDefault();
					event.currentTarget.setPointerCapture( event.pointerId );
					start.current = {
						y: event.clientY,
						height: el.getBoundingClientRect().height,
					};
				} }
				onPointerMove={ ( event ) => {
					const el = target();
					if ( ! el || ! start.current ) {
						return;
					}
					fitted.current = false;
					setHeight(
						el,
						start.current.height + event.clientY - start.current.y
					);
				} }
				onPointerUp={ () => {
					start.current = null;
				} }
				onDoubleClick={ fit }
				onKeyDown={ ( event ) => {
					const el = target();
					if ( ! el ) {
						return;
					}
					if (
						event.key === 'ArrowDown' ||
						event.key === 'ArrowUp'
					) {
						event.preventDefault();
						fitted.current = false;
						setHeight(
							el,
							el.getBoundingClientRect().height +
								( event.key === 'ArrowDown' ? 24 : -24 )
						);
					} else if ( event.key === 'Enter' ) {
						event.preventDefault();
						fit();
					}
				} }
			>
				<svg
					viewBox="0 0 12 12"
					width="12"
					height="12"
					aria-hidden="true"
				>
					<path
						d="M11 4 4 11M11 8 8 11"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.5"
						strokeLinecap="round"
					/>
				</svg>
			</span>
		</Tooltip>
	);
}

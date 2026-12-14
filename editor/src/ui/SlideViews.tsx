














import { useEffect, useRef, useState } from 'react';
import './slide-views.css';

 
export const SLIDE_MS = 300;

export function SlideViews( {
	view,
	order,
	children,
	className,
}: {
	 
	view: string;
	 
	order: string[];
	 
	children: React.ReactNode;
	className?: string;
} ) {
	const [ shown, setShown ] = useState( view );
	const [ leaving, setLeaving ] = useState< {
		key: string;
		dir: 1 | -1;
	} | null >( null );
	const cache = useRef< Record< string, React.ReactNode > >( {} );
	const timer = useRef< ReturnType< typeof setTimeout > >( undefined );

	
	
	if ( view === shown ) {
		cache.current[ view ] = children;
	}

	if ( view !== shown ) {
		const dir = order.indexOf( view ) >= order.indexOf( shown ) ? 1 : -1;
		setLeaving( { key: shown, dir } );
		setShown( view );
		cache.current[ view ] = children;
	}

	useEffect( () => {
		if ( ! leaving ) {
			return undefined;
		}
		clearTimeout( timer.current );
		timer.current = setTimeout( () => setLeaving( null ), SLIDE_MS + 40 );
		return () => clearTimeout( timer.current );
	}, [ leaving ] );

	return (
		<div
			className={ `zz-slide${ className ? ` ${ className }` : '' }` }
			data-moving={ leaving ? 'true' : undefined }
		>
			{ leaving && (
				<div
					key={ `view-${ leaving.key }` }
					className="zz-slide__pane is-leaving"
					data-dir={ leaving.dir }
					aria-hidden="true"
					
					ref={ ( el ) => el?.setAttribute( 'inert', '' ) }
				>
					{ cache.current[ leaving.key ] }
				</div>
			) }
			<div
				key={ `view-${ shown }` }
				
				ref={ ( el ) => el?.removeAttribute( 'inert' ) }
				className={ `zz-slide__pane${ leaving ? ' is-entering' : '' }` }
				data-dir={ leaving?.dir }
			>
				{ children }
			</div>
		</div>
	);
}

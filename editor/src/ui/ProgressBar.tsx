




import { useEffect, useRef, useState } from 'react';
import { nextProgress, PROGRESS_START } from './progress';
import './progress.css';

 
const DELAY_MS = 180;
 
const STEP_MS = 250;
 
const FINISH_MS = 520;

type Phase = 'hidden' | 'run' | 'done';

export function ProgressBar( { busy }: { busy: boolean } ) {
	const [ phase, setPhase ] = useState< Phase >( 'hidden' );
	const [ value, setValue ] = useState( 0 );
	
	const shown = useRef( false );

	useEffect( () => {
		if ( busy ) {
			let wait: ReturnType< typeof setTimeout > | undefined;
			let step: ReturnType< typeof setInterval > | undefined;
			const begin = () => {
				shown.current = true;
				setPhase( 'run' );
				setValue( ( current ) =>
					current >= 100
						? PROGRESS_START
						: Math.max( current, PROGRESS_START )
				);
				step = setInterval(
					() =>
						setValue( ( current ) =>
							nextProgress( current, Math.random() )
						),
					STEP_MS
				);
			};
			if ( shown.current ) {
				begin();
			} else {
				wait = setTimeout( begin, DELAY_MS );
			}
			return () => {
				clearTimeout( wait );
				clearInterval( step );
			};
		}
		
		if ( ! shown.current ) {
			return undefined;
		}
		setPhase( 'done' );
		setValue( 100 );
		const hide = setTimeout( () => {
			shown.current = false;
			setPhase( 'hidden' );
			setValue( 0 );
		}, FINISH_MS );
		return () => clearTimeout( hide );
	}, [ busy ] );

	return (
		<div className={ `zz-progress is-${ phase }` } aria-hidden="true">
			<span
				className="zz-progress__bar"
				style={ { transform: `scaleX(${ value / 100 })` } }
			/>
		</div>
	);
}

















import { createPortal } from 'react-dom';
import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from 'react';
import {
	placeTooltip,
	tipLayer,
	type Placement,
	type Side,
} from './tooltipPlacement';
import './tooltip.css';

 
export const TOOLTIP_MS = 160;

 
let lastClosed = 0;

 
let closeOpen: ( () => void ) | null = null;

type Phase = 'closed' | 'measure' | 'enter' | 'open' | 'leave';

export function Tooltip( {
	text,
	side = 'bottom',
	delay = 400,
	className,
	wrap = false,
	contents = false,
	open: forceOpen,
	tone,
	children,
}: {
	text: React.ReactNode;
	side?: Side;
	 
	delay?: number;
	className?: string;
	 
	wrap?: boolean;
	




	contents?: boolean;
	



	open?: boolean;
	 
	tone?: 'success';
	children: React.ReactNode;
} ) {
	const host = useRef< HTMLSpanElement >( null );
	const bubble = useRef< HTMLSpanElement >( null );
	const [ phase, setPhase ] = useState< Phase >( 'closed' );
	const [ place, setPlace ] = useState< Placement | null >( null );
	const timer = useRef< ReturnType< typeof setTimeout > >( undefined );
	const [ focused, setFocused ] = useState( false );
	const forced = useRef( false );

	const clear = () => clearTimeout( timer.current );

	const open = useCallback(
		( wait: number ) => {
			clear();
			const run = () => {
				
				if ( closeOpen && closeOpen !== closeRef.current ) {
					closeOpen();
				}
				closeOpen = closeRef.current;
				setPlace( null );
				setPhase( 'measure' );
			};
			timer.current = setTimeout( run, wait );
		},
		[ setPhase ]
	);

	const close = useCallback( () => {
		
		if ( forced.current ) {
			return;
		}
		clear();
		if ( closeOpen === closeRef.current ) {
			closeOpen = null;
		}
		setPhase( ( current ) => {
			if ( current === 'closed' ) {
				return current;
			}
			lastClosed = Date.now();
			return 'leave';
		} );
	}, [] );

	
	
	
	const measure = useCallback( () => {
		if ( ! host.current || ! bubble.current ) {
			return;
		}
		
		
		const target = (
			host.current.firstElementChild ?? host.current
		).getBoundingClientRect();
		setPlace(
			placeTooltip( {
				target,
				size: {
					width: bubble.current.offsetWidth,
					height: bubble.current.offsetHeight,
				},
				screen: {
					width: document.documentElement.clientWidth,
					height: document.documentElement.clientHeight,
				},
				side,
			} )
		);
	}, [ side ] );

	
	useLayoutEffect( () => {
		if ( phase !== 'measure' ) {
			return;
		}
		measure();
		setPhase( 'enter' );
	}, [ phase, text, measure ] );

	
	useLayoutEffect( () => {
		if ( phase === 'open' ) {
			measure();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps -- Solo al cambio del testo.
	}, [ text ] );

	
	useEffect( () => {
		if ( forceOpen ) {
			forced.current = true;
			open( 0 );
		} else if ( forced.current ) {
			forced.current = false;
			close();
		}
	}, [ forceOpen, open, close ] );

	useEffect( () => {
		if ( phase === 'enter' ) {
			
			const frame = requestAnimationFrame( () => setPhase( 'open' ) );
			return () => cancelAnimationFrame( frame );
		}
		if ( phase === 'leave' ) {
			const done = setTimeout( () => setPhase( 'closed' ), TOOLTIP_MS );
			return () => clearTimeout( done );
		}
		return undefined;
	}, [ phase ] );

	
	useEffect( () => {
		if ( phase === 'closed' ) {
			return undefined;
		}
		const onKey = ( event: KeyboardEvent ) => {
			if ( event.key === 'Escape' ) {
				close();
			}
		};
		
		
		
		
		const away = ( event: PointerEvent ) => {
			if ( event.pointerType === 'touch' ) {
				return;
			}
			const target =
				event.type === 'pointerout'
					? event.relatedTarget
					: event.target;
			if (
				! ( target instanceof Node ) ||
				! host.current?.contains( target )
			) {
				setFocused( false );
				close();
			}
		};
		document.addEventListener( 'keydown', onKey );
		document.addEventListener( 'pointermove', away, { passive: true } );
		document.addEventListener( 'pointerout', away, { passive: true } );
		window.addEventListener( 'blur', close );
		window.addEventListener( 'resize', close );
		window.addEventListener( 'scroll', close, true );
		return () => {
			document.removeEventListener( 'keydown', onKey );
			document.removeEventListener( 'pointermove', away );
			document.removeEventListener( 'pointerout', away );
			window.removeEventListener( 'blur', close );
			window.removeEventListener( 'resize', close );
			window.removeEventListener( 'scroll', close, true );
		};
	}, [ phase, close ] );

	const closeRef = useRef( close );
	closeRef.current = close;

	useEffect(
		() => () => {
			clear();
			if ( closeOpen === closeRef.current ) {
				closeOpen = null;
			}
		},
		[]
	);

	const onEnter = () => {
		
		if ( ! text ) {
			return;
		}
		
		open( Date.now() - lastClosed < 300 ? 0 : delay );
	};
	
	const onFocus = ( event: React.FocusEvent ) => {
		if (
			text &&
			( event.target as HTMLElement ).matches( ':focus-visible' )
		) {
			setFocused( true );
			open( 0 );
		}
	};

	const visible = phase !== 'closed';
	return (
		
		// eslint-disable-next-line jsx-a11y/no-static-element-interactions
		<span
			ref={ host }
			className={ `zz-tip-host${
				contents ? ' zz-tip-host--contents' : ''
			}${ className ? ` ${ className }` : '' }` }
			onMouseEnter={ onEnter }
			onMouseLeave={ () => {
				if ( ! focused ) {
					close();
				}
			} }
			onFocus={ onFocus }
			onBlur={ () => {
				setFocused( false );
				close();
			} }
			onMouseDown={ close }
		>
			{ children }
			{ visible &&
				createPortal(
					<span
						ref={ bubble }
						className={ `zz-tip${ wrap ? ' zz-tip--wrap' : '' }${
							tone === 'success' ? ' zz-tip--success' : ''
						}` }
						data-phase={ phase }
						data-side={ place?.side ?? side }
						aria-hidden="true"
						style={
							{
								left: place?.x ?? 0,
								top: place?.y ?? 0,
								'--zz-tip-along': `${ place?.along ?? 0 }px`,
							} as React.CSSProperties
						}
					>
						<span className="zz-tip__box">
							{ text }
							<span className="zz-tip__arrow" />
						</span>
					</span>,
					tipLayer( host.current )
				) }
		</span>
	);
}

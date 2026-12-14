









import {
	type RefObject,
	type CSSProperties,
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from 'react';
import { easeOutCubic, reducedMotion } from './easing';
import './motion.css';

export { easeOutCubic, reducedMotion };










export function useTween(
	values: number[],
	duration = 700,
	fromZero = true
): number[] {
	const [ shown, setShown ] = useState< number[] >( () =>
		reducedMotion() || ! fromZero ? values : values.map( () => 0 )
	);
	const current = useRef( shown );
	const frame = useRef( 0 );
	const key = values.join( ',' );
	useEffect( () => {
		const from = values.map( ( _, i ) => current.current[ i ] ?? 0 );
		if (
			reducedMotion() ||
			duration <= 0 ||
			values.every( ( value, i ) => value === from[ i ] )
		) {
			current.current = values;
			setShown( values );
			return;
		}
		const start = performance.now();
		const step = ( now: number ) => {
			const p = Math.min( 1, ( now - start ) / duration );
			const eased = easeOutCubic( p );
			const next = values.map(
				( value, i ) => from[ i ] + ( value - from[ i ] ) * eased
			);
			current.current = next;
			setShown( next );
			if ( p < 1 ) {
				frame.current = window.requestAnimationFrame( step );
			}
		};
		frame.current = window.requestAnimationFrame( step );
		return () => window.cancelAnimationFrame( frame.current );
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ key, duration ] );
	return shown.length === values.length
		? shown
		: values.map( ( _, i ) => shown[ i ] ?? 0 );
}







export function useCountUp( value: number, duration = 900 ): number {
	return useTween( [ Number.isFinite( value ) ? value : 0 ], duration )[ 0 ];
}












export function CountUp( {
	value,
	format = ( n ) => String( Math.round( n ) ),
	duration = 900,
	className,
}: {
	value: number;
	format?: ( value: number ) => string;
	duration?: number;
	className?: string;
} ) {
	const shown = useCountUp( value, duration );
	return (
		<span className={ className }>
			<span aria-hidden="true">{ format( shown ) }</span>
			<span className="screen-reader-text">{ format( value ) }</span>
		</span>
	);
}

 
const ACTIVE =
	'[aria-selected="true"], [aria-checked="true"], [aria-current="page"], [data-active="true"], .is-active';













export function useSlider< T extends HTMLElement >(
	deps: unknown[]
): [ RefObject< T | null >, CSSProperties | null ] {
	const ref = useRef< T >( null );
	const [ box, setBox ] = useState< CSSProperties | null >( null );
	const measure = useCallback( () => {
		const list = ref.current;
		const active = list?.querySelector< HTMLElement >( ACTIVE );
		
		const parent = active?.parentElement;
		const own =
			parent === list ||
			( !! parent?.classList.contains( 'zz-tip-host--contents' ) &&
				parent.parentElement === list );
		if ( ! list || ! active || ! own ) {
			setBox( ( prev ) => ( prev === null ? prev : null ) );
			return;
		}
		const next = {
			left: active.offsetLeft,
			top: active.offsetTop,
			width: active.offsetWidth,
			height: active.offsetHeight,
		};
		setBox( ( prev ) =>
			prev &&
			prev.left === next.left &&
			prev.top === next.top &&
			prev.width === next.width &&
			prev.height === next.height
				? prev
				: next
		);
	}, [] );
	// eslint-disable-next-line react-hooks/exhaustive-deps
	useLayoutEffect( measure, deps );
	useEffect( () => {
		const list = ref.current;
		if ( ! list || typeof ResizeObserver === 'undefined' ) {
			return;
		}
		const observer = new ResizeObserver( measure );
		observer.observe( list );
		list.querySelectorAll(
			':scope > *, :scope > .zz-tip-host--contents > *'
		).forEach( ( child ) => observer.observe( child ) );
		return () => observer.disconnect();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ measure, ...deps ] );
	return [ ref, box ];
}









export function SliderMark( {
	box,
	className = '',
}: {
	box: CSSProperties | null;
	className?: string;
} ) {
	if ( ! box ) {
		return null;
	}
	return (
		<span
			className={ `zz-slider-mark ${ className }`.trim() }
			style={ box }
			aria-hidden="true"
		/>
	);
}

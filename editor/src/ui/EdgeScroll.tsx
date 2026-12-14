







import { useEffect, useRef, useState } from 'react';
import { __ } from '../i18n';
import { centerOn, edges } from '../admin/edgeScroll';
import { reducedMotion } from './easing';

type DivProps = React.HTMLAttributes< HTMLDivElement >;










export function EdgeScroll( {
	className,
	active = '[data-active="true"]',
	children,
	frame = '',
	...rest
}: DivProps & {
	className: string;
	active?: string;
	 
	frame?: string;
} ) {
	const ref = useRef< HTMLDivElement >( null );
	const [ fade, setFade ] = useState( { left: false, right: false } );

	useEffect( () => {
		const list = ref.current;
		if ( ! list ) {
			return undefined;
		}
		const update = () =>
			setFade( ( prev ) => {
				const next = edges(
					list.scrollLeft,
					list.clientWidth,
					list.scrollWidth
				);
				return prev.left === next.left && prev.right === next.right
					? prev
					: next;
			} );
		const current = list.querySelector< HTMLElement >( active );
		if ( current ) {
			list.scrollLeft = centerOn(
				current.offsetLeft,
				current.offsetWidth,
				list.clientWidth,
				list.scrollWidth
			);
		}
		update();
		list.addEventListener( 'scroll', update, { passive: true } );
		const observer =
			typeof ResizeObserver === 'undefined'
				? null
				: new ResizeObserver( update );
		observer?.observe( list );
		if ( list.firstElementChild ) {
			observer?.observe( list.firstElementChild );
		}
		return () => {
			list.removeEventListener( 'scroll', update );
			observer?.disconnect();
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [] );

	const scroll = ( side: -1 | 1 ) =>
		ref.current?.scrollBy( {
			left: side * ref.current.clientWidth * 0.7,
			behavior: reducedMotion() ? 'auto' : 'smooth',
		} );

	
	return (
		<div
			className={ `zz-edge-scroll ${ frame }`.trim() }
			data-fade-left={ String( fade.left ) }
			data-fade-right={ String( fade.right ) }
		>
			<button
				type="button"
				className="zz-edge-scroll__btn zz-edge-scroll__btn--prev"
				tabIndex={ -1 }
				aria-hidden="true"
				aria-label={ __( 'More items on the left', 'blubiq' ) }
				onClick={ () => scroll( -1 ) }
			/>
			<div ref={ ref } className={ className } { ...rest }>
				{ children }
			</div>
			<button
				type="button"
				className="zz-edge-scroll__btn zz-edge-scroll__btn--next"
				tabIndex={ -1 }
				aria-hidden="true"
				aria-label={ __( 'More items on the right', 'blubiq' ) }
				onClick={ () => scroll( 1 ) }
			/>
		</div>
	);
}

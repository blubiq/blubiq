










import { easeOutCubic, reducedMotion } from '../ui/easing';
import { uiLocale } from '../ui/locale';

 
const EXIT_MS = 320;







export function enhanceCommentsChart( root: ParentNode ): void {
	root.querySelectorAll< HTMLElement >( '.zz-cdash__plot' ).forEach(
		( plot ) => {
			const tip = document.createElement( 'div' );
			tip.className = 'zz-dash-tip';
			tip.hidden = true;
			
			tip.setAttribute( 'aria-hidden', 'true' );
			plot.append( tip );
			plot.querySelectorAll< SVGGElement >( 'g[data-zz-day]' ).forEach(
				( group ) => {
					group.querySelector( 'title' )?.remove();
					const show = () => {
						const day = document.createElement( 'strong' );
						day.textContent = group.dataset.zzDay ?? '';
						const lines = ( group.dataset.zzTip ?? '' )
							.split( '\n' )
							.filter( Boolean )
							.map( ( line ) => {
								const span = document.createElement( 'span' );
								span.textContent = line;
								return span;
							} );
						tip.replaceChildren( day, ...lines );
						const hit = group
							.querySelector( '.zz-cdash__hit' )
							?.getBoundingClientRect();
						if ( ! hit ) {
							return;
						}
						const box = plot.getBoundingClientRect();
						const bars = Array.from(
							group.querySelectorAll( '.zz-cdash__bar' )
						).map( ( bar ) => bar.getBoundingClientRect().top );
						const top = bars.length
							? Math.min( ...bars )
							: hit.bottom;
						const left = hit.left - box.left + hit.width / 2;
						tip.style.left = `${ Math.min(
							Math.max( left, 80 ),
							box.width - 80
						) }px`;
						tip.style.top = `${ Math.max( top - box.top - 8, 0 ) }px`;
						tip.hidden = false;
						group.classList.add( 'is-active' );
					};
					const hide = () => {
						tip.hidden = true;
						group.classList.remove( 'is-active' );
					};
					group.addEventListener( 'pointerenter', show );
					group.addEventListener( 'pointerleave', hide );
				}
			);
		}
	);
}

 
const counting = new WeakMap< HTMLElement, number >();








export function countUpNumbers( root: ParentNode ): void {
	if ( reducedMotion() ) {
		return;
	}
	const number = new Intl.NumberFormat( uiLocale() );
	root.querySelectorAll< HTMLElement >( '.zz-cdash [data-zz-count]' ).forEach(
		( el ) => {
			if ( el.closest( '[hidden]' ) ) {
				return;
			}
			const target = Number( el.dataset.zzCount );
			
			el.dataset.zzFinal ??= el.textContent ?? '';
			const final = el.dataset.zzFinal;
			const pattern = number.format( target );
			if (
				! Number.isFinite( target ) ||
				target === 0 ||
				! final.includes( pattern )
			) {
				return;
			}
			const previous = counting.get( el );
			if ( previous ) {
				window.cancelAnimationFrame( previous );
			}
			const start = performance.now();
			const step = ( now: number ) => {
				const p = Math.min( 1, ( now - start ) / 900 );
				el.textContent =
					p < 1
						? final.replace(
								pattern,
								number.format(
									Math.round( target * easeOutCubic( p ) )
								)
							)
						: final;
				if ( p < 1 ) {
					counting.set( el, window.requestAnimationFrame( step ) );
				} else {
					counting.delete( el );
				}
			};
			counting.set( el, window.requestAnimationFrame( step ) );
		}
	);
}








export function periodTabs( root: ParentNode ): void {
	root.querySelectorAll< HTMLElement >( '.zz-cdash' ).forEach( ( card ) => {
		const tabs = Array.from(
			card.querySelectorAll< HTMLAnchorElement >(
				'.zz-dash__period a[data-zz-period]'
			)
		);
		const panels = Array.from(
			card.querySelectorAll< HTMLElement >(
				'.zz-cdash__period[data-zz-period]'
			)
		);
		tabs.forEach( ( tab ) => {
			tab.addEventListener( 'click', ( event ) => {
				if (
					event.button !== 0 ||
					event.metaKey ||
					event.ctrlKey ||
					event.shiftKey ||
					event.altKey
				) {
					return;
				}
				const period = tab.dataset.zzPeriod;
				const panel = panels.find(
					( each ) => each.dataset.zzPeriod === period
				);
				if ( ! panel ) {
					return;
				}
				event.preventDefault();
				if ( ! panel.hidden ) {
					return;
				}
				tabs.forEach( ( each ) => {
					const active = each === tab;
					each.classList.toggle( 'is-active', active );
					if ( active ) {
						each.setAttribute( 'aria-current', 'true' );
					} else {
						each.removeAttribute( 'aria-current' );
					}
				} );
				panels.forEach( ( each ) => {
					each.hidden = each !== panel;
				} );
				
				panel.classList.add( 'zz-view-in' );
				countUpNumbers( panel );
			} );
		} );
	} );
}








export function fluidDetails( root: ParentNode ): void {
	root.querySelectorAll< HTMLDetailsElement >(
		'details.zz-cdash__table'
	).forEach( ( details ) => {
		const summary = details.querySelector( ':scope > summary' );
		const body = details.querySelector< HTMLElement >(
			':scope > .zz-collapse'
		);
		if ( ! summary || ! body ) {
			return;
		}
		let timer = 0;
		const set = ( state: 'closed' | 'open' | 'done' ) => {
			body.classList.remove( 'is-closed', 'is-open', 'is-done' );
			body.classList.add( `is-${ state }` );
		};
		body.addEventListener( 'transitionend', ( event ) => {
			if (
				event.target === body &&
				event.propertyName === 'grid-template-rows' &&
				body.classList.contains( 'is-open' )
			) {
				
				set( 'done' );
			}
		} );
		summary.addEventListener( 'click', ( event ) => {
			event.preventDefault();
			window.clearTimeout( timer );
			const closing =
				details.open && ! details.classList.contains( 'is-closing' );
			if ( closing ) {
				
				details.classList.add( 'is-closing' );
				if ( reducedMotion() ) {
					details.open = false;
					details.classList.remove( 'is-closing' );
					return;
				}
				set( 'closed' );
				timer = window.setTimeout( () => {
					details.open = false;
					details.classList.remove( 'is-closing' );
				}, EXIT_MS );
				return;
			}
			details.classList.remove( 'is-closing' );
			if ( reducedMotion() ) {
				details.open = true;
				set( 'done' );
				return;
			}
			
			if ( ! details.open ) {
				set( 'closed' );
				details.open = true;
			}
			window.requestAnimationFrame( () =>
				window.requestAnimationFrame( () => set( 'open' ) )
			);
		} );
	} );
}

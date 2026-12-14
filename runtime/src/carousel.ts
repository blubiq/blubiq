





















 
const ENTERS = '[data-zz-motion], [data-zz-text], [data-zz-image]';

 
const DRAG_THRESHOLD = 6;

 
const DRAG_FLICK = 40;

 
export interface CarouselOptions {
	loop: boolean;
	 
	autoplay: number;
	pauseOnHover: boolean;
	drag: boolean;
}






export function carouselOptions( el: HTMLElement ): CarouselOptions {
	const seconds = Number( el.getAttribute( 'data-zz-carousel-autoplay' ) );
	return {
		loop: el.hasAttribute( 'data-zz-carousel-loop' ),
		autoplay:
			el.hasAttribute( 'data-zz-carousel-autoplay' ) &&
			Number.isFinite( seconds )
				? Math.round(
						Math.max( 2, Math.min( 20, seconds || 5 ) ) * 1000
					)
				: 0,
		pauseOnHover: ! el.hasAttribute( 'data-zz-carousel-no-hover-pause' ),
		drag: ! el.hasAttribute( 'data-zz-carousel-no-drag' ),
	};
}








function cloneOf( item: HTMLElement ): HTMLElement {
	const clone = item.cloneNode( true ) as HTMLElement;
	clone.setAttribute( 'data-zz-clone', '' );
	clone.setAttribute( 'aria-hidden', 'true' );
	clone.setAttribute( 'inert', '' );
	clone
		.querySelectorAll( '[data-zz-add-space]' )
		.forEach( ( node ) => node.remove() );
	[ clone, ...Array.from( clone.querySelectorAll< HTMLElement >( '*' ) ) ]
		.filter( ( node ) => node.attributes.length > 0 )
		.forEach( ( node ) => {
			node.removeAttribute( 'id' );
			node.removeAttribute( 'data-zz-id' );
			node.removeAttribute( 'contenteditable' );
			
			node.removeAttribute( 'data-zz-carousel' );
			if ( node.matches( ENTERS ) ) {
				node.classList.add( 'zz-in' );
			}
		} );
	return clone;
}






function keyboardFocus( target: Element ): boolean {
	try {
		return target.matches( ':focus-visible' );
	} catch {
		return true;
	}
}







export function startCarousel( el: HTMLElement ): () => void {
	const track = el.querySelector< HTMLElement >(
		':scope > .zz-carousel__track'
	);
	if ( ! track ) {
		return () => undefined;
	}
	const doc = el.ownerDocument;
	const view = doc.defaultView ?? window;
	const opts = carouselOptions( el );
	const [ prev, next ] = Array.from(
		el.querySelectorAll< HTMLButtonElement >(
			':scope > .zz-carousel__controls > .zz-carousel__arrow'
		)
	);
	const dotsBox = el.querySelector< HTMLElement >(
		':scope > .zz-carousel__controls > .zz-carousel__dots'
	);
	const pauseButton = el.querySelector< HTMLButtonElement >(
		':scope > .zz-carousel__controls > .zz-carousel__pause'
	);
	const smooth = ! view.matchMedia?.( '(prefers-reduced-motion: reduce)' )
		.matches;
	const frame = ( fn: () => void ): void => {
		if ( typeof view.requestAnimationFrame === 'function' ) {
			view.requestAnimationFrame( fn );
		} else {
			view.setTimeout( fn, 16 );
		}
	};

	 
	let items: HTMLElement[] = [];
	 
	let clones: HTMLElement[] = [];
	 
	let slides: HTMLElement[] = [];
	let dots: HTMLButtonElement[] = [];
	 
	let aim: number | null = null;
	let active = -1;
	let isStatic: boolean | null = null;

	const pos = ( slide: HTMLElement ): number =>
		slide.offsetLeft - track.offsetLeft;
	const count = (): number => items.length;
	const looping = (): boolean => clones.length > 0 && isStatic === false;
	const isClone = ( j: number ): boolean =>
		looping() && ( j < count() || j >= 2 * count() );
	 
	const real = ( j: number ): number => ( looping() ? j % count() : j );
	const twin = ( j: number ): number => count() + ( j % count() );

	 
	const jump = ( left: number ): void => {
		const before = track.style.scrollBehavior;
		track.style.scrollBehavior = 'auto';
		track.scrollLeft = left;
		track.style.scrollBehavior = before;
	};

	
	const nearest = (): number => {
		const left = track.scrollLeft;
		const list = looping() ? slides : items;
		let best = 0;
		list.forEach( ( slide, j ) => {
			if (
				Math.abs( pos( slide ) - left ) <
				Math.abs( pos( list[ best ] ) - left )
			) {
				best = j;
			}
		} );
		return best;
	};
	 
	const lastReachable = (): number => {
		const max = track.scrollWidth - track.clientWidth;
		let best = 0;
		items.forEach( ( item, i ) => {
			if (
				Math.abs( pos( item ) - max ) <
				Math.abs( pos( items[ best ] ) - max )
			) {
				best = i;
			}
		} );
		return best;
	};
	const atEnd = (): boolean =>
		track.scrollLeft >= track.scrollWidth - track.clientWidth - 1;

	 
	const normalize = ( j: number ): number => {
		if ( ! isClone( j ) ) {
			return j;
		}
		const to = twin( j );
		jump( track.scrollLeft + pos( slides[ to ] ) - pos( slides[ j ] ) );
		return to;
	};

	const goTo = ( j: number ): void => {
		const list = looping() ? slides : items;
		if ( ! list.length ) {
			return;
		}
		const i = Math.max( 0, Math.min( list.length - 1, j ) );
		aim = i;
		track.scrollTo( {
			left: pos( list[ i ] ),
			behavior: smooth ? 'smooth' : 'auto',
		} );
		update();
	};
	const step = ( dir: number ): void => {
		if ( isStatic || ! count() ) {
			return;
		}
		if ( looping() ) {
			goTo( normalize( aim ?? nearest() ) + dir );
			return;
		}
		goTo( Math.min( aim ?? nearest(), lastReachable() ) + dir );
	};
	 
	const show = ( index: number ): void => {
		if ( isStatic || ! count() ) {
			return;
		}
		if ( looping() ) {
			normalize( aim ?? nearest() );
			goTo( count() + index );
			return;
		}
		goTo( index );
	};

	const setActive = ( index: number ): void => {
		if ( index === active ) {
			return;
		}
		
		const wrap =
			looping() &&
			count() > 2 &&
			( ( active === count() - 1 && index === 0 ) ||
				( active === 0 && index === count() - 1 ) );
		if ( wrap && dotsBox ) {
			dotsBox.classList.add( 'is-wrapping' );
			frame( () =>
				frame( () => dotsBox.classList.remove( 'is-wrapping' ) )
			);
		}
		active = index;
		dots.forEach( ( dot, i ) =>
			i === index
				? dot.setAttribute( 'aria-current', 'true' )
				: dot.removeAttribute( 'aria-current' )
		);
	};

	 
	const measure = (): void => {
		let fits: boolean;
		if ( clones.length ) {
			const first = items[ 0 ];
			const last = items[ items.length - 1 ];
			fits =
				pos( last ) + last.offsetWidth - pos( first ) <=
				track.clientWidth + 1;
		} else {
			fits = track.scrollWidth - track.clientWidth <= 1;
		}
		if ( fits === isStatic ) {
			return;
		}
		isStatic = fits;
		el.classList.toggle( 'is-static', fits );
		if ( ! fits && clones.length ) {
			
			jump( pos( slides[ count() + Math.max( 0, active ) ] ) );
		}
		
		autoplay();
	};

	let settleTimer = 0;
	const update = (): void => {
		
		if ( ! el.isConnected ) {
			stop();
			return;
		}
		measure();
		if ( prev ) {
			prev.disabled = ! looping() && track.scrollLeft <= 1;
		}
		if ( next ) {
			next.disabled = ! looping() && atEnd();
		}
		setActive(
			isStatic ? 0 : real( looping() && aim !== null ? aim : nearest() )
		);
	};

	
	let playing = opts.autoplay > 0 && smooth;
	let hover = false;
	let focused = false;
	let touching = false;
	let timer = 0;
	let drag: {
		x: number;
		dx: number;
		left: number;
		moved: boolean;
		from: number;
	} | null = null;

	const held = (): boolean => drag !== null || touching;
	const syncButton = (): void => {
		if ( ! pauseButton ) {
			return;
		}
		pauseButton.classList.toggle( 'is-paused', ! playing );
		const label = pauseButton.querySelector( '.zz-sr-only' );
		const text =
			( playing
				? pauseButton.dataset.labelPause
				: pauseButton.dataset.labelPlay ) ?? '';
		if ( label && text ) {
			label.textContent = text;
		}
	};
	const autoplay = (): void => {
		syncButton();
		const run =
			playing &&
			! ( hover && opts.pauseOnHover ) &&
			! focused &&
			! held() &&
			! doc.hidden &&
			! isStatic &&
			el.isConnected;
		if ( run && ! timer ) {
			timer = view.setTimeout( tick, opts.autoplay );
		} else if ( ! run && timer ) {
			view.clearTimeout( timer );
			timer = 0;
		}
	};
	 
	const restart = (): void => {
		view.clearTimeout( timer );
		timer = 0;
		autoplay();
	};
	function tick(): void {
		timer = 0;
		
		if ( ! el.isConnected ) {
			stop();
			return;
		}
		if ( ! looping() && atEnd() ) {
			playing = false;
		} else {
			step( 1 );
		}
		autoplay();
	}

	
	const onControls = ( event: Event ): void => {
		const target = event.target as HTMLElement;
		if ( pauseButton && pauseButton.contains( target ) ) {
			playing = ! playing;
			
			if ( playing && ! looping() && atEnd() ) {
				goTo( 0 );
			}
			restart();
			return;
		}
		const arrow = target.closest< HTMLElement >( '.zz-carousel__arrow' );
		if ( arrow && el.contains( arrow ) ) {
			step( Number( arrow.dataset.direction ) );
			restart();
			return;
		}
		const dot = target.closest< HTMLElement >( '.zz-carousel__dot' );
		if ( dot && el.contains( dot ) ) {
			show( Number( dot.dataset.index ) );
			restart();
		}
	};
	const onKey = ( event: KeyboardEvent ): void => {
		if ( event.target !== track ) {
			return;
		}
		const dir = (
			{ ArrowLeft: -1, ArrowRight: 1 } as Record< string, number >
		 )[ event.key ];
		if ( dir ) {
			event.preventDefault();
			step( dir );
			restart();
		}
	};

	 
	const arrived = (): boolean => {
		const list = looping() ? slides : items;
		const target = aim === null ? undefined : list[ aim ];
		return (
			! target ||
			Math.abs(
				track.scrollLeft -
					Math.min(
						pos( target ),
						track.scrollWidth - track.clientWidth
					)
			) <= 1
		);
	};
	
	
	
	const settle = ( force: boolean ): void => {
		if ( held() || ( ! force && ! arrived() ) ) {
			return;
		}
		view.clearTimeout( settleTimer );
		aim = null;
		if ( looping() ) {
			normalize( nearest() );
		}
		update();
	};
	const settleLater = (): void => {
		view.clearTimeout( settleTimer );
		settleTimer = view.setTimeout( () => settle( true ), 150 );
	};
	const onScroll = (): void => {
		update();
		settleLater();
	};
	const onScrollEnd = (): void => settle( false );

	
	const onDown = ( event: PointerEvent ): void => {
		aim = null;
		if (
			! opts.drag ||
			isStatic ||
			event.pointerType !== 'mouse' ||
			event.button !== 0
		) {
			return;
		}
		drag = {
			x: event.clientX,
			dx: 0,
			left: track.scrollLeft,
			moved: false,
			from: nearest(),
		};
		autoplay();
	};
	const onMove = ( event: PointerEvent ): void => {
		if ( ! drag ) {
			return;
		}
		drag.dx = event.clientX - drag.x;
		if ( ! drag.moved && Math.abs( drag.dx ) > DRAG_THRESHOLD ) {
			drag.moved = true;
			track.classList.add( 'is-dragging' );
		}
		if ( ! drag.moved ) {
			return;
		}
		track.scrollLeft = drag.left - drag.dx;
		
		const j = nearest();
		if ( isClone( j ) ) {
			const shift = pos( slides[ twin( j ) ] ) - pos( slides[ j ] );
			drag.left += shift;
			drag.from += twin( j ) - j;
			track.scrollLeft += shift;
		}
	};
	const onUp = (): void => {
		const ended = drag;
		if ( ! ended ) {
			return;
		}
		drag = null;
		if ( ended.moved ) {
			track.classList.remove( 'is-dragging' );
			let j = nearest();
			
			if ( j === ended.from && Math.abs( ended.dx ) > DRAG_FLICK ) {
				j += ended.dx < 0 ? 1 : -1;
			}
			goTo( looping() ? j : Math.min( j, lastReachable() ) );
		}
		track.dataset.dragged = ended.moved ? '1' : '';
		restart();
	};
	const onClickCapture = ( event: Event ): void => {
		if ( track.dataset.dragged ) {
			event.preventDefault();
			event.stopPropagation();
			track.dataset.dragged = '';
		}
	};
	
	const onDragStart = ( event: DragEvent ): void => {
		const target = event.target as Element | null;
		if (
			opts.drag &&
			target &&
			typeof target.closest === 'function' &&
			! target.closest( '[draggable="true"]' )
		) {
			event.preventDefault();
		}
	};
	const onTouchStart = (): void => {
		aim = null;
		touching = true;
		autoplay();
	};
	const onTouchEnd = (): void => {
		touching = false;
		settleLater();
		restart();
	};
	const onWheel = (): void => {
		aim = null;
	};

	
	const onEnter = ( event: PointerEvent ): void => {
		if ( event.pointerType === 'mouse' ) {
			hover = true;
			autoplay();
		}
	};
	const onLeave = ( event: PointerEvent ): void => {
		if ( event.pointerType === 'mouse' ) {
			hover = false;
			autoplay();
		}
	};
	const onFocusIn = ( event: FocusEvent ): void => {
		const target = event.target as Element;
		focused = target !== pauseButton && keyboardFocus( target );
		autoplay();
	};
	const onFocusOut = ( event: FocusEvent ): void => {
		const to = event.relatedTarget as Node | null;
		if ( ! to || ! el.contains( to ) ) {
			focused = false;
			autoplay();
		}
	};
	const onVisibility = (): void => autoplay();

	
	const build = (): void => {
		clones.forEach( ( clone ) => clone.remove() );
		clones = [];
		items = Array.from( track.children )
			.filter( ( child ) => ! child.hasAttribute( 'data-zz-clone' ) )
			.flatMap( ( child ) =>
				child.classList.contains( 'zz-loop__item' )
					? Array.from( child.children )
					: [ child ]
			) as HTMLElement[];
		slides = items;
		if ( opts.loop && items.length > 1 ) {
			const before = items.map( cloneOf );
			const after = items.map( cloneOf );
			track.prepend( ...before );
			track.append( ...after );
			clones = [ ...before, ...after ];
			slides = [ ...before, ...items, ...after ];
		}
		dots.forEach( ( dot ) => dot.remove() );
		dots = dotsBox
			? items.map( ( _, i ) => {
					const dot = doc.createElement( 'button' );
					dot.type = 'button';
					dot.className = 'zz-carousel__dot';
					dot.dataset.index = String( i );
					const label = doc.createElement( 'span' );
					label.className = 'zz-sr-only';
					label.textContent = `${ i + 1 } / ${ items.length }`;
					dot.append( label );
					dotsBox.append( dot );
					return dot;
				} )
			: [];
	};
	const place = ( index: number ): void => {
		active = -1;
		isStatic = null;
		aim = null;
		measure();
		if ( looping() ) {
			jump( pos( slides[ count() + Math.min( index, count() - 1 ) ] ) );
		}
		update();
		autoplay();
	};

	
	let rebuildQueued = false;
	const ours = ( record: MutationRecord ): boolean => {
		const target =
			record.target.nodeType === 1
				? ( record.target as Element )
				: record.target.parentElement;
		if ( target?.closest( '[data-zz-clone]' ) ) {
			return true;
		}
		const changed = [
			...Array.from( record.addedNodes ),
			...Array.from( record.removedNodes ),
		];
		return (
			changed.length > 0 &&
			changed.every(
				( node ) =>
					node.nodeType === 1 &&
					( node as Element ).hasAttribute( 'data-zz-clone' )
			)
		);
	};
	const observer =
		typeof view.MutationObserver === 'function'
			? new view.MutationObserver( ( records ) => {
					if ( rebuildQueued || records.every( ours ) ) {
						return;
					}
					rebuildQueued = true;
					frame( () => {
						rebuildQueued = false;
						if ( ! el.isConnected ) {
							stop();
							return;
						}
						const index = Math.max( 0, active );
						const before = count();
						build();
						observer?.takeRecords();
						
						if ( count() === before && ! isStatic ) {
							active = -1;
							update();
						} else {
							place( index );
						}
					} );
				} )
			: null;

	function stop(): void {
		
		if ( ! track ) {
			return;
		}
		observer?.disconnect();
		view.clearTimeout( timer );
		view.clearTimeout( settleTimer );
		timer = 0;
		el.removeEventListener( 'click', onControls );
		el.removeEventListener( 'pointerenter', onEnter );
		el.removeEventListener( 'pointerleave', onLeave );
		el.removeEventListener( 'focusin', onFocusIn );
		el.removeEventListener( 'focusout', onFocusOut );
		track.removeEventListener( 'keydown', onKey );
		track.removeEventListener( 'scroll', onScroll );
		track.removeEventListener( 'scrollend', onScrollEnd );
		track.removeEventListener( 'pointerdown', onDown );
		track.removeEventListener( 'dragstart', onDragStart );
		track.removeEventListener( 'touchstart', onTouchStart );
		track.removeEventListener( 'touchend', onTouchEnd );
		track.removeEventListener( 'touchcancel', onTouchEnd );
		track.removeEventListener( 'wheel', onWheel );
		view.removeEventListener( 'pointermove', onMove );
		view.removeEventListener( 'pointerup', onUp );
		view.removeEventListener( 'pointercancel', onUp );
		view.removeEventListener( 'resize', update );
		doc.removeEventListener( 'visibilitychange', onVisibility );
		track.removeEventListener( 'click', onClickCapture, true );
		dots.forEach( ( dot ) => dot.remove() );
		clones.forEach( ( clone ) => clone.remove() );
		dots = [];
		clones = [];
	}

	build();
	el.addEventListener( 'click', onControls );
	el.addEventListener( 'pointerenter', onEnter );
	el.addEventListener( 'pointerleave', onLeave );
	el.addEventListener( 'focusin', onFocusIn );
	el.addEventListener( 'focusout', onFocusOut );
	track.addEventListener( 'keydown', onKey );
	track.addEventListener( 'scroll', onScroll, { passive: true } );
	track.addEventListener( 'scrollend', onScrollEnd );
	track.addEventListener( 'pointerdown', onDown );
	track.addEventListener( 'dragstart', onDragStart );
	track.addEventListener( 'touchstart', onTouchStart, { passive: true } );
	track.addEventListener( 'touchend', onTouchEnd, { passive: true } );
	track.addEventListener( 'touchcancel', onTouchEnd, { passive: true } );
	track.addEventListener( 'wheel', onWheel, { passive: true } );
	view.addEventListener( 'pointermove', onMove );
	view.addEventListener( 'pointerup', onUp );
	view.addEventListener( 'pointercancel', onUp );
	view.addEventListener( 'resize', update, { passive: true } );
	doc.addEventListener( 'visibilitychange', onVisibility );
	track.addEventListener( 'click', onClickCapture, true );
	place( 0 );
	
	
	const editor =
		doc.documentElement.classList.contains( 'zz-is-editor' ) ||
		new URLSearchParams( view.location.search ).has( 'blubiq-editor' );
	observer?.observe( track, {
		childList: true,
		subtree: opts.loop && editor,
		characterData: opts.loop && editor,
	} );
	return stop;
}







export function startCarousels( root: ParentNode ): void {
	root.querySelectorAll< HTMLElement >(
		'[data-zz-carousel]:not([data-zz-carousel-on])'
	).forEach( ( el ) => {
		el.dataset.zzCarouselOn = '';
		startCarousel( el );
	} );
}

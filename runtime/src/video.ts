























export const FACADE = '[data-zz-video-facade]';
export const STICKY = '[data-zz-video-sticky]';

 
export const PLAY_EVENT = 'zz:video-play';

interface ConsentWindow extends Window {
	blubiqConsent?: { has: ( serviceOrCategory: string ) => boolean };
}






function playerTemplate( facade: HTMLElement ): HTMLTemplateElement | null {
	const template = facade.nextElementSibling;
	return template instanceof HTMLTemplateElement &&
		template.hasAttribute( 'data-zz-video-player' )
		? template
		: null;
}







export function playFacade( facade: HTMLElement ): HTMLElement | null {
	const template = playerTemplate( facade );
	if ( ! template ) {
		return null;
	}
	const doc = facade.ownerDocument;
	const view = ( doc.defaultView ?? window ) as ConsentWindow;
	const content = doc.importNode( template.content, true );
	let target: HTMLElement | null = content.querySelector( 'iframe' );
	const holder = content.querySelector< HTMLElement >( '.zz-consent-ph' );
	if ( holder ) {
		const inner = holder.querySelector( 'template' );
		const service = holder.dataset.zzService ?? '';
		if ( inner && service && view.blubiqConsent?.has( service ) ) {
			holder.replaceWith( doc.importNode( inner.content, true ) );
			target = content.querySelector( 'iframe' );
		} else {
			target =
				holder.querySelector< HTMLElement >(
					'[data-zz-consent-accept]'
				) ?? null;
		}
	}
	const frame = facade.parentElement;
	facade.replaceWith( content );
	template.remove();
	target?.focus();
	frame?.dispatchEvent( new CustomEvent( PLAY_EVENT, { bubbles: true } ) );
	return target;
}







export function startSticky( frame: HTMLElement ): () => void {
	const box = frame.parentElement;
	const doc = frame.ownerDocument;
	const view = doc.defaultView ?? window;
	if ( ! box || typeof view.IntersectionObserver === 'undefined' ) {
		return () => undefined;
	}
	let started = false;
	let visible = true;
	let floating = false;
	
	let touched = false;

	const update = () => {
		const want = started && ! visible;
		if ( want === floating ) {
			return;
		}
		floating = want;
		frame.classList.toggle( 'zz-video__frame--floating', want );
		const reduced = view.matchMedia?.(
			'(prefers-reduced-motion: reduce)'
		).matches;
		frame.classList.toggle( 'zz-video__frame--enter', want && ! reduced );
	};
	const arm = () => {
		started = true;
		update();
	};
	const stop = () => {
		started = false;
		update();
	};

	const observer = new view.IntersectionObserver( ( entries ) => {
		const entry = entries[ entries.length - 1 ];
		if ( entry ) {
			visible = entry.isIntersecting;
			update();
		}
	} );
	observer.observe( box );

	const onPlay = ( event: Event ) => {
		const video = event.target;
		if (
			video instanceof HTMLVideoElement &&
			( ! video.autoplay || touched )
		) {
			arm();
		}
	};
	const onTouch = () => {
		touched = true;
	};
	const onEnded = ( event: Event ) => {
		if ( event.target instanceof HTMLVideoElement ) {
			stop();
		}
	};
	
	let timer = 0;
	const onBlur = () => {
		view.clearTimeout( timer );
		timer = view.setTimeout( () => {
			const active = doc.activeElement;
			if (
				active instanceof HTMLIFrameElement &&
				frame.contains( active )
			) {
				arm();
			}
		}, 0 );
	};
	const close = frame.querySelector< HTMLButtonElement >(
		':scope > .zz-video__close'
	);
	const onClose = ( event: Event ) => {
		event.preventDefault();
		stop();
		const player = frame.querySelector< HTMLElement >(
			':scope > video, :scope > iframe'
		);
		if ( player instanceof HTMLVideoElement ) {
			player.pause();
		}
		player?.focus( { preventScroll: true } );
	};

	frame.addEventListener( PLAY_EVENT, arm );
	frame.addEventListener( 'play', onPlay, true );
	frame.addEventListener( 'ended', onEnded, true );
	frame.addEventListener( 'pointerdown', onTouch );
	frame.addEventListener( 'keydown', onTouch );
	view.addEventListener( 'blur', onBlur );
	close?.addEventListener( 'click', onClose );

	return () => {
		observer.disconnect();
		view.clearTimeout( timer );
		frame.removeEventListener( PLAY_EVENT, arm );
		frame.removeEventListener( 'play', onPlay, true );
		frame.removeEventListener( 'ended', onEnded, true );
		frame.removeEventListener( 'pointerdown', onTouch );
		frame.removeEventListener( 'keydown', onTouch );
		view.removeEventListener( 'blur', onBlur );
		close?.removeEventListener( 'click', onClose );
		frame.classList.remove(
			'zz-video__frame--floating',
			'zz-video__frame--enter'
		);
	};
}







export function startVideos( doc: Document ): () => void {
	const view = doc.defaultView ?? window;
	const editor =
		doc.documentElement.classList.contains( 'zz-is-editor' ) ||
		new URLSearchParams( view.location.search ).has( 'blubiq-editor' );
	const markFacades = () =>
		doc
			.querySelectorAll< HTMLElement >( FACADE )
			.forEach( ( facade ) => facade.setAttribute( 'role', 'button' ) );
	markFacades();
	
	
	const facadeOf = ( event: Event ): HTMLElement | null => {
		const facade = (
			event.target as Element | null
		 )?.closest?.< HTMLElement >( FACADE );
		return facade && playerTemplate( facade ) ? facade : null;
	};
	const onClick = ( event: MouseEvent ) => {
		const facade = facadeOf( event );
		if ( facade ) {
			event.preventDefault();
			playFacade( facade );
		}
	};
	
	const onKey = ( event: KeyboardEvent ) => {
		const facade = event.key === ' ' ? facadeOf( event ) : null;
		if ( facade ) {
			event.preventDefault();
			playFacade( facade );
		}
	};
	doc.addEventListener( 'click', onClick );
	doc.addEventListener( 'keydown', onKey );

	
	const stops = new Map< HTMLElement, () => void >();
	const scan = () => {
		stops.forEach( ( stop, frame ) => {
			if ( ! frame.isConnected ) {
				stop();
				stops.delete( frame );
			}
		} );
		doc.querySelectorAll< HTMLElement >( STICKY ).forEach( ( frame ) => {
			if ( ! stops.has( frame ) ) {
				stops.set( frame, startSticky( frame ) );
			}
		} );
	};
	scan();

	
	let observer: MutationObserver | null = null;
	let queued = 0;
	if ( editor && doc.body && typeof view.MutationObserver !== 'undefined' ) {
		observer = new view.MutationObserver( () => {
			if ( ! queued ) {
				queued = view.requestAnimationFrame( () => {
					queued = 0;
					markFacades();
					scan();
				} );
			}
		} );
		observer.observe( doc.body, { childList: true, subtree: true } );
	}

	return () => {
		observer?.disconnect();
		view.cancelAnimationFrame( queued );
		doc.removeEventListener( 'click', onClick );
		doc.removeEventListener( 'keydown', onKey );
		stops.forEach( ( stop ) => stop() );
		stops.clear();
	};
}

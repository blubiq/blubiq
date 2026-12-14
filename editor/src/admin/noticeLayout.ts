














export function layoutNotice( notice: HTMLElement ): void {
	if ( notice.classList.contains( 'zz-notice--actions' ) ) {
		return;
	}
	const paragraphs = Array.from(
		notice.querySelectorAll< HTMLElement >( ':scope > p' )
	);
	let actions: HTMLElement[] = [];
	
	const buttons = paragraphs.find(
		( p ) =>
			p.querySelector( '.button' ) &&
			Array.from( p.childNodes ).every(
				( node ) =>
					( node.nodeType === Node.TEXT_NODE &&
						! node.textContent?.trim() ) ||
					( node instanceof HTMLElement &&
						node.matches( 'a, button' ) )
			)
	);
	if ( buttons ) {
		actions = Array.from( buttons.children ) as HTMLElement[];
		buttons.remove();
	} else {
		
		const last = paragraphs[ paragraphs.length - 1 ];
		const tail = last?.lastElementChild as HTMLElement | null;
		const after = tail?.nextSibling;
		if (
			tail?.matches( 'a, button.button' ) &&
			( ! after || ! after.textContent?.trim() )
		) {
			actions = [ tail ];
		}
	}
	if ( ! actions.length ) {
		return;
	}
	const text = document.createElement( 'div' );
	text.className = 'zz-notice__text';
	const box = document.createElement( 'div' );
	box.className = 'zz-notice__actions';
	actions.forEach( ( action ) => {
		action.classList.add( 'button' );
		box.append( action );
	} );
	Array.from( notice.childNodes )
		.filter(
			( node ) =>
				! ( node instanceof HTMLElement ) ||
				! node.matches( '.notice-dismiss' )
		)
		.forEach( ( node ) => text.append( node ) );
	notice.prepend( text, box );
	notice.classList.add( 'zz-notice--actions' );
}

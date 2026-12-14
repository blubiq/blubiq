




const SELECTOR = '.zz-search[data-zz-search]';

const isTyping = ( target: EventTarget | null ): boolean => {
	const el = target as HTMLElement | null;
	return (
		!! el &&
		( el.isContentEditable ||
			[ 'INPUT', 'TEXTAREA', 'SELECT' ].includes( el.tagName ) )
	);
};

const inputOf = ( box: Element ): HTMLInputElement | null =>
	box.querySelector< HTMLInputElement >( 'input.zz-search__input' );

const sync = ( box: Element ): void => {
	const input = inputOf( box );
	const clear = box.querySelector< HTMLElement >( '.zz-search__clear' );
	const key = box.querySelector< HTMLElement >( '.zz-search__key' );
	const has = !! input?.value;
	if ( clear ) {
		clear.hidden = ! has;
	}
	if ( key ) {
		key.hidden = has;
	}
};

const clearInput = ( box: Element ): void => {
	const input = inputOf( box );
	if ( ! input ) {
		return;
	}
	input.value = '';
	input.dispatchEvent( new Event( 'input', { bubbles: true } ) );
	sync( box );
	input.focus();
};

document.addEventListener( 'input', ( event ) => {
	const box = ( event.target as HTMLElement | null )?.closest?.( SELECTOR );
	if ( box ) {
		sync( box );
	}
} );

document.addEventListener( 'click', ( event ) => {
	const button = ( event.target as HTMLElement | null )?.closest?.(
		'.zz-search__clear'
	);
	const box = button?.closest( SELECTOR );
	if ( box ) {
		clearInput( box );
	}
} );

document.addEventListener( 'keydown', ( event ) => {
	const target = event.target as HTMLElement | null;
	if ( event.key === 'Escape' ) {
		const box = target?.closest?.( SELECTOR );
		if ( box && inputOf( box )?.value ) {
			event.stopPropagation();
			event.preventDefault();
			clearInput( box );
		}
		return;
	}
	if (
		event.key === '/' &&
		! event.metaKey &&
		! event.ctrlKey &&
		! event.altKey &&
		! isTyping( target )
	) {
		const first = document.querySelector( SELECTOR );
		const input = first ? inputOf( first ) : null;
		if ( input && input.offsetParent !== null ) {
			event.preventDefault();
			input.focus();
		}
	}
} );

document.querySelectorAll( SELECTOR ).forEach( sync );

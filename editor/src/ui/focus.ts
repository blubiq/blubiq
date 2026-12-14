





const FOCUSABLE = [
	'a[href]',
	'area[href]',
	'button',
	'input',
	'select',
	'textarea',
	'iframe',
	'summary',
	'[tabindex]',
	'[contenteditable]:not([contenteditable="false"])',
].join( ',' );






export function tabbables( container: HTMLElement ): HTMLElement[] {
	return Array.from(
		container.querySelectorAll< HTMLElement >( FOCUSABLE )
	).filter( ( el ) => {
		if ( el.tabIndex < 0 || el.hasAttribute( 'disabled' ) ) {
			return false;
		}
		if ( el instanceof HTMLInputElement && el.type === 'hidden' ) {
			return false;
		}
		
		return (
			el.getClientRects().length > 0 ||
			el === el.ownerDocument.activeElement
		);
	} );
}








export function focusOnMount(
	container: HTMLElement,
	mode: boolean | 'firstElement'
): void {
	if ( ! mode ) {
		return;
	}
	const target =
		mode === 'firstElement'
			? ( tabbables( container )[ 0 ] ?? container )
			: container;
	target.focus( { preventScroll: true } );
}







export function keepTabInside(
	event: KeyboardEvent | React.KeyboardEvent,
	container: HTMLElement
): void {
	if ( event.key !== 'Tab' ) {
		return;
	}
	const list = tabbables( container );
	if ( ! list.length ) {
		event.preventDefault();
		return;
	}
	const first = list[ 0 ];
	const last = list[ list.length - 1 ];
	const active = container.ownerDocument.activeElement;
	if ( event.shiftKey && ( active === first || active === container ) ) {
		event.preventDefault();
		last.focus();
	} else if ( ! event.shiftKey && active === last ) {
		event.preventDefault();
		first.focus();
	}
}

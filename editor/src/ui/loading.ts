









import './loading.css';

 
export const LOADING = 'zz-is-loading';








export function setLoading( button: HTMLElement | null, on: boolean ): void {
	if ( ! button ) {
		return;
	}
	button.classList.toggle( LOADING, on );
	if ( on ) {
		button.setAttribute( 'aria-busy', 'true' );
	} else {
		button.removeAttribute( 'aria-busy' );
	}
}








export function submitterOf(
	form: HTMLFormElement,
	submitter?: HTMLElement | null
): HTMLElement | null {
	if (
		submitter &&
		( form.contains( submitter ) ||
			submitter.closest( 'form' ) === form ||
			( submitter as HTMLButtonElement ).form === form )
	) {
		return submitter;
	}
	return form.querySelector< HTMLElement >(
		'button[type="submit"], button:not([type]), input[type="submit"]'
	);
}






export function upgradeSubmitInputs( root: ParentNode ): void {
	root.querySelectorAll< HTMLInputElement >(
		'input[type="submit"].button'
	).forEach( ( input ) => {
		const button = document.createElement( 'button' );
		for ( const { name, value } of Array.from( input.attributes ) ) {
			if ( name !== 'type' ) {
				button.setAttribute( name, value );
			}
		}
		button.type = 'submit';
		button.textContent = input.value;
		input.replaceWith( button );
	} );
}

 
const DOWNLOAD_MS = 1800;







export function initSubmitLoaders( root: ParentNode ): void {
	upgradeSubmitInputs( root );
	
	document.addEventListener( 'submit', ( event ) => {
		const form = event.target;
		if (
			! ( form instanceof HTMLFormElement ) ||
			! root.contains( form )
		) {
			return;
		}
		if (
			event.defaultPrevented ||
			form.getAttribute( 'method' ) === 'dialog' ||
			form.target === '_blank' ||
			form.hasAttribute( 'data-zz-no-loader' )
		) {
			return;
		}
		const button = submitterOf( form, ( event as SubmitEvent ).submitter );
		if ( ! button ) {
			return;
		}
		if ( button.classList.contains( LOADING ) ) {
			event.preventDefault();
			return;
		}
		setLoading( button, true );
		if ( form.hasAttribute( 'data-zz-download' ) ) {
			window.setTimeout( () => setLoading( button, false ), DOWNLOAD_MS );
		}
	} );
	document.addEventListener( 'click', ( event ) => {
		const link = (
			event.target as HTMLElement | null
		 )?.closest< HTMLAnchorElement >( 'a.button[href*="admin-post.php"]' );
		if (
			! link ||
			! root.contains( link ) ||
			event.defaultPrevented ||
			event.button !== 0 ||
			event.ctrlKey ||
			event.metaKey ||
			event.shiftKey ||
			link.target === '_blank' ||
			link.classList.contains( LOADING )
		) {
			return;
		}
		setLoading( link, true );
		if (
			link.hasAttribute( 'data-zz-export' ) ||
			link.hasAttribute( 'download' )
		) {
			window.setTimeout( () => setLoading( link, false ), DOWNLOAD_MS );
		}
	} );
	
	window.addEventListener( 'pageshow', () => {
		document
			.querySelectorAll< HTMLElement >( `.${ LOADING }` )
			.forEach( ( button ) => setLoading( button, false ) );
	} );
}

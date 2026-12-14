






import { __ } from '../i18n';

 
const SELECTOR =
	'#wpbody-content .wrap iframe:not([data-zz-no-loader]):not(.zz-pv-preview__stage iframe):not(.zz-onboarding__preview-frame iframe)';

 
const MAX_WAIT = 8000;






function loaded( frame: HTMLIFrameElement ): boolean {
	try {
		const doc = frame.contentDocument;
		return (
			!! doc && doc.readyState === 'complete' && doc.URL !== 'about:blank'
		);
	} catch {
		return false;
	}
}






function watch( frame: HTMLIFrameElement ): void {
	if ( frame.dataset.zzFrameLoader || loaded( frame ) ) {
		return;
	}
	frame.dataset.zzFrameLoader = '1';
	const host = frame.parentElement;
	if ( ! host ) {
		return;
	}
	if ( getComputedStyle( host ).position === 'static' ) {
		host.style.position = 'relative';
	}
	const pill = document.createElement( 'div' );
	pill.className = 'zz-loader zz-loader--inline zz-frame-loader';
	pill.setAttribute( 'role', 'status' );
	pill.innerHTML =
		'<span class="zz-loader__pill"><span class="zz-loader__spin" aria-hidden="true"></span></span>';
	pill.firstElementChild?.append(
		document.createTextNode( __( 'Loading…', 'blubiq' ) )
	);
	host.append( pill );
	const done = () => {
		pill.remove();
		window.clearTimeout( timer );
	};
	const timer = window.setTimeout( done, MAX_WAIT );
	frame.addEventListener( 'load', done, { once: true } );
}






export function initFrameLoaders( root: HTMLElement ): void {
	const scan = () =>
		root
			.querySelectorAll< HTMLIFrameElement >( SELECTOR )
			.forEach( ( frame ) => {
				if ( frame.matches( SELECTOR ) ) {
					watch( frame );
				}
			} );
	scan();
	new MutationObserver( scan ).observe( root, {
		childList: true,
		subtree: true,
	} );
}

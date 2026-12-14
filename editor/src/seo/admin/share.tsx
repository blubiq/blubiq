





import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { ShareExamples } from '../../onboarding/ShareExamples';






export function initShareInfo( root: HTMLElement ): void {
	const button = root.querySelector< HTMLButtonElement >(
		'[data-zz-seo-share]'
	);
	if ( ! button ) {
		return;
	}
	const form = button.closest( 'form' ) ?? root;
	const host = document.createElement( 'div' );
	document.body.append( host );
	const view = createRoot( host );
	const close = () => {
		view.render( null );
		button.focus();
	};
	button.addEventListener( 'click', () => {
		const image = form
			.querySelector< HTMLInputElement >( '[name="seo[social][image]"]' )
			?.closest( 'td' )
			?.querySelector< HTMLImageElement >( '.zz-seo-image__preview img' );
		const handle = (
			form.querySelector< HTMLInputElement >(
				'[name="seo[social][twitterSite]"]'
			)?.value ?? ''
		).trim();
		view.render(
			createElement( ShareExamples, {
				siteName: button.dataset.siteName ?? '',
				siteUrl: button.dataset.siteUrl ?? '',
				description: button.dataset.description ?? '',
				image: image?.src ?? '',
				handle: /^@?\w{1,15}$/.test( handle )
					? `@${ handle.replace( /^@/, '' ) }`
					: '',
				onClose: close,
			} )
		);
	} );
}

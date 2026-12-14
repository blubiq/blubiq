






import { legacyGlobal } from './legacy';
import {
	captchaReady,
	initCaptcha,
	missingCaptcha,
	resetCaptcha,
} from './captcha';

declare global {
	interface Window {
		 
		blubiqAccountMessages?: { captcha?: string };
	}
}

 
const FORMS = 'form[data-zz-account]';






async function recaptchaToken( key: string ): Promise< string > {
	const grecaptcha = window.grecaptcha;
	if ( ! key || ! grecaptcha ) {
		return '';
	}
	await new Promise< void >( ( resolve ) => grecaptcha.ready( resolve ) );
	return grecaptcha.execute( key, { action: 'account' } );
}







function showStatus( form: HTMLFormElement, text: string ): void {
	const status = form.querySelector< HTMLElement >(
		'[data-zz-account-status]'
	);
	if ( status ) {
		status.textContent = text;
		status.hidden = false;
	}
}







export function initAccountForm( form: HTMLFormElement ): () => void {
	initCaptcha( form );
	let sending = false;
	const onSubmit = async ( event: SubmitEvent ) => {
		event.preventDefault();
		if ( sending ) {
			return;
		}
		if ( missingCaptcha( form ) ) {
			showStatus(
				form,
				form.dataset.zzCaptchaMessage ??
					legacyGlobal< typeof window.blubiqAccountMessages >(
						window,
						'blubiqAccountMessages'
					)?.captcha ??
					'Spunta la casella «Non sono un robot» e invia di nuovo.'
			);
			return;
		}
		sending = true;
		form.classList.add( 'is-sending' );
		form.querySelector( '[type="submit"]' )?.setAttribute( 'disabled', '' );
		try {
			await captchaReady( form );
			const token = await recaptchaToken(
				form.dataset.zzRecaptcha3 ?? ''
			);
			const field = form.querySelector< HTMLInputElement >(
				'input[name="blubiq_captcha"]'
			);
			if ( token && field ) {
				field.value = token;
			}
			
			form.submit();
		} catch {
			sending = false;
			form.classList.remove( 'is-sending' );
			form.querySelector( '[type="submit"]' )?.removeAttribute(
				'disabled'
			);
			resetCaptcha( form );
		}
	};
	form.addEventListener( 'submit', onSubmit );
	return () => form.removeEventListener( 'submit', onSubmit );
}






export function initAll( root: ParentNode ): void {
	root.querySelectorAll< HTMLFormElement >( FORMS ).forEach( ( form ) =>
		initAccountForm( form )
	);
}

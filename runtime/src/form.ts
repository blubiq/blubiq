





import { legacyGlobal } from './legacy';
import {
	captchaReady,
	HCAPTCHA_FIELD,
	initCaptcha,
	missingCaptcha,
	resetCaptcha,
	V2_FIELD,
} from './captcha';
import { refreshNativeLimits, siteNow } from './dates';

type Message =
	| 'network'
	| 'generic'
	| 'captcha'
	| 'required'
	| 'consent'
	| 'email'
	| 'invalid'
	| 'step';

declare global {
	interface Window {
		 
		blubiqRecaptcha?: string;
		 
		blubiqFormMessages?: Partial< Record< Message, string > >;
		 
		blubiqFormTimeZone?: string;
		



		blubiqHostForm?: (
			payload: HostFormPayload,
			form: HTMLFormElement
		) => HostFormResult | Promise< HostFormResult >;
	}
}

 
export interface HostFormPayload {
	 
	formId: string;
	 
	fields: Record< string, unknown >;
	 
	meta: { hp: unknown; started: number; page: unknown };
}

 
export interface HostFormResult {
	ok: boolean;
	 
	message?: string;
	 
	redirect?: string;
	 
	errors?: Record< string, string >;
}

 
interface Outcome {
	message?: unknown;
	redirect?: unknown;
	data?: { errors?: Record< string, string > };
}

export interface Steps {
	 
	current: () => number;
	isLast: () => boolean;
	 
	next: () => boolean;
	previous: () => void;
	 
	reveal: ( name: string ) => void;
}

 
const stepsOf = new WeakMap< HTMLFormElement, Steps >();

interface Payload {
	postId: number;
	formId: string;
	fields: Record< string, unknown >;
	meta: Record< string, unknown >;
}

 
export function collect( form: HTMLFormElement ): Payload {
	const fields: Record< string, unknown > = {};
	const meta: Record< string, unknown > = {};
	new FormData( form ).forEach( ( value, key ) => {
		
		if ( key === 'action' || key === HCAPTCHA_FIELD ) {
			return;
		}
		if ( key === V2_FIELD ) {
			
			meta.captcha = value;
		} else if ( key.startsWith( '_blubiq_' ) ) {
			meta[ key.slice( '_blubiq_'.length ) ] = value;
		} else if ( key.endsWith( '[]' ) ) {
			const name = key.slice( 0, -2 );
			fields[ name ] = [
				...( ( fields[ name ] as string[] ) ?? [] ),
				value,
			];
		} else {
			fields[ key ] = value;
		}
	} );
	
	form.querySelectorAll< HTMLInputElement >(
		'input[type="checkbox"]'
	).forEach( ( input ) => {
		if ( input.name.endsWith( '[]' ) ) {
			fields[ input.name.slice( 0, -2 ) ] ??= [];
		} else {
			fields[ input.name ] = input.checked;
		}
	} );
	return {
		postId: Number( meta.post ),
		formId: String( meta.form ),
		fields,
		meta: {
			hp: meta.hp ?? '',
			started: Number( meta.started ) || 0,
			captcha: meta.captcha ?? '',
			page: meta.page ?? '',
		},
	};
}

const translated = ( key: Message ) =>
	legacyGlobal< typeof window.blubiqFormMessages >(
		window,
		'blubiqFormMessages'
	)?.[ key ] ??
	{
		network: 'Connessione non riuscita: controlla la rete e riprova.',
		generic: 'Invio non riuscito: riprova tra poco.',
		captcha: 'Spunta la casella «Non sono un robot» e invia di nuovo.',
		required: 'Questo campo è obbligatorio.',
		consent: 'Per inviare devi accettare questa condizione.',
		email: 'Inserisci un indirizzo email valido.',
		invalid: 'Controlla questo valore.',
		step: 'Passo %1$d di %2$d',
	}[ key ];





export function showErrors(
	form: HTMLFormElement,
	errors: Record< string, string >,
	scope: ParentNode = form
): void {
	scope
		.querySelectorAll< HTMLElement >( '.zz-form__field' )
		.forEach( ( field ) => {
			const name = field.dataset.name ?? '';
			const message = errors[ name ] ?? '';
			const error =
				field.querySelector< HTMLElement >( '.zz-form__error' );
			if ( error ) {
				error.textContent = message;
				error.hidden = ! message;
			}
			field
				.querySelectorAll( 'input, select, textarea' )
				.forEach( ( control ) =>
					message
						? control.setAttribute( 'aria-invalid', 'true' )
						: control.removeAttribute( 'aria-invalid' )
				);
		} );
	const first = Object.keys( errors )[ 0 ];
	if ( first ) {
		scope
			.querySelector< HTMLElement >(
				`[data-name="${ first }"] input, [data-name="${ first }"] select, [data-name="${ first }"] textarea`
			)
			?.focus();
	}
}

function setStatus(
	form: HTMLFormElement,
	kind: 'success' | 'error',
	html: string
): void {
	const status = form.querySelector< HTMLElement >( '.zz-form__status' );
	if ( ! status ) {
		return;
	}
	status.hidden = false;
	status.classList.toggle( 'is-success', kind === 'success' );
	status.classList.toggle( 'is-error', kind === 'error' );
	
	if ( kind === 'success' ) {
		status.innerHTML = html;
	} else {
		status.textContent = html;
	}
}

async function captchaToken(): Promise< string > {
	const key = legacyGlobal< typeof window.blubiqRecaptcha >(
		window,
		'blubiqRecaptcha'
	);
	const grecaptcha = window.grecaptcha;
	if ( ! key || ! grecaptcha ) {
		return '';
	}
	await new Promise< void >( ( resolve ) => grecaptcha.ready( resolve ) );
	return grecaptcha.execute( key, { action: 'submit' } );
}






async function deliver(
	form: HTMLFormElement,
	payload: Payload,
	fetcher: typeof fetch
): Promise< { ok: boolean; body: Outcome } > {
	if ( form.dataset.zzHostForm !== undefined ) {
		const handler = legacyGlobal< typeof window.blubiqHostForm >(
			window,
			'blubiqHostForm'
		);
		if ( typeof handler !== 'function' ) {
			return { ok: false, body: {} };
		}
		const result = await handler(
			{
				formId: payload.formId,
				fields: payload.fields,
				meta: {
					hp: payload.meta.hp,
					started: Number( payload.meta.started ) || 0,
					page: payload.meta.page,
				},
			},
			form
		);
		return {
			ok: !! result?.ok,
			body: {
				message: result?.message,
				redirect: result?.redirect,
				data: { errors: result?.errors },
			},
		};
	}
	const token = await captchaToken();
	if ( token ) {
		payload.meta.captcha = token;
	}
	const response = await fetcher( form.dataset.zzRest ?? '', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify( payload ),
	} );
	return {
		ok: response.ok,
		body: await response.json().catch( () => ( {} ) ),
	};
}

 
export async function submit(
	form: HTMLFormElement,
	fetcher: typeof fetch = fetch
): Promise< void > {
	showErrors( form, {} );
	if ( missingCaptcha( form ) ) {
		setStatus( form, 'error', translated( 'captcha' ) );
		return;
	}
	const button = form.querySelector< HTMLButtonElement >( '[type="submit"]' );
	button?.setAttribute( 'disabled', '' );
	form.classList.add( 'is-sending' );
	
	await captchaReady( form );
	const payload = collect( form );
	try {
		const { ok, body } = await deliver( form, payload, fetcher );
		if ( ok ) {
			
			form.dispatchEvent(
				new CustomEvent( 'zz:form-success', { bubbles: true } )
			);
			if ( typeof body.redirect === 'string' && body.redirect ) {
				window.location.assign( body.redirect );
				return;
			}
			form.classList.add( 'is-sent' );
			setStatus( form, 'success', String( body.message ?? '' ) );
			form.querySelector< HTMLElement >( '.zz-form__status' )?.focus();
			return;
		}
		const errors: Record< string, string > = body?.data?.errors ?? {};
		
		stepsOf.get( form )?.reveal( Object.keys( errors )[ 0 ] ?? '' );
		showErrors( form, errors );
		setStatus(
			form,
			'error',
			String( body.message ?? translated( 'generic' ) )
		);
	} catch {
		setStatus( form, 'error', translated( 'network' ) );
	} finally {
		
		resetCaptcha( form );
		button?.removeAttribute( 'disabled' );
		form.classList.remove( 'is-sending' );
	}
}

 
export function init( form: HTMLFormElement ): void {
	const set = ( name: string, value: string ) => {
		const input = form.querySelector< HTMLInputElement >(
			`input[name="${ name }"]`
		);
		if ( input && ! input.value ) {
			input.value = value;
		}
	};
	set( '_blubiq_page', window.location.href );
	initCaptcha( form );
	
	refreshNativeLimits(
		form,
		siteNow(
			legacyGlobal< typeof window.blubiqFormTimeZone >(
				window,
				'blubiqFormTimeZone'
			)
		)
	);
	form.addEventListener(
		'focusin',
		() => set( '_blubiq_started', String( Date.now() ) ),
		{ once: true }
	);
	const steps = initSteps( form );
	form.addEventListener( 'submit', ( event ) => {
		event.preventDefault();
		
		if ( steps && ! steps.isLast() ) {
			steps.next();
			return;
		}
		void submit( form );
	} );
}






export function fieldError( field: HTMLElement ): string {
	const required = !! field.querySelector( '.zz-form__required' );
	const controls = Array.from(
		field.querySelectorAll< HTMLInputElement | HTMLSelectElement >(
			'input, select, textarea'
		)
	) as Array< HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement >;
	const boxes = controls.filter(
		( control ): control is HTMLInputElement =>
			control instanceof HTMLInputElement &&
			( control.type === 'checkbox' || control.type === 'radio' )
	);
	if ( boxes.length ) {
		if ( required && ! boxes.some( ( box ) => box.checked ) ) {
			return field.classList.contains( 'zz-form__field--consent' )
				? translated( 'consent' )
				: translated( 'required' );
		}
		return '';
	}
	const control = controls[ 0 ];
	if ( ! control ) {
		return '';
	}
	if ( control.value.trim() === '' ) {
		return required ? translated( 'required' ) : '';
	}
	if ( control.checkValidity() ) {
		return '';
	}
	
	return translated( control.type === 'email' ? 'email' : 'invalid' );
}

 
export function stepErrors( step: HTMLElement ): Record< string, string > {
	const errors: Record< string, string > = {};
	step.querySelectorAll< HTMLElement >( '.zz-form__field' ).forEach(
		( field ) => {
			const message = fieldError( field );
			if ( message && field.dataset.name ) {
				errors[ field.dataset.name ] = message;
			}
		}
	);
	return errors;
}






export function initSteps( form: HTMLFormElement ): Steps | null {
	const steps = Array.from(
		form.querySelectorAll< HTMLElement >( '.zz-form__step' )
	);
	if ( steps.length < 2 ) {
		return null;
	}
	const prev = form.querySelector< HTMLButtonElement >( '.zz-form__prev' );
	const next = form.querySelector< HTMLButtonElement >( '.zz-form__next' );
	const send = form.querySelector< HTMLButtonElement >( '.zz-form__submit' );
	const progress = form.querySelector< HTMLElement >( '.zz-form__progress' );
	const text = progress?.querySelector( '.zz-form__progress-text' );
	let current = 0;

	const show = ( index: number, focus: boolean ) => {
		current = Math.max( 0, Math.min( steps.length - 1, index ) );
		const last = current === steps.length - 1;
		steps.forEach( ( step, i ) => ( step.hidden = i !== current ) );
		if ( prev ) {
			prev.hidden = current === 0;
		}
		if ( next ) {
			next.hidden = last;
		}
		if ( send ) {
			send.hidden = ! last;
		}
		progress?.style.setProperty(
			'--zz-form-progress',
			`${ ( ( current + 1 ) / steps.length ) * 100 }%`
		);
		if ( text ) {
			text.textContent = translated( 'step' )
				.replace( '%1$d', String( current + 1 ) )
				.replace( '%2$d', String( steps.length ) );
		}
		if ( focus ) {
			
			form.classList.add( 'is-stepping' );
			const step = steps[ current ];
			(
				step.querySelector< HTMLElement >( '.zz-form__step-title' ) ??
				step.querySelector< HTMLElement >(
					'input:not([type="hidden"]), select, textarea'
				)
			)?.focus();
		}
	};

	const controller: Steps = {
		current: () => current,
		isLast: () => current === steps.length - 1,
		next: () => {
			const step = steps[ current ];
			const errors = stepErrors( step );
			showErrors( form, errors, step );
			if ( Object.keys( errors ).length ) {
				return false;
			}
			show( current + 1, true );
			return true;
		},
		previous: () => show( current - 1, true ),
		reveal: ( name ) => {
			const index = steps.findIndex( ( step ) =>
				Array.from(
					step.querySelectorAll< HTMLElement >( '.zz-form__field' )
				).some( ( field ) => !! name && field.dataset.name === name )
			);
			if ( index >= 0 ) {
				show( index, false );
			}
		},
	};

	form.classList.add( 'is-steps' );
	if ( progress ) {
		progress.hidden = false;
	}
	show( 0, false );
	prev?.addEventListener( 'click', controller.previous );
	next?.addEventListener( 'click', () => controller.next() );
	
	form.addEventListener( 'keydown', ( event ) => {
		const target = event.target;
		if (
			event.key !== 'Enter' ||
			event.defaultPrevented ||
			event.isComposing ||
			controller.isLast() ||
			! ( target instanceof HTMLInputElement ) ||
			[ 'button', 'submit', 'reset' ].includes( target.type )
		) {
			return;
		}
		event.preventDefault();
		controller.next();
	} );
	stepsOf.set( form, controller );
	return controller;
}

if ( typeof document !== 'undefined' ) {
	const start = () =>
		document
			.querySelectorAll< HTMLFormElement >( 'form[data-zz-form]' )
			.forEach( init );
	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', start );
	} else {
		start();
	}
}

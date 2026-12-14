
















import { sha256 } from './sha256';

export interface Grecaptcha {
	ready: ( callback: () => void ) => void;
	execute: ( key: string, options: { action: string } ) => Promise< string >;
	render: ( container: HTMLElement, options: { sitekey: string } ) => number;
	reset: ( widget?: number ) => void;
}

export interface Hcaptcha {
	render: (
		container: HTMLElement,
		options: {
			sitekey: string;
			callback: ( token: string ) => void;
			'expired-callback': () => void;
			'error-callback': () => void;
		}
	) => string | number;
	reset: ( widget?: string ) => void;
}

 
interface FriendlyWidget {
	getElement: () => HTMLElement;
	reset: () => void;
}

declare global {
	interface Window {
		grecaptcha?: Grecaptcha;
		hcaptcha?: Hcaptcha;
		 
		blubiqHcaptchaReady?: () => void;
		 
		frcaptcha?: {
			getAllWidgets?: () =>
				| FriendlyWidget[]
				| Map< string, FriendlyWidget >
				| Iterable< FriendlyWidget >;
		};
		turnstile?: { reset: ( container?: Element ) => void };
		 
		___grecaptcha_cfg?: { fns?: Array< () => void > };
	}
}

 
const BOX = '[data-zz-recaptcha]';

 
const HBOX = '[data-zz-hcaptcha]';

 
const FRIENDLY = '.frc-captcha';

 
const ALTCHA = '[data-zz-altcha]';

 
export const V2_FIELD = 'g-recaptcha-response';

 
export const HCAPTCHA_FIELD = 'h-captcha-response';

 
const HCAPTCHA_READY = 'zz:hcaptcha-ready';







export function whenRecaptcha( callback: () => void ): void {
	const grecaptcha = window.grecaptcha;
	if ( grecaptcha?.ready ) {
		grecaptcha.ready( callback );
		return;
	}
	const config = ( window.___grecaptcha_cfg ??= {} );
	( config.fns ??= [] ).push( callback );
}






export function renderCaptcha( form: HTMLElement ): void {
	form.querySelectorAll< HTMLElement >( BOX ).forEach( ( box ) => {
		const grecaptcha = window.grecaptcha;
		if ( box.dataset.zzWidget || ! grecaptcha?.render ) {
			return;
		}
		box.dataset.zzWidget = String(
			grecaptcha.render( box, { sitekey: box.dataset.zzRecaptcha ?? '' } )
		);
	} );
}








export function whenHcaptcha( callback: () => void ): void {
	if ( window.hcaptcha?.render ) {
		callback();
		return;
	}
	document.addEventListener( HCAPTCHA_READY, () => callback(), {
		once: true,
	} );
	window.blubiqHcaptchaReady ??= () =>
		document.dispatchEvent( new Event( HCAPTCHA_READY ) );
}







function tokenField( box: HTMLElement ): HTMLInputElement | null {
	const parent = box.matches( ALTCHA ) ? box : box.parentElement;
	return (
		parent?.querySelector< HTMLInputElement >(
			':scope > input[type="hidden"]'
		) ?? null
	);
}







export function renderHcaptcha( form: HTMLElement ): void {
	form.querySelectorAll< HTMLElement >( HBOX ).forEach( ( box ) => {
		const hcaptcha = window.hcaptcha;
		if ( box.dataset.zzWidget || ! hcaptcha?.render ) {
			return;
		}
		const field = tokenField( box );
		const set = ( value: string ) => {
			if ( field ) {
				field.value = value;
			}
		};
		box.dataset.zzWidget = String(
			hcaptcha.render( box, {
				sitekey: box.dataset.zzHcaptcha ?? '',
				callback: set,
				'expired-callback': () => set( '' ),
				'error-callback': () => set( '' ),
			} )
		);
	} );
}











export async function solveAltcha(
	challenge: string,
	salt: string,
	max: number
): Promise< number | null > {
	for ( let number = 0; number <= max; number++ ) {
		if ( sha256( salt + number ) === challenge ) {
			return number;
		}
		if ( number % 2000 === 1999 ) {
			await new Promise( ( resolve ) => setTimeout( resolve, 0 ) );
		}
	}
	return null;
}

 
const altchaRuns = new WeakMap< HTMLElement, Promise< boolean > >();







function altchaState( box: HTMLElement, state: string ): void {
	box.dataset.state = state;
	const text = box.querySelector< HTMLElement >( '.zz-altcha__text' );
	const message = box.dataset[ state ];
	if ( text && message ) {
		text.textContent = message;
	}
}









export function startAltcha(
	box: HTMLElement,
	fetcher: typeof fetch = fetch
): Promise< boolean > {
	const running = altchaRuns.get( box );
	if ( running ) {
		return running;
	}
	const run = ( async () => {
		altchaState( box, 'working' );
		const started = Date.now();
		const response = await fetcher( box.dataset.zzAltcha ?? '', {
			credentials: 'same-origin',
			headers: { Accept: 'application/json' },
		} );
		if ( ! response.ok ) {
			throw new Error( 'altcha' );
		}
		const task = ( await response.json() ) as {
			algorithm: string;
			challenge: string;
			maxnumber: number;
			salt: string;
			signature: string;
		};
		const number = await solveAltcha(
			task.challenge,
			task.salt,
			Number( task.maxnumber ) || 100000
		);
		if ( number === null ) {
			throw new Error( 'altcha' );
		}
		const field = tokenField( box );
		if ( field ) {
			field.value = window.btoa(
				JSON.stringify( {
					algorithm: task.algorithm,
					challenge: task.challenge,
					number,
					salt: task.salt,
					signature: task.signature,
					took: Date.now() - started,
				} )
			);
		}
		altchaState( box, 'done' );
		return true;
	} )().catch( () => {
		altchaState( box, 'error' );
		
		altchaRuns.delete( box );
		return false;
	} );
	altchaRuns.set( box, run );
	return run;
}







export function initCaptcha( form: HTMLElement ): void {
	if ( form.querySelector( BOX ) ) {
		whenRecaptcha( () => renderCaptcha( form ) );
	}
	if ( form.querySelector( HBOX ) ) {
		whenHcaptcha( () => renderHcaptcha( form ) );
	}
	if ( form.querySelector( ALTCHA ) ) {
		form.addEventListener(
			'focusin',
			() =>
				form
					.querySelectorAll< HTMLElement >( ALTCHA )
					.forEach( ( box ) => void startAltcha( box ) ),
			{ once: true }
		);
	}
}








export async function captchaReady( form: HTMLElement ): Promise< void > {
	await Promise.all(
		Array.from( form.querySelectorAll< HTMLElement >( ALTCHA ) ).map(
			( box ) => startAltcha( box )
		)
	);
	const friendly = form.querySelector< HTMLElement >( FRIENDLY );
	if ( ! friendly ) {
		return;
	}
	const name = friendly.dataset.formFieldName ?? 'frc-captcha-response';
	const field = form.querySelector< HTMLInputElement >(
		`input[name="${ name }"]`
	);
	
	if ( field?.value && ! field.value.startsWith( '.' ) ) {
		return;
	}
	await new Promise< void >( ( resolve ) => {
		let timer = 0;
		const done = () => {
			window.clearTimeout( timer );
			resolve();
		};
		timer = window.setTimeout( done, 20000 );
		friendly.addEventListener( 'frc:widget.complete', done, {
			once: true,
		} );
		friendly.addEventListener( 'frc:widget.error', done, { once: true } );
	} );
}







export function missingCaptcha( form: HTMLElement ): boolean {
	const v2 =
		!! form.querySelector( `${ BOX }[data-zz-widget]` ) &&
		! form.querySelector< HTMLTextAreaElement >( `[name="${ V2_FIELD }"]` )
			?.value;
	const hbox = form.querySelector< HTMLElement >(
		`${ HBOX }[data-zz-widget]`
	);
	return v2 || ( !! hbox && ! tokenField( hbox )?.value );
}







export function resetCaptcha( form: HTMLElement ): void {
	const box = form.querySelector< HTMLElement >( `${ BOX }[data-zz-widget]` );
	if ( box ) {
		window.grecaptcha?.reset( Number( box.dataset.zzWidget ) );
	}
	const turnstile = form.querySelector( '.cf-turnstile' );
	if ( turnstile ) {
		window.turnstile?.reset( turnstile );
	}
	const hbox = form.querySelector< HTMLElement >(
		`${ HBOX }[data-zz-widget]`
	);
	if ( hbox ) {
		window.hcaptcha?.reset( hbox.dataset.zzWidget );
		const field = tokenField( hbox );
		if ( field ) {
			field.value = '';
		}
	}
	const friendly = form.querySelector< HTMLElement >( FRIENDLY );
	const widgets = friendly ? window.frcaptcha?.getAllWidgets?.() : null;
	if ( friendly && widgets ) {
		const list =
			widgets instanceof Map
				? Array.from( widgets.values() )
				: Array.from( widgets as Iterable< FriendlyWidget > );
		list.filter( ( widget ) =>
			friendly.contains( widget.getElement?.() ?? null )
		).forEach( ( widget ) => widget.reset() );
	}
	form.querySelectorAll< HTMLElement >( ALTCHA ).forEach( ( altcha ) => {
		altchaRuns.delete( altcha );
		const field = tokenField( altcha );
		if ( field ) {
			field.value = '';
		}
		altchaState( altcha, 'idle' );
		
		if ( ! form.classList.contains( 'is-sent' ) ) {
			void startAltcha( altcha );
		}
	} );
}

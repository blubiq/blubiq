














import { __, sprintf, _x } from '../i18n';
import { uiLocale } from '../ui/locale';

 
export interface MediaPart {
	name: string;
	size: number;
	files: number;
}

 
export interface MediaStatus {
	running: boolean;
	done: number;
	total: number;
	bytes: number;
	parts: MediaPart[];
	finished: number;
	expires: number;
	expiresText: string;
	send?: {
		running: boolean;
		archive: string;
		label: string;
		sent: number;
		error: string;
	};
}







export function percent( done: number, total: number ): number {
	return total > 0
		? Math.min( 100, Math.round( ( done / total ) * 100 ) )
		: 0;
}







export function size( bytes: number, locale?: string ): string {
	const units = [ 'B', 'KB', 'MB', 'GB' ];
	let value = bytes;
	let unit = 0;
	while ( value >= 1024 && unit < units.length - 1 ) {
		value /= 1024;
		unit++;
	}
	return `${ new Intl.NumberFormat( locale, {
		maximumFractionDigits: 1,
	} ).format( value ) } ${ units[ unit ] }`;
}







export function progressText( status: MediaStatus, locale?: string ): string {
	if ( status.running && status.done === 0 ) {
		return __( 'Preparing the file list…', 'blubiq' );
	}
	return sprintf(
		/* translators: 1: Percentage, 2: Files done, 3: Total files, 4: Size. */
		__( '%1$s%% · %2$s of %3$s files · %4$s', 'blubiq' ),
		String( percent( status.done, status.total ) ),
		String( status.done ),
		String( status.total ),
		size( status.bytes, locale )
	);
}








async function post< T >(
	url: string,
	nonce: string,
	data: Record< string, unknown >
): Promise< T > {
	const response = await window.fetch( url, {
		method: 'POST',
		credentials: 'same-origin',
		headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': nonce },
		body: JSON.stringify( data ),
	} );
	const json = await response.json().catch( () => ( {} ) );
	if ( ! response.ok ) {
		throw new Error(
			( json as { message?: string } ).message ??
				__( 'Not responding: try again.', 'blubiq' )
		);
	}
	return json as T;
}

 
function initExport( wrap: HTMLElement ): void {
	const form = wrap.querySelector< HTMLFormElement >( '.zz-transfer-export' );
	const button = form?.querySelector< HTMLElement >( '[data-zz-send-label]' );
	if ( ! form || ! button ) {
		return;
	}
	const plain = button.textContent ?? '';
	form.addEventListener( 'change', ( event ) => {
		const input = event.target as HTMLInputElement;
		if ( input.name !== 'destination' ) {
			return;
		}
		button.textContent = input.value
			? ( button.dataset.zzSendLabel ?? plain )
			: plain;
		
		form.toggleAttribute( 'data-zz-download', ! input.value );
	} );
}

 
function initImport( wrap: HTMLElement ): void {
	const form = wrap.querySelector< HTMLFormElement >( '.zz-transfer-import' );
	if ( ! form ) {
		return;
	}
	const file = form.querySelector< HTMLInputElement >( '#zz-transfer-file' );
	const box = form.querySelector< HTMLElement >(
		'.zz-transfer-from-archive'
	);
	const list = box?.querySelector< HTMLSelectElement >(
		'#zz-transfer-archive-file'
	);
	const say = box?.querySelector< HTMLElement >(
		'.zz-transfer-archive-status'
	);
	let loaded = '';
	const option = ( text: string, value = '' ) => new Option( text, value );
	const load = ( id: string ) => {
		if ( ! box || ! list || loaded === id ) {
			return;
		}
		loaded = id;
		list.disabled = true;
		list.replaceChildren( option( __( 'Reading the files…', 'blubiq' ) ) );
		if ( say ) {
			say.textContent = '';
		}
		post< { files: { key: string; name: string; modified: string }[] } >(
			box.dataset.endpoint ?? '',
			box.dataset.nonce ?? '',
			{ action: 'files', id }
		)
			.then( ( { files } ) => {
				if ( ! files.length ) {
					list.replaceChildren(
						option(
							__(
								'No .json or .zip file in the folder.',
								'blubiq'
							)
						)
					);
					return;
				}
				list.replaceChildren(
					option( __( 'Choose the file', 'blubiq' ) ),
					...files.map( ( item ) =>
						option(
							`${ item.name } · ${ item.modified.slice( 0, 10 ) }`,
							item.key
						)
					)
				);
				list.disabled = false;
			} )
			.catch( ( error: Error ) => {
				list.replaceChildren( option( '' ) );
				if ( say ) {
					say.textContent = error.message;
				}
				loaded = '';
			} );
	};
	const source = () => {
		const value =
			form.querySelector< HTMLInputElement >( '[name="source"]:checked' )
				?.value ?? 'upload';
		const upload = value === 'upload';
		form.querySelectorAll< HTMLElement >( '[data-zz-source]' ).forEach(
			( part ) => {
				part.hidden = ( part.dataset.zzSource === 'upload' ) !== upload;
			}
		);
		if ( file ) {
			file.required = upload;
		}
		if ( list ) {
			list.required = ! upload;
		}
		if ( ! upload ) {
			load( value );
		}
	};
	form.addEventListener( 'change', ( event ) => {
		if ( ( event.target as HTMLInputElement ).name === 'source' ) {
			source();
		}
	} );
	source();
}

 
function initMedia( wrap: HTMLElement ): void {
	const box = wrap.querySelector< HTMLElement >( '.zz-media-archive' );
	if ( ! box ) {
		return;
	}
	const endpoint = box.dataset.endpoint ?? '';
	const nonce = box.dataset.nonce ?? '';
	const locale = uiLocale();
	const $ = < T extends HTMLElement >( selector: string ) =>
		box.querySelector< T >( selector );
	const start = $< HTMLButtonElement >( '[data-zz-media="start"]' );
	const stop = $< HTMLButtonElement >( '[data-zz-media="stop"]' );
	const clear = $< HTMLButtonElement >( '[data-zz-media="clear"]' );
	const bar = $( '.zz-media-progress' );
	const spinner = $( '.zz-media-spinner' );
	const progress = $< HTMLProgressElement >( '.zz-media-progress progress' );
	const say = $( '.zz-media-progress__text' );
	const list = $( '.zz-media-parts' );
	const expires = $( '.zz-media-expires' );
	const sendBox = $( '.zz-media-send' );
	const sendButton = $< HTMLButtonElement >( '[data-zz-media="send"]' );
	const sendSay = $( '.zz-media-send__status' );
	const archive = $< HTMLSelectElement >( '#zz-media-archive' );
	let stopped = false;

	const call = ( action: string, extra: Record< string, unknown > = {} ) =>
		post< MediaStatus >( endpoint, nonce, { action, ...extra } );

	const showParts = ( status: MediaStatus ) => {
		if ( ! list ) {
			return;
		}
		list.replaceChildren(
			...status.parts.map( ( part, index ) => {
				const item = document.createElement( 'li' );
				const link = document.createElement( 'a' );
				link.className = 'button';
				link.href = `${
					box.dataset.download ?? ''
				}&part=${ encodeURIComponent( part.name ) }`;
				link.textContent = sprintf(
					/* translators: 1: Part number, 2: Size, 3: File. */
					__( 'Download part %1$s · %2$s · %3$s files', 'blubiq' ),
					String( index + 1 ),
					size( part.size, locale ),
					String( part.files )
				);
				item.append( link );
				return item;
			} )
		);
	};

	const showSend = ( status: MediaStatus ) => {
		const ready = status.parts.length > 0 && ! status.running;
		if ( sendBox ) {
			sendBox.hidden = ! ready;
		}
		if ( clear ) {
			clear.hidden = ! ready;
		}
		const send = status.send;
		if ( ! sendSay || ! send ) {
			return;
		}
		if ( sendButton ) {
			sendButton.disabled = send.running;
		}
		sendSay.className = 'zz-media-send__status';
		if ( send.error ) {
			sendSay.textContent = send.error;
			sendSay.classList.add( 'is-error' );
		} else if ( send.running ) {
			sendSay.textContent = sprintf(
				/* translators: 1: Archive name, 2: Parts sent, 3: Total parts. */
				__( 'Sending to “%1$s”: %2$s of %3$s parts…', 'blubiq' ),
				send.label,
				String( send.sent ),
				String( status.parts.length )
			);
		} else if ( send.sent > 0 && send.sent >= status.parts.length ) {
			sendSay.textContent = sprintf(
				/* translators: %s: Archive name. */
				__( 'All the parts are in “%s”.', 'blubiq' ),
				send.label
			);
			sendSay.classList.add( 'is-ok' );
		} else {
			sendSay.textContent = '';
		}
	};

	const show = ( status: MediaStatus ) => {
		if ( progress ) {
			progress.value = percent( status.done, status.total );
		}
		if ( spinner ) {
			spinner.hidden = ! ( status.running && status.done === 0 );
		}
		if ( say ) {
			say.textContent = progressText( status, locale );
		}
		showParts( status );
		showSend( status );
		if ( expires ) {
			expires.hidden = ! (
				status.expiresText &&
				status.parts.length &&
				! status.running
			);
			if ( ! expires.hidden ) {
				
				const template =
					/* translators: %s: Date and time when the parts are deleted. */
					__(
						'The parts stay on the server until %s, then they are deleted automatically.',
						'blubiq'
					);
				const [ before, after = '' ] = template.split( '%s' );
				const when = document.createElement( 'strong' );
				when.textContent = status.expiresText;
				expires.replaceChildren( before, when, after );
			}
		}
	};

	const idle = () => {
		if ( start ) {
			start.disabled = false;
		}
		if ( stop ) {
			stop.hidden = true;
		}
	};
	const fail = ( error?: Error ) => {
		if ( say ) {
			say.textContent =
				error?.message ?? __( 'The job stopped: try again.', 'blubiq' );
		}
		if ( spinner ) {
			spinner.hidden = true;
		}
		idle();
	};
	const loop = ( status: MediaStatus ): Promise< void > | void => {
		show( status );
		if ( status.running && ! stopped ) {
			return call( 'run' ).then( loop );
		}
		idle();
		if ( status.finished && say ) {
			say.textContent = __(
				'Archive ready: download all the parts.',
				'blubiq'
			);
		}
	};
	const sendLoop = ( status: MediaStatus ): Promise< void > | void => {
		show( status );
		if ( status.send?.running ) {
			return call( 'send_run' ).then( sendLoop );
		}
	};
	const begin = () => {
		stopped = false;
		if ( start ) {
			start.disabled = true;
		}
		if ( stop ) {
			stop.hidden = false;
		}
		if ( bar ) {
			bar.hidden = false;
		}
		if ( spinner ) {
			spinner.hidden = false;
		}
		if ( say ) {
			say.textContent = __( 'Preparing the file list…', 'blubiq' );
		}
	};

	start?.addEventListener( 'click', () => {
		begin();
		call( 'start' ).then( loop ).catch( fail );
	} );
	stop?.addEventListener( 'click', () => {
		stopped = true;
		call( 'stop' ).then( loop ).catch( fail );
	} );
	
	clear?.addEventListener( 'click', () => {
		clear.disabled = true;
		call( 'clear' )
			.then( ( status ) => {
				show( status );
				if ( bar ) {
					bar.hidden = true;
				}
			} )
			.catch( fail )
			.finally( () => {
				clear.disabled = false;
			} );
	} );
	sendButton?.addEventListener( 'click', () => {
		sendButton.disabled = true;
		call( 'send', { archive: archive?.value ?? '' } )
			.then( sendLoop )
			.catch( ( error: Error ) => {
				sendButton.disabled = false;
				if ( sendSay ) {
					sendSay.textContent = error.message;
				}
			} );
	} );
	if ( box.dataset.running ) {
		begin();
		call( 'status' ).then( loop ).catch( fail );
	}
}

 
function initArchives( wrap: HTMLElement ): void {
	const form = wrap.querySelector< HTMLFormElement >( '.zz-archives' );
	if ( ! form ) {
		return;
	}
	const fields = ( item: HTMLElement ) => {
		const provider =
			item.querySelector< HTMLSelectElement >(
				'[data-zz-archive-provider]'
			)?.value ?? 'other';
		item.dataset.zzProvider = provider;
		item.querySelectorAll< HTMLElement >( '[data-zz-for]' ).forEach(
			( field ) => {
				field.hidden = ! ( field.dataset.zzFor ?? '' )
					.split( ' ' )
					.includes( provider );
			}
		);
	};
	form.querySelectorAll< HTMLElement >( '.zz-archives__item' ).forEach(
		fields
	);
	form.addEventListener( 'change', ( event ) => {
		const target = event.target as HTMLElement;
		if ( target.matches( '[data-zz-archive-provider]' ) ) {
			const item = target.closest< HTMLElement >( '.zz-archives__item' );
			if ( item ) {
				fields( item );
			}
		}
	} );
	const add = form.querySelector< HTMLButtonElement >(
		'[data-zz-archive-add]'
	);
	add?.addEventListener( 'click', () => {
		const item = form.querySelector< HTMLElement >(
			'[data-zz-archive-new]'
		);
		if ( item ) {
			item.hidden = false;
			add.hidden = true;
			
			const added = item.querySelector< HTMLInputElement >(
				'[data-zz-archive-added]'
			);
			if ( added ) {
				added.value = '1';
			}
			item.querySelector< HTMLInputElement >(
				'input[type="text"]'
			)?.focus();
		}
	} );
	form.addEventListener( 'click', ( event ) => {
		const button = (
			event.target as HTMLElement
		 ).closest< HTMLButtonElement >( '[data-zz-archive-test]' );
		if ( ! button ) {
			return;
		}
		const out = button.parentElement?.querySelector< HTMLElement >(
			'.zz-archives__result'
		);
		if ( out ) {
			out.className = 'zz-archives__result';
			out.textContent = _x(
				'Testing…',
				'first person, transfer progress',
				'blubiq'
			);
		}
		button.disabled = true;
		post< { message: string } >(
			form.dataset.endpoint ?? '',
			form.dataset.nonce ?? '',
			{ action: 'test', id: button.dataset.zzArchiveTest }
		)
			.then( ( { message } ) => {
				if ( out ) {
					out.textContent = message;
					out.classList.add( 'is-ok' );
				}
			} )
			.catch( ( error: Error ) => {
				if ( out ) {
					out.textContent = error.message;
					out.classList.add( 'is-error' );
				}
			} )
			.finally( () => {
				button.disabled = false;
			} );
	} );
}






export function initTransfer( wrap: HTMLElement ): void {
	initExport( wrap );
	initImport( wrap );
	initMedia( wrap );
	initArchives( wrap );
}

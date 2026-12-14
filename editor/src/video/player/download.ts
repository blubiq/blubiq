












import { __ } from '../../i18n';

 
export interface DownloadReply {
	state: 'ready' | 'preparing' | 'unavailable' | 'error';
	 
	url: string;
	message: string;
	 
	inline?: boolean;
}

 
export const POLL = 15_000;
export const GIVE_UP = 60 * 60 * 1000;

const STATES: DownloadReply[ 'state' ][] = [
	'ready',
	'preparing',
	'unavailable',
	'error',
];






export function parseDownload( raw: unknown ): DownloadReply {
	const value = ( raw ?? {} ) as Record< string, unknown >;
	const url =
		typeof value.url === 'string' && /^https:\/\//i.test( value.url )
			? value.url
			: '';
	let state = STATES.includes( value.state as DownloadReply[ 'state' ] )
		? ( value.state as DownloadReply[ 'state' ] )
		: 'error';
	if ( state === 'ready' && ! url ) {
		state = 'error';
	}
	return {
		state,
		url,
		message:
			typeof value.message === 'string'
				? value.message.replace( /\s+/g, ' ' ).trim().slice( 0, 300 )
				: '',
		inline: true === value.inline,
	};
}

export interface DownloaderOptions {
	figure: HTMLElement;
	button: HTMLButtonElement;
	 
	url: () => string;
	announce: ( message: string ) => void;
}

export interface Downloader {
	start: () => void;
	destroy: () => void;
}








function save( url: string, inline = false ): void {
	const link = document.createElement( 'a' );
	link.href = url;
	link.rel = 'noopener';
	if ( inline ) {
		link.target = '_blank';
	}
	link.style.display = 'none';
	document.body.appendChild( link );
	link.click();
	link.remove();
}

export function createDownloader( options: DownloaderOptions ): Downloader {
	const { figure, button, announce } = options;
	const note = document.createElement( 'div' );
	note.className = 'bqvideo-player__note';
	note.setAttribute( 'role', 'status' );
	note.setAttribute( 'aria-live', 'polite' );
	figure.appendChild( note );
	let poll = 0;
	let hide = 0;
	let since = 0;
	let busy = false;
	let gone = false;

	const show = ( text: string, link = '', keep = false, inline = false ) => {
		window.clearTimeout( hide );
		note.textContent = text;
		if ( link ) {
			const anchor = document.createElement( 'a' );
			anchor.className = 'bqvideo-player__note-link';
			anchor.href = link;
			anchor.rel = 'noopener';
			if ( inline ) {
				anchor.target = '_blank';
			}
			anchor.textContent = __( 'Download the file', 'blubiq' );
			anchor.addEventListener( 'click', () => {
				window.setTimeout(
					() => note.classList.remove( 'is-on' ),
					300
				);
			} );
			note.append( ' ', anchor );
		}
		note.classList.add( 'is-on' );
		if ( ! keep ) {
			hide = window.setTimeout(
				() => note.classList.remove( 'is-on' ),
				6000
			);
		}
	};

	const ask = async (): Promise< DownloadReply > => {
		try {
			const response = await fetch( options.url(), {
				credentials: 'same-origin',
				headers: { Accept: 'application/json' },
			} );
			if ( response.status === 401 || response.status === 403 ) {
				return {
					state: 'unavailable',
					url: '',
					message: __( 'You can’t download this video.', 'blubiq' ),
				};
			}
			return parseDownload( await response.json() );
		} catch {
			return {
				state: 'error',
				url: '',
				message: __(
					'The file did not arrive: try again shortly.',
					'blubiq'
				),
			};
		}
	};

	const settle = ( busyNow: boolean ) => {
		busy = busyNow;
		button.setAttribute( 'aria-busy', busyNow ? 'true' : 'false' );
		button.classList.toggle( 'is-busy', busyNow );
	};

	const check = async ( first: boolean ) => {
		const reply = await ask();
		if ( gone ) {
			return;
		}
		if ( reply.state === 'ready' ) {
			settle( false );
			if ( first ) {
				save( reply.url, reply.inline );
				
				show(
					__( 'The download started.', 'blubiq' ),
					reply.url,
					false,
					reply.inline
				);
			} else {
				
				const ready = __( 'The file is ready.', 'blubiq' );
				show( ready, reply.url, true, reply.inline );
				announce( ready );
			}
			return;
		}
		if ( reply.state === 'preparing' && Date.now() - since < GIVE_UP ) {
			if ( first ) {
				const text =
					reply.message ||
					__(
						'Preparing the file: it takes a few minutes.',
						'blubiq'
					);
				show( text, '', true );
				announce( text );
			}
			poll = window.setTimeout( () => void check( false ), POLL );
			return;
		}
		settle( false );
		const text =
			reply.message ||
			__( 'The download is not available right now.', 'blubiq' );
		show( text );
		announce( text );
	};

	return {
		start: () => {
			if ( busy || ! options.url() ) {
				return;
			}
			since = Date.now();
			settle( true );
			void check( true );
		},
		destroy: () => {
			gone = true;
			window.clearTimeout( poll );
			window.clearTimeout( hide );
			note.remove();
		},
	};
}

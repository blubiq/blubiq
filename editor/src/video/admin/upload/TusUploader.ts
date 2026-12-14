





















import { __, sprintf } from '../../../i18n';
import { errorText } from '../api';
import type {
	TusTicket,
	UploadSnapshot,
	UploadStatus,
	UploadTask,
	Video,
} from '../types';
import { httpStatus, uploadApi } from './api';
import { readDuration } from './duration';
import {
	forget,
	forgetLocation,
	recall,
	recallLocation,
	remember,
	rememberLocation,
} from './resume';
import { SpeedMeter } from './speed';
import {
	TusError,
	tusCreate,
	tusOffset,
	tusPatch,
	type TusRequest,
} from './tus';
import type { UploaderOptions } from './Uploader';





const CHUNK = 32 * 1024 * 1024;

 
const RETRIES = 5;

 
const RETRY_WAIT = 1000;

 
const EMIT_EVERY = 250;

 
const TICKET_MARGIN = 10 * 60 * 1000;

 
class FatalError extends Error {}






const wait = ( ms: number ) =>
	new Promise< void >( ( resolve ) => window.setTimeout( resolve, ms ) );







const retryable = ( error: unknown ): boolean =>
	error instanceof TusError &&
	( 0 === error.status ||
		error.status >= 500 ||
		[ 400, 401, 404, 409, 410, 423, 429 ].includes( error.status ) );

export class TusUploader implements UploadTask {
	readonly file: File;
	private readonly options: UploaderOptions;
	private status: UploadStatus = 'preparing';
	private error = '';
	private videoId: number;
	 
	private readonly explicit: boolean;
	private ticket: TusTicket | null = null;
	 
	private location = '';
	 
	private dead = '';
	 
	private offset = 0;
	 
	private sent = 0;
	private request: TusRequest | null = null;
	 
	private run = 0;
	private readonly speed = new SpeedMeter();
	private timer: number | undefined;
	 
	private duration: number | null = null;

	constructor( options: UploaderOptions ) {
		this.options = options;
		this.file = options.file;
		this.videoId = options.videoId ?? 0;
		this.explicit = !! options.videoId;
	}

	 
	start(): void {
		void this.prepare();
	}

	 
	pause(): void {
		if ( 'uploading' !== this.status && 'preparing' !== this.status ) {
			return;
		}
		this.stop();
		this.setStatus( 'paused' );
	}

	 
	resume(): void {
		if ( 'paused' !== this.status && 'error' !== this.status ) {
			return;
		}
		this.error = '';
		void this.prepare();
	}

	 
	async cancel(): Promise< void > {
		this.stop();
		const id = this.videoId || recall( this.file );
		if ( id ) {
			try {
				await uploadApi.abort( id );
			} catch ( error ) {
				
				if ( 404 !== httpStatus( error ) ) {
					this.error = errorText(
						error,
						__( 'The upload was not canceled.', 'blubiq' )
					);
					this.setStatus( 'error' );
					throw error;
				}
			}
			forgetLocation( id );
		}
		forget( this.file );
		this.setStatus( 'canceled' );
	}

	 
	snapshot(): UploadSnapshot {
		const loaded = Math.min( this.file.size, this.offset + this.sent );
		const speed = 'uploading' === this.status ? this.speed.rate() : 0;
		return {
			name: this.file.name,
			size: this.file.size,
			status: this.status,
			loaded: 'done' === this.status ? this.file.size : loaded,
			speed,
			remaining: speed > 0 ? ( this.file.size - loaded ) / speed : null,
			error: this.error,
			
			cors: false,
			videoId: this.videoId,
		};
	}

	 
	private async prepare(): Promise< void > {
		const run = ++this.run;
		this.setStatus( 'preparing' );
		try {
			const id = this.videoId || recall( this.file );
			const found = id ? await this.sync( id, run ) : false;
			if ( run !== this.run ) {
				return;
			}
			if ( ! found ) {
				if ( null === this.duration ) {
					this.duration = await readDuration( this.file );
					if ( run !== this.run ) {
						return;
					}
				}
				const created = await uploadApi.create( {
					name: this.file.name,
					size: this.file.size,
					type: this.file.type,
					duration: this.duration ?? 0,
				} );
				if ( run !== this.run ) {
					if ( 'canceled' === this.status ) {
						void uploadApi
							.abort( created.video.id )
							.catch( () => undefined );
					} else if ( created.tus ) {
						this.adopt( created.video.id, created.tus );
					}
					return;
				}
				if ( ! created.tus ) {
					throw new FatalError(
						__(
							'The site did not open the upload: check the connection.',
							'blubiq'
						)
					);
				}
				this.adopt( created.video.id, created.tus );
			}
			await this.locate( run );
			if ( run !== this.run ) {
				return;
			}
			this.setStatus( 'uploading' );
			void this.pump( run );
		} catch ( error ) {
			this.fail( run, error );
		}
	}

	





	private adopt( id: number, ticket: TusTicket ): void {
		this.videoId = id;
		this.ticket = ticket;
		remember( this.file, id );
	}

	






	private async sync( id: number, run: number ): Promise< boolean > {
		let reply;
		try {
			reply = await uploadApi.parts( id );
			if ( run !== this.run ) {
				return false;
			}
		} catch ( error ) {
			if ( run !== this.run ) {
				return false;
			}
			const status = httpStatus( error );
			if ( ( 404 === status || 409 === status ) && ! this.explicit ) {
				forget( this.file );
				forgetLocation( id );
				this.videoId = 0;
				return false;
			}
			throw error;
		}
		const { video, tus } = reply;
		const same =
			video.size === this.file.size &&
			( ! video.fileName || video.fileName === this.file.name );
		if ( ! same || ! tus ) {
			if ( this.explicit ) {
				throw new FatalError(
					__(
						'The chosen file is not the video’s file to resume.',
						'blubiq'
					)
				);
			}
			forget( this.file );
			this.videoId = 0;
			return false;
		}
		this.adopt( id, tus );
		return true;
	}

	





	private async locate( run: number ): Promise< void > {
		let known = this.known();
		if ( known && known !== this.dead ) {
			let offset: number | null;
			try {
				offset = await tusOffset( known, this.headers() );
			} catch ( error ) {
				
				if (
					! ( error instanceof TusError ) ||
					! [ 400, 401 ].includes( error.status )
				) {
					throw error;
				}
				await this.renew();
				known = this.known();
				offset = await tusOffset( known, this.headers() );
			}
			if ( run !== this.run ) {
				return;
			}
			if ( null !== offset ) {
				this.location = known;
				this.offset = Math.min( offset, this.file.size );
				return;
			}
			this.dead = known;
		}
		await this.open();
	}

	




	private known(): string {
		return (
			this.ticket?.location ||
			this.location ||
			recallLocation( this.videoId )
		);
	}

	 
	private async open(): Promise< void > {
		let ticket = await this.fresh();
		if ( ticket.location ) {
			
			if ( ticket.location === this.dead ) {
				await this.renew();
				ticket = this.ticket as TusTicket;
			}
			if ( ! ticket.location || ticket.location === this.dead ) {
				throw new FatalError(
					sprintf(
						/* translators: %s: Provider name, e.g. Cloudflare Stream. */
						__(
							'%s no longer has this video’s upload: cancel it and upload the file again.',
							'blubiq'
						),
						this.service()
					)
				);
			}
			this.location = ticket.location;
		} else {
			this.location = await tusCreate(
				ticket.endpoint,
				this.headers(),
				this.file.size,
				{
					filetype: this.file.type || 'application/octet-stream',
					title: ticket.title || this.file.name,
				}
			);
		}
		this.offset = 0;
		rememberLocation( this.videoId, this.location );
	}

	



	private async fresh(): Promise< TusTicket > {
		if (
			! this.ticket ||
			( ! this.ticket.location &&
				this.ticket.expires * 1000 - Date.now() < TICKET_MARGIN )
		) {
			await this.renew();
		}
		return this.ticket as TusTicket;
	}

	 
	private service(): string {
		return this.ticket?.service || __( 'The provider', 'blubiq' );
	}

	 
	private async renew(): Promise< void > {
		const reply = await uploadApi.sign( this.videoId, [] );
		if ( ! reply.tus ) {
			throw new FatalError(
				__( 'The upload no longer exists.', 'blubiq' )
			);
		}
		this.ticket = reply.tus;
	}

	 
	private headers(): Record< string, string > {
		return this.ticket?.headers ?? {};
	}

	




	private async pump( run: number ): Promise< void > {
		let attempt = 0;
		while ( run === this.run && this.offset < this.file.size ) {
			try {
				await this.fresh();
				if ( run !== this.run ) {
					return;
				}
				const end = Math.min( this.file.size, this.offset + CHUNK );
				const request = tusPatch(
					this.location,
					this.headers(),
					this.offset,
					this.file.slice( this.offset, end ),
					( loaded ) => {
						if ( loaded > this.sent ) {
							this.speed.add( loaded - this.sent );
						}
						this.sent = loaded;
						this.later();
					}
				);
				this.request = request;
				const next = await request.done;
				this.request = null;
				if ( run !== this.run ) {
					return;
				}
				this.offset = Math.min( next, this.file.size );
				this.sent = 0;
				attempt = 0;
				this.emit();
			} catch ( error ) {
				this.request = null;
				this.sent = 0;
				if ( run !== this.run ) {
					return;
				}
				if ( attempt >= RETRIES || ! retryable( error ) ) {
					this.fail( run, error );
					return;
				}
				await wait( RETRY_WAIT * 2 ** attempt );
				attempt++;
				if ( run !== this.run ) {
					return;
				}
				try {
					if (
						error instanceof TusError &&
						[ 400, 401 ].includes( error.status )
					) {
						await this.renew();
					}
					
					await this.locate( run );
				} catch ( reason ) {
					if ( attempt >= RETRIES || ! retryable( reason ) ) {
						this.fail( run, reason );
						return;
					}
				}
			}
		}
		if ( run === this.run ) {
			await this.finish( run );
		}
	}

	




	private async finish( run: number ): Promise< void > {
		this.setStatus( 'completing' );
		try {
			const video: Video = await uploadApi.complete( this.videoId, [] );
			if ( run !== this.run ) {
				return;
			}
			forget( this.file );
			forgetLocation( this.videoId );
			this.setStatus( 'done' );
			this.options.onDone( video );
		} catch ( error ) {
			this.fail( run, error );
		}
	}

	





	private fail( run: number, error: unknown ): void {
		if ( run !== this.run ) {
			return;
		}
		this.stop();
		if ( error instanceof FatalError ) {
			this.error = error.message;
		} else if ( error instanceof TusError && 0 === error.status ) {
			const offline =
				typeof navigator !== 'undefined' && false === navigator.onLine;
			this.error = offline
				? __(
						'You are offline: when you are back online press Retry.',
						'blubiq'
					)
				: sprintf(
						/* translators: %s: Provider name, e.g. Bunny Stream. */
						__(
							'%s does not respond to the browser: check the connection (or a network block), then press Retry.',
							'blubiq'
						),
						this.service()
					);
		} else if ( error instanceof TusError ) {
			this.error = sprintf(
				/* translators: 1: Provider name, e.g. Bunny Stream, 2: HTTP code. */
				__(
					'%1$s rejected the upload (error %2$d): press Retry.',
					'blubiq'
				),
				this.service(),
				error.status
			);
		} else {
			this.error = errorText(
				error,
				__( 'The upload stopped: press Retry.', 'blubiq' )
			);
		}
		this.setStatus( 'error' );
	}

	 
	private stop(): void {
		this.run++;
		this.request?.abort();
		this.request = null;
		this.sent = 0;
		this.speed.reset();
	}

	




	private setStatus( status: UploadStatus ): void {
		this.status = status;
		if ( 'uploading' !== status ) {
			this.speed.reset();
		}
		this.emit();
	}

	 
	private emit(): void {
		window.clearTimeout( this.timer );
		this.timer = undefined;
		this.options.onChange( this.snapshot() );
	}

	 
	private later(): void {
		if ( undefined === this.timer ) {
			this.timer = window.setTimeout( () => this.emit(), EMIT_EVERY );
		}
	}
}















import { __, sprintf } from '../../../i18n';
import { errorText } from '../api';
import type { UploadSnapshot, UploadStatus, UploadTask, Video } from '../types';
import { httpStatus, uploadApi } from './api';
import { readDuration } from './duration';
import { PutError, putPart, type PutRequest } from './put';
import { forget, recall, remember } from './resume';
import { SpeedMeter } from './speed';

 
const CONCURRENCY = 4;

 
const SIGN_BATCH = 20;

 
const RETRIES = 3;

 
const RETRY_WAIT = 1000;

 
const URL_LIFE = 50 * 60 * 1000;

 
const EMIT_EVERY = 250;

 
class FatalError extends Error {
	readonly cors: boolean;

	constructor( message: string, cors = false ) {
		super( message );
		this.cors = cors;
	}
}

 
interface Flight {
	request: PutRequest | null;
	loaded: number;
}

export interface UploaderOptions {
	file: File;
	 
	videoId?: number;
	onChange: ( snapshot: UploadSnapshot ) => void;
	 
	onDone: ( video: Video ) => void;
}






const wait = ( ms: number ) =>
	new Promise< void >( ( resolve ) => window.setTimeout( resolve, ms ) );

 
const corsText = () =>
	__(
		'Storage does not respond to the browser: almost always the bucket is missing CORS rules. Use “Prepare the bucket” in the Connection tab, then press Retry.',
		'blubiq'
	);

export class Uploader implements UploadTask {
	readonly file: File;
	private readonly options: UploaderOptions;
	private status: UploadStatus = 'preparing';
	private error = '';
	private cors = false;
	private videoId: number;
	 
	private readonly explicit: boolean;
	private partSize = 0;
	private partCount = 0;
	 
	private readonly done = new Map< number, string >();
	private readonly flights = new Map< number, Flight >();
	private readonly urls = new Map< number, { url: string; at: number } >();
	private signing: Promise< void > | null = null;
	 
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
		this.cors = false;
		if ( 'error' === this.status || ! this.partCount ) {
			void this.prepare();
			return;
		}
		this.run++;
		this.setStatus( 'uploading' );
		this.pump();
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
		}
		forget( this.file );
		this.setStatus( 'canceled' );
	}

	 
	snapshot(): UploadSnapshot {
		let loaded = 0;
		this.done.forEach( ( _, number ) => {
			loaded += this.partBytes( number );
		} );
		this.flights.forEach( ( flight ) => {
			loaded += flight.loaded;
		} );
		loaded = Math.min( loaded, this.file.size );
		const speed = 'uploading' === this.status ? this.speed.rate() : 0;
		return {
			name: this.file.name,
			size: this.file.size,
			status: this.status,
			loaded: 'done' === this.status ? this.file.size : loaded,
			speed,
			remaining: speed > 0 ? ( this.file.size - loaded ) / speed : null,
			error: this.error,
			cors: this.cors,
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
					} else {
						
						this.adopt( created.video.id, created.partSize );
					}
					return;
				}
				this.adopt( created.video.id, created.partSize );
			}
			this.setStatus( 'uploading' );
			this.pump();
		} catch ( error ) {
			this.fail( run, error );
		}
	}

	





	private adopt( id: number, partSize: number ): void {
		this.videoId = id;
		this.partSize = partSize;
		this.partCount = Math.max( 1, Math.ceil( this.file.size / partSize ) );
		this.done.clear();
		this.urls.clear();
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
				this.videoId = 0;
				return false;
			}
			throw error;
		}
		const { video, parts } = reply;
		const same =
			video.size === this.file.size &&
			( ! video.fileName || video.fileName === this.file.name );
		if ( ! same || ! video.partSize ) {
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
		this.adopt( id, video.partSize );
		parts.forEach( ( part ) => {
			
			if (
				part.etag &&
				part.number >= 1 &&
				part.number <= this.partCount &&
				part.size === this.partBytes( part.number )
			) {
				this.done.set( part.number, part.etag );
			}
		} );
		return true;
	}

	 
	private pump(): void {
		if ( 'uploading' !== this.status ) {
			return;
		}
		while ( this.flights.size < CONCURRENCY ) {
			const next = this.nextPart();
			if ( ! next ) {
				break;
			}
			void this.send( next, this.run );
		}
		if ( 0 === this.flights.size && this.done.size >= this.partCount ) {
			void this.finish( this.run );
			return;
		}
		this.emit();
	}

	 
	private nextPart(): number {
		for ( let number = 1; number <= this.partCount; number++ ) {
			if ( ! this.done.has( number ) && ! this.flights.has( number ) ) {
				return number;
			}
		}
		return 0;
	}

	




	private partBytes( number: number ): number {
		const start = ( number - 1 ) * this.partSize;
		return Math.max( 0, Math.min( this.partSize, this.file.size - start ) );
	}

	





	private async send( number: number, run: number ): Promise< void > {
		const flight: Flight = { request: null, loaded: 0 };
		this.flights.set( number, flight );
		for ( let attempt = 0; ; attempt++ ) {
			try {
				const url = await this.urlFor( number );
				if ( run !== this.run ) {
					return;
				}
				const start = ( number - 1 ) * this.partSize;
				const request = putPart(
					url,
					this.file.slice( start, start + this.partBytes( number ) ),
					( loaded ) => {
						if ( loaded > flight.loaded ) {
							this.speed.add( loaded - flight.loaded );
						}
						flight.loaded = loaded;
						this.later();
					}
				);
				flight.request = request;
				const etag = await request.done;
				if ( run !== this.run ) {
					return;
				}
				if ( ! etag ) {
					
					throw new FatalError(
						__(
							'Storage receives the parts but does not let the browser read their signature (ETag): the bucket is missing CORS rules. Use “Prepare the bucket” in the Connection tab, then press Retry.',
							'blubiq'
						),
						true
					);
				}
				this.flights.delete( number );
				this.urls.delete( number );
				this.done.set( number, etag );
				this.pump();
				return;
			} catch ( error ) {
				if ( run !== this.run ) {
					return;
				}
				flight.request = null;
				flight.loaded = 0;
				if ( error instanceof FatalError || attempt >= RETRIES ) {
					this.fail( run, error );
					return;
				}
				
				if ( error instanceof PutError && error.status >= 400 ) {
					this.urls.delete( number );
				}
				await wait( RETRY_WAIT * 2 ** attempt );
				if ( run !== this.run ) {
					return;
				}
			}
		}
	}

	




	private async urlFor( number: number ): Promise< string > {
		const fresh = () => {
			const known = this.urls.get( number );
			return known && Date.now() - known.at < URL_LIFE ? known.url : '';
		};
		let url = fresh();
		if ( url ) {
			return url;
		}
		
		if ( this.signing ) {
			await this.signing.catch( () => undefined );
			url = fresh();
			if ( url ) {
				return url;
			}
		}
		await this.sign( number );
		url = fresh();
		if ( ! url ) {
			throw new Error(
				__( 'The server did not sign a part of the video.', 'blubiq' )
			);
		}
		return url;
	}

	




	private sign( from: number ): Promise< void > {
		const numbers: number[] = [];
		for (
			let number = from;
			number <= this.partCount && numbers.length < SIGN_BATCH;
			number++
		) {
			const known = this.urls.get( number );
			const fresh = known && Date.now() - known.at < URL_LIFE;
			if ( ! this.done.has( number ) && ! fresh ) {
				numbers.push( number );
			}
		}
		const at = Date.now();
		const signing = uploadApi
			.sign( this.videoId, numbers )
			.then( ( reply ) => {
				Object.entries( reply.urls ).forEach( ( [ key, url ] ) =>
					this.urls.set( Number( key ), { url, at } )
				);
			} )
			.catch( ( error ) => {
				const status = httpStatus( error );
				
				if ( 404 === status || 409 === status ) {
					throw new FatalError(
						errorText(
							error,
							__( 'The upload no longer exists.', 'blubiq' )
						)
					);
				}
				throw error;
			} )
			.finally( () => {
				if ( this.signing === signing ) {
					this.signing = null;
				}
			} );
		this.signing = signing;
		return signing;
	}

	




	private async finish( run: number ): Promise< void > {
		this.setStatus( 'completing' );
		try {
			const parts = [ ...this.done.entries() ]
				.sort( ( a, b ) => a[ 0 ] - b[ 0 ] )
				.map( ( [ number, etag ] ) => ( { number, etag } ) );
			const video = await uploadApi.complete( this.videoId, parts );
			if ( run !== this.run ) {
				return;
			}
			forget( this.file );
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
		this.cors = false;
		if ( error instanceof FatalError ) {
			this.error = error.message;
			this.cors = error.cors;
		} else if ( error instanceof PutError && 0 === error.status ) {
			const offline =
				typeof navigator !== 'undefined' && false === navigator.onLine;
			this.error = offline
				? __(
						'You are offline: when you are back online press Retry.',
						'blubiq'
					)
				: corsText();
			this.cors = ! offline;
		} else if ( error instanceof PutError ) {
			this.error = sprintf(
				/* translators: %d: Storage HTTP code. */
				__(
					'Storage rejected a part of the video (error %d): press Retry.',
					'blubiq'
				),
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
		this.flights.forEach( ( flight ) => flight.request?.abort() );
		this.flights.clear();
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

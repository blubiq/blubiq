






























import { qualityName } from './format';

export type EngineKind = 'hls' | 'native' | 'none';

 
interface HlsLevel {
	width: number;
	height: number;
	bitrate: number;
}
interface HlsErrorData {
	type: string;
	details: string;
	fatal: boolean;
}
interface HlsInstance {
	readonly levels: HlsLevel[];
	currentLevel: number;
	nextLevel: number;
	 
	autoLevelCapping: number;
	loadSource: ( url: string ) => void;
	attachMedia: ( media: HTMLMediaElement ) => void;
	startLoad: () => void;
	recoverMediaError: () => void;
	destroy: () => void;
	on: (
		event: string,
		listener: ( event: string, data: HlsErrorData ) => void
	) => void;
}
interface HlsClass {
	new ( config: Record< string, unknown > ): HlsInstance;
	isSupported: () => boolean;
	readonly Events: {
		MANIFEST_PARSED: string;
		LEVEL_SWITCHED: string;
		ERROR: string;
	};
	readonly ErrorTypes: { NETWORK_ERROR: string; MEDIA_ERROR: string };
}
type HlsWindow = Window & {
	Hls?: HlsClass;
	MediaSource?: unknown;
	ManagedMediaSource?: unknown;
};

const HLS_TYPE = 'application/vnd.apple.mpegurl';

 
export function chooseEngine( mse: boolean, native: boolean ): EngineKind {
	if ( mse ) {
		return 'hls';
	}
	return native ? 'native' : 'none';
}

 
export function canPlayNative( video: HTMLVideoElement ): boolean {
	return video.canPlayType( HLS_TYPE ) !== '';
}

 
export function detectEngine( video: HTMLVideoElement ): EngineKind {
	const w = window as HlsWindow;
	return chooseEngine(
		!! ( w.MediaSource || w.ManagedMediaSource ),
		canPlayNative( video )
	);
}

let loading: Promise< HlsClass > | null = null;

 
let building: Promise< HlsClass > | null = null;

 
const builds = new Map< string, Promise< HlsClass > >();







function inject( src: string, done: () => void ): Promise< HlsClass > {
	const w = window as HlsWindow;
	return new Promise< HlsClass >( ( resolve, reject ) => {
		const script = document.createElement( 'script' );
		const fail = () => {
			done();
			script.remove();
			reject( new Error( 'hls.js' ) );
		};
		script.src = src;
		script.async = true;
		script.onload = () => ( w.Hls ? resolve( w.Hls ) : fail() );
		script.onerror = fail;
		document.head.appendChild( script );
	} );
}

 
export function loadHls( src: string ): Promise< HlsClass > {
	const w = window as HlsWindow;
	if ( w.Hls ) {
		return Promise.resolve( w.Hls );
	}
	
	if ( building ) {
		return building.catch( () => loadHls( src ) );
	}
	
	if ( ! src ) {
		return Promise.reject( new Error( 'hls.js' ) );
	}
	loading ??= inject( src, () => {
		loading = null;
	} );
	return loading;
}









export function loadHlsBuild( src: string ): Promise< HlsClass > {
	const known = builds.get( src );
	if ( known ) {
		return known;
	}
	const before = loading ? loading.catch( () => undefined ) : null;
	const promise = ( before ?? Promise.resolve() ).then( () =>
		inject( src, () => {
			builds.delete( src );
		} )
	);
	builds.set( src, promise );
	building = promise;
	const clear = () => {
		if ( building === promise ) {
			building = null;
		}
	};
	promise.then( clear, clear );
	return promise;
}

 
export interface Engine {
	kind: 'hls' | 'native';
	 
	labels: () => string[];
	 
	current: () => string;
	 
	pick: ( label: string ) => void;
	destroy: () => void;
}

export interface EngineOptions {
	kind: 'hls' | 'native';
	src: string;
	 
	start: number;
	 
	hlsUrl: string;
	 
	hlsBuild?: string;
	 
	hlsConfig?: Record< string, unknown >;
	 
	maxHeight?: number;
	 
	wanted: string;
	 
	onLevels: () => void;
	 
	onFatal: ( details: string ) => void;
}






export function createEngine(
	video: HTMLVideoElement,
	options: EngineOptions
): Promise< Engine > {
	if ( options.kind === 'native' ) {
		return Promise.resolve( nativeEngine( video, options ) );
	}
	const native = canPlayNative( video );
	const load = options.hlsBuild
		? loadHlsBuild( options.hlsBuild )
		: loadHls( options.hlsUrl );
	return load.then(
		( Hls ) => {
			if ( Hls.isSupported() ) {
				return hlsEngine( Hls, video, options );
			}
			if ( native ) {
				return nativeEngine( video, options );
			}
			throw new Error( 'unsupported' );
		},
		( error: unknown ) => {
			
			
			if ( native && ! options.hlsBuild ) {
				return nativeEngine( video, options );
			}
			throw error;
		}
	);
}

 
export function nativeEngine(
	video: HTMLVideoElement,
	options: EngineOptions
): Engine {
	const onMeta = () => {
		if ( options.start > 0 ) {
			video.currentTime = options.start;
		}
	};
	const onError = () => options.onFatal( '' );
	video.addEventListener( 'loadedmetadata', onMeta, { once: true } );
	video.addEventListener( 'error', onError );
	video.addEventListener( 'resize', options.onLevels );
	video.src = options.src;
	return {
		kind: 'native',
		labels: () => [],
		current: () => qualityName( video.videoWidth, video.videoHeight ),
		pick: () => {},
		destroy: () => {
			video.removeEventListener( 'loadedmetadata', onMeta );
			video.removeEventListener( 'error', onError );
			video.removeEventListener( 'resize', options.onLevels );
			video.removeAttribute( 'src' );
			video.load();
		},
	};
}

function hlsEngine(
	Hls: HlsClass,
	video: HTMLVideoElement,
	options: EngineOptions
): Promise< Engine > {
	return new Promise( ( resolve, reject ) => {
		const hls = new Hls( {
			abrEwmaDefaultEstimate: 4_000_000,
			
			maxBufferLength: 180,
			maxMaxBufferLength: 600,
			maxBufferSize: 120e6,
			backBufferLength: 90,
			startPosition: options.start > 0 ? options.start : -1,
			enableWorker: true,
			
			lowLatencyMode: false,
			...( options.hlsConfig ?? {} ),
		} );
		const cap = Math.max( 0, options.maxHeight ?? 0 );
		const fits = ( level: HlsLevel ) => ! cap || level.height <= cap;
		let ready = false;
		let network = 0;
		let media = 0;
		const name = ( level?: HlsLevel ) =>
			level
				? qualityName( level.width, level.height ) ||
					`${ Math.round( level.bitrate / 1000 ) } kbps`
				: '';
		
		const labels = () => {
			const out: string[] = [];
			hls.levels
				.filter( fits )
				.sort(
					( a, b ) => b.height - a.height || b.bitrate - a.bitrate
				)
				.forEach( ( level ) => {
					const label = name( level );
					if ( label && ! out.includes( label ) ) {
						out.push( label );
					}
				} );
			return out;
		};
		const pick = ( label: string ) => {
			if ( ! label ) {
				
				hls.nextLevel = -1;
				return;
			}
			
			let best = -1;
			hls.levels.forEach( ( level, i ) => {
				if (
					fits( level ) &&
					name( level ) === label &&
					( best < 0 || level.bitrate > hls.levels[ best ].bitrate )
				) {
					best = i;
				}
			} );
			if ( best >= 0 ) {
				hls.currentLevel = best;
			}
		};
		
		const onPlaying = () => {
			network = 0;
			media = 0;
		};
		const engine: Engine = {
			kind: 'hls',
			labels,
			current: () => name( hls.levels[ hls.currentLevel ] ),
			pick,
			destroy: () => {
				video.removeEventListener( 'playing', onPlaying );
				hls.destroy();
			},
		};
		video.addEventListener( 'playing', onPlaying );
		hls.on( Hls.Events.ERROR, ( _event, data ) => {
			if ( ! data.fatal ) {
				return;
			}
			
			const manifest = String( data.details ).startsWith( 'manifest' );
			if (
				! manifest &&
				data.type === Hls.ErrorTypes.NETWORK_ERROR &&
				network++ < 1
			) {
				hls.startLoad();
				return;
			}
			if ( data.type === Hls.ErrorTypes.MEDIA_ERROR && media++ < 1 ) {
				hls.recoverMediaError();
				return;
			}
			if ( ready ) {
				options.onFatal( String( data.details ) );
			} else {
				engine.destroy();
				reject( new Error( data.details ) );
			}
		} );
		hls.on( Hls.Events.MANIFEST_PARSED, () => {
			ready = true;
			if ( cap ) {
				hls.autoLevelCapping = topLevel( hls.levels, cap );
			}
			if ( options.wanted ) {
				pick( options.wanted );
			}
			resolve( engine );
		} );
		hls.on( Hls.Events.LEVEL_SWITCHED, () => options.onLevels() );
		hls.loadSource( options.src );
		hls.attachMedia( video );
	} );
}








export function topLevel( levels: HlsLevel[], cap: number ): number {
	let top = -1;
	levels.forEach( ( level, i ) => {
		if ( level.height > cap ) {
			return;
		}
		const best = top >= 0 ? levels[ top ] : null;
		if (
			! best ||
			level.height > best.height ||
			( level.height === best.height && level.bitrate > best.bitrate )
		) {
			top = i;
		}
	} );
	return top;
}

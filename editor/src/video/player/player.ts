




















import { __, sprintf, _x } from '../../i18n';
import { barSegments, segmentAt, segmentFill, type Segment } from './chapters';
import {
	attr,
	buildControls,
	drag,
	el,
	LABEL,
	renderSegments,
	setButton,
	type SegmentView,
} from './controls';
import { deepLinkTime } from './deeplink';
import {
	canPlayNative,
	createEngine,
	detectEngine,
	nativeEngine,
	type Engine,
	type EngineKind,
	type EngineOptions,
} from './engine';
import {
	formatRate,
	formatTime,
	inkOn,
	languageName,
	pageLocale,
	progressText,
} from './format';
import {
	activatesControl,
	isTypingTarget,
	keyAction,
	type KeyAction,
} from './keyboard';
import { createDownloader } from './download';
import { iconSet } from './icons';
import { createMenu, type MenuItem, type MenuPanel } from './menu';
import { loadThumbnails, thumbnailAt, type Thumbnail } from './thumbnails';
import type {
	EngineOverride,
	PlayerConfig,
	PlayerContext,
	PlayerHandle,
	PlayerSource,
} from './types';
import { DEFAULT_UI, timeLabel } from './ui';

 
export interface MountedPlayer extends PlayerHandle {
	context: PlayerContext;
}

const EMIT_EVERY = 5000;
 
const THUMB_W = 176;
const THUMB_H = 128;
const STATES = [
	'is-fresh',
	'is-playing',
	'is-waiting',
	'is-idle',
	'is-ended',
	'is-error',
	'is-fullscreen',
	'is-menu',
	'is-previewing',
	'is-scrubbing',
	'is-small',
	'is-tiny',
	'has-thumb',
];

 
const mounted = new Set< HTMLVideoElement >();

 
let linkShown = false;

const noop = () => {};

 
const setting = ( name: string, value: string ) =>
	sprintf(
		/* translators: 1: Setting, 2: Value. */
		__( '%1$s: %2$s', 'blubiq' ),
		name,
		value
	);

type WebkitDocument = Document & {
	webkitFullscreenElement?: Element | null;
	webkitFullscreenEnabled?: boolean;
	webkitExitFullscreen?: () => void;
};
type WebkitElement = HTMLElement & { webkitRequestFullscreen?: () => void };
type WebkitVideo = HTMLVideoElement & {
	webkitEnterFullscreen?: () => void;
	webkitSupportsPresentationMode?: ( mode: string ) => boolean;
	webkitSetPresentationMode?: ( mode: string ) => void;
	webkitPresentationMode?: string;
};
type Orientation = ScreenOrientation & {
	lock?: ( orientation: string ) => Promise< void >;
	unlock?: () => void;
};

export function createPlayer(
	figure: HTMLElement,
	video: HTMLVideoElement,
	config: PlayerConfig
): MountedPlayer {
	const controller = new AbortController();
	const signal = controller.signal;
	const on = (
		target: EventTarget,
		type: string,
		listener: ( e: Event ) => void,
		capture = false
	) => target.addEventListener( type, listener, { signal, capture } );

	const cls = figure.classList;
	const doc = document as WebkitDocument;
	const webkit = video as WebkitVideo;
	const locale = pageLocale();
	const detected = detectEngine( video );
	
	let override: EngineOverride | null = null;
	const engineKind = (): EngineKind =>
		override?.prefer === 'native' && canPlayNative( video )
			? 'native'
			: detected;
	const hasChapters = config.chapters.length > 0;
	const ui = config.ui ?? DEFAULT_UI;
	const draw = iconSet( config.icons );
	const rates = ui.speeds;
	
	const hideAfter = ui.hideAfter * 1000;

	
	const added: string[] = [];
	const ensureClass = ( name: string ) => {
		if ( ! cls.contains( name ) ) {
			cls.add( name );
			added.push( name );
		}
	};
	ensureClass( 'bqvideo-player' );
	if ( ! /\bis-theme-/.test( figure.className ) ) {
		ensureClass( `is-theme-${ config.theme }` );
	}
	cls.add( 'is-fresh' );
	if ( ! config.controls ) {
		ensureClass( 'is-bare' );
	}
	
	if ( ! ui.volume ) {
		ensureClass( 'is-no-volume' );
	}
	if ( ui.time === 'none' ) {
		ensureClass( 'is-no-time' );
	}
	if ( ! ui.chapter ) {
		ensureClass( 'is-no-chapter' );
	}
	
	if ( config.icons?.chapters ) {
		ensureClass( 'has-chapter-icon' );
	}
	attr( figure, 'data-bqvideo-ready', '' );
	
	const hadTabindex = figure.hasAttribute( 'tabindex' );
	if ( ! hadTabindex ) {
		figure.tabIndex = -1;
	}
	
	let ownInk = false;
	if ( cls.contains( 'is-theme-colore' ) ) {
		const accent =
			getComputedStyle( figure ).getPropertyValue( '--bqvideo-accent' );
		
		if (
			accent.trim() &&
			! figure.style.getPropertyValue( '--bqvideo-on-accent' )
		) {
			figure.style.setProperty( '--bqvideo-on-accent', inkOn( accent ) );
			ownInk = true;
		}
	}

	video.controls = false;
	video.playsInline = true;
	video.muted = config.muted || config.autoplay;
	
	video.loop = config.loop && ! ( config.start > 0 );

	const tracks = config.subtitles.map( ( subtitle ) => {
		const track = document.createElement( 'track' );
		track.kind = 'subtitles';
		track.src = subtitle.src;
		track.srclang = subtitle.language;
		track.label =
			subtitle.label || languageName( subtitle.language, locale );
		video.appendChild( track );
		track.track.mode = 'disabled';
		return track;
	} );
	const pageLanguage = locale.slice( 0, 2 ).toLowerCase();
	
	const preferred = config.subtitles.findIndex( ( s ) => s.default === true );
	let lastSubtitle = Math.max(
		0,
		preferred >= 0
			? preferred
			: tracks.findIndex( ( t ) =>
					t.srclang.toLowerCase().startsWith( pageLanguage )
				)
	);

	const canPip =
		( !! document.pictureInPictureEnabled &&
			typeof video.requestPictureInPicture === 'function' &&
			! video.disablePictureInPicture ) ||
		!! webkit.webkitSupportsPresentationMode?.( 'picture-in-picture' );
	const canFullscreen = !! (
		doc.fullscreenEnabled ||
		doc.webkitFullscreenEnabled ||
		webkit.webkitEnterFullscreen
	);

	
	if (
		! ui.speed &&
		! ( ui.quality && detected !== 'none' ) &&
		! tracks.length &&
		! hasChapters
	) {
		ensureClass( 'is-no-settings' );
	}

	const controls = buildControls( figure, {
		captions: tracks.length > 0 && ui.captions,
		pip: canPip && ui.pip,
		fullscreen: canFullscreen && ui.fullscreen,
		skip: ui.skip,
		download: !! config.download,
		draw,
	} );
	const {
		bar,
		big,
		captions,
		cc,
		chapter,
		download: downloadButton,
		errorText,
		forward,
		fullscreen,
		knob,
		layer,
		live: liveRegion,
		menu: menuBox,
		mute,
		nodes,
		pip,
		play: playButton,
		preview,
		previewChapter,
		previewImage,
		previewSprite,
		previewTime,
		progress,
		rail,
		retry: retryButton,
		rewind,
		settings,
		time: timeText,
		volume,
		volumeFill,
		volumeKnob,
	} = controls;
	const bigLabel = config.title
		? /* translators: %s: Title. */
			sprintf( __( 'Play: %s', 'blubiq' ), config.title )
		: LABEL.play;

	 
	let engine: Engine | null = null;
	let starting: Promise< Engine > | null = null;
	let failed = false;
	let destroyed = false;
	let intent: 'user' | 'auto' = 'user';
	
	const linked = deepLinkTime(
		window.location.search,
		config.id,
		config.duration
	);
	let startAt = linked ?? config.start;
	let wanted = '';
	let subtitle = -1;
	let nativeFullscreen = false;
	let segments: Segment[] = [];
	let views: SegmentView[] = [];
	let builtFor = -1;
	let chapterIndex = -1;
	let lastSecond = -1;
	let lastEmit = 0;
	let idle = false;
	let hideTimer = 0;
	let liveTimer = 0;
	let raf = 0;
	let scrubbing = false;
	let scrubTime = 0;
	let pointer = 'mouse';
	let swallowClick = false;
	let thumbs: Thumbnail[] | null = null;
	let thumbsAsked = false;
	let sprite = '';

	
	const liveEnd = () =>
		video.seekable.length > 0
			? video.seekable.end( video.seekable.length - 1 )
			: 0;
	const duration = () => {
		if ( Number.isFinite( video.duration ) && video.duration > 0 ) {
			return video.duration;
		}
		return video.duration === Infinity && liveEnd() > 0
			? liveEnd()
			: config.duration;
	};
	const current = () =>
		engine && video.readyState > 0 ? video.currentTime : startAt;
	const shown = () => ( scrubbing ? scrubTime : current() );
	const fresh = () => cls.contains( 'is-fresh' );

	const emit = ( name: string ) =>
		figure.dispatchEvent(
			new CustomEvent( `bqvideo:${ name }`, {
				bubbles: true,
				detail: {
					id: config.id,
					currentTime: video.currentTime,
					duration: duration(),
				},
			} )
		);

	 
	const announce = ( message: string, delay = 100 ) => {
		window.clearTimeout( liveTimer );
		liveRegion.textContent = '';
		liveTimer = window.setTimeout( () => {
			liveRegion.textContent = message;
		}, delay );
	};

	const setWaiting = ( value: boolean ) => cls.toggle( 'is-waiting', value );

	 
	const keyboardInside = () => {
		const active = figure.ownerDocument.activeElement;
		if ( ! active || ! bar.contains( active ) ) {
			return false;
		}
		try {
			return active.matches( ':focus-visible' );
		} catch {
			return true;
		}
	};
	const hideable = () =>
		hideAfter > 0 &&
		! video.paused &&
		! menu.isOpen() &&
		! scrubbing &&
		! keyboardInside();
	const loop = () => {
		if ( raf || video.paused || idle ) {
			return;
		}
		raf = requestAnimationFrame( () => {
			raf = 0;
			paint();
			loop();
		} );
	};
	const setIdle = ( value: boolean ) => {
		idle = value;
		cls.toggle( 'is-idle', value );
		if ( ! value ) {
			loop();
		}
	};
	const poke = () => {
		setIdle( false );
		window.clearTimeout( hideTimer );
		if ( hideAfter <= 0 ) {
			return;
		}
		hideTimer = window.setTimeout( () => {
			if ( hideable() ) {
				setIdle( true );
			}
		}, hideAfter );
	};

	 
	const bufferedEnd = () => {
		const ranges = video.buffered;
		const time = video.currentTime;
		for ( let i = 0; i < ranges.length; i++ ) {
			if ( ranges.start( i ) <= time + 1 && ranges.end( i ) >= time ) {
				return ranges.end( i );
			}
		}
		return 0;
	};

	const paint = () => {
		const d = duration();
		const time = shown();
		const loaded = engine ? bufferedEnd() : 0;
		for ( const view of views ) {
			view.played.style.transform = `scaleX(${ segmentFill( view.segment, time ) })`;
			view.loaded.style.transform = `scaleX(${ segmentFill( view.segment, loaded ) })`;
		}
		knob.style.left = `${ d > 0 ? Math.min( 100, ( time / d ) * 100 ) : 0 }%`;
	};

	const paintTime = ( force = false ) => {
		const time = shown();
		const d = duration();
		timeText.textContent = timeLabel( ui.time, time, d );
		
		const second = Math.floor( time );
		if (
			force ||
			( second !== lastSecond &&
				figure.ownerDocument.activeElement !== progress )
		) {
			lastSecond = second;
			attr( progress, 'aria-valuenow', String( second ) );
			attr( progress, 'aria-valuetext', progressText( time, d ) );
		}
		if ( ! hasChapters ) {
			return;
		}
		const index = segmentAt( segments, time );
		if ( index !== chapterIndex ) {
			chapterIndex = index;
			const title = segments[ index ]?.title ?? '';
			chapter.textContent = title;
			if ( title && config.icons?.chapters ) {
				chapter.insertAdjacentHTML( 'afterbegin', draw( 'chapters' ) );
			}
			attr(
				chapter,
				'aria-label',
				title
					? sprintf(
							/* translators: %s: Chapter. */
							__( 'Chapter: %s. Show chapters', 'blubiq' ),
							title
						)
					: __( 'Show chapters', 'blubiq' )
			);
			menu.refresh();
		}
	};

	 
	const layout = () => {
		const d = duration();
		if ( Math.abs( d - builtFor ) < 0.5 ) {
			return;
		}
		builtFor = d;
		segments = barSegments( config.chapters, d );
		views = renderSegments( rail, segments, d );
		chapterIndex = -1;
		attr( progress, 'aria-valuemax', String( Math.floor( d ) ) );
		paint();
		paintTime( true );
	};

	const seek = ( time: number ) => {
		const d = duration();
		const target = Math.max( 0, d > 0 ? Math.min( time, d ) : time );
		if ( engine && video.readyState > 0 ) {
			video.currentTime = target;
		} else {
			
			startAt = target;
		}
		cls.remove( 'is-ended' );
		paint();
		paintTime( true );
	};

	 
	const ratioAt = ( clientX: number ) => {
		const rect = rail.getBoundingClientRect();
		return rect.width
			? Math.min( 1, Math.max( 0, ( clientX - rect.left ) / rect.width ) )
			: 0;
	};

	const paintThumb = ( thumb: Thumbnail ) => {
		const w = thumb.w || THUMB_W;
		const h = thumb.h || Math.round( ( THUMB_W * 9 ) / 16 );
		const scale = Math.min( 1, THUMB_W / w, THUMB_H / h );
		previewImage.style.width = `${ Math.round( w * scale ) }px`;
		previewImage.style.height = `${ Math.round( h * scale ) }px`;
		const style = previewSprite.style;
		if ( sprite !== thumb.url ) {
			sprite = thumb.url;
			style.backgroundImage = `url("${ thumb.url }")`;
		}
		style.width = `${ w }px`;
		style.height = `${ h }px`;
		style.backgroundPosition = thumb.w
			? `-${ thumb.x }px -${ thumb.y }px`
			: 'center';
		style.backgroundSize = thumb.w ? 'auto' : 'cover';
		style.transform = `scale(${ scale })`;
	};

	const showPreview = ( clientX: number ) => {
		const d = duration();
		if ( ! d ) {
			return;
		}
		
		if ( config.thumbnails && ! thumbsAsked ) {
			thumbsAsked = true;
			loadThumbnails( config.thumbnails ).then( ( list ) => {
				thumbs = list;
			}, noop );
		}
		const time = ratioAt( clientX ) * d;
		const thumb = thumbs ? thumbnailAt( thumbs, time ) : null;
		cls.toggle( 'has-thumb', !! thumb );
		if ( thumb ) {
			paintThumb( thumb );
		}
		previewChapter.textContent = hasChapters
			? ( segments[ segmentAt( segments, time ) ]?.title ?? '' )
			: '';
		previewTime.textContent = formatTime( time );
		cls.add( 'is-previewing' );
		const box = figure.getBoundingClientRect();
		const width = preview.offsetWidth;
		const x = Math.max(
			8,
			Math.min( clientX - box.left - width / 2, box.width - width - 8 )
		);
		preview.style.transform = `translateX(${ Math.round( x ) }px)`;
	};
	const hidePreview = () => cls.remove( 'is-previewing' );

	 
	 
	const explain = ( details: string ) => {
		try {
			return override?.explain?.( details ) ?? '';
		} catch {
			return '';
		}
	};

	const fail = ( canRetry: boolean, message = '' ) => {
		failed = true;
		setWaiting( false );
		menu.close();
		if ( message ) {
			errorText.textContent = message;
		} else {
			errorText.textContent = canRetry
				? __( 'The video could not be played.', 'blubiq' )
				: __( 'This browser can’t play the video.', 'blubiq' );
		}
		retryButton.style.display = canRetry ? '' : 'none';
		cls.add( 'is-error' );
		
		if ( canRetry || ! message ) {
			emit( 'error' );
		}
	};

	



	let held: Promise< void > | null = null;
	const hold = ( ready: Promise< unknown > ) => {
		const all: Promise< void > = Promise.allSettled( [ held, ready ] ).then(
			() => {
				if ( held === all ) {
					held = null;
				}
			}
		);
		held = all;
	};

	 
	const setSource = ( source: PlayerSource ) => {
		if ( typeof source.hls === 'string' && source.hls ) {
			config.hls = source.hls;
		}
		
		if (
			typeof source.thumbnails === 'string' &&
			source.thumbnails !== config.thumbnails &&
			! thumbs
		) {
			config.thumbnails = source.thumbnails;
			thumbsAsked = false;
		}
		
		if (
			typeof source.download === 'string' &&
			source.download &&
			config.download
		) {
			config.download = source.download;
		}
		
		( source.subtitles ?? [] ).forEach( ( src, i ) => {
			const track = tracks[ i ];
			if ( track && src && track.readyState !== 2 ) {
				track.src = src;
				config.subtitles[ i ].src = src;
			}
		} );
	};

	 
	const setEngine = ( next: EngineOverride ) => {
		override = next && typeof next === 'object' ? { ...next } : null;
	};

	const engineOptions = (): EngineOptions => ( {
		kind: engineKind() === 'native' ? 'native' : 'hls',
		src: config.hls,
		start: startAt,
		hlsUrl: window.bqVideoPlayerSettings?.hlsUrl ?? '',
		hlsBuild: override?.hlsBuild || undefined,
		hlsConfig: override?.hlsConfig,
		maxHeight: override?.maxHeight,
		wanted,
		onLevels: () => menu.refresh(),
		onFatal: ( details ) => fail( true, explain( details ) ),
	} );

	const pastEnd = () =>
		config.end > 0 && video.currentTime >= config.end - 0.25;

	const startPlayback = () => {
		if ( destroyed || failed ) {
			return;
		}
		if ( video.ended || pastEnd() ) {
			video.currentTime = config.start;
		}
		video.play().catch( ( error: unknown ) => {
			
			if (
				error instanceof DOMException &&
				error.name === 'NotAllowedError'
			) {
				setWaiting( false );
			}
		} );
	};

	const play = ( how: 'user' | 'auto' ) => {
		intent = how;
		if ( failed || destroyed ) {
			return;
		}
		
		
		if ( held ) {
			const waiting = held;
			setWaiting( true );
			waiting.then( () => {
				if ( ! destroyed ) {
					setWaiting( false );
					play( how );
				}
			} );
			return;
		}
		const kind = engineKind();
		if ( kind === 'none' || ! config.hls ) {
			fail( false );
			return;
		}
		
		if ( config.drm && ! override ) {
			fail(
				false,
				__(
					'This video is DRM-protected: watch it on the site’s pages.',
					'blubiq'
				)
			);
			return;
		}
		
		if ( ! engine && kind === 'native' ) {
			engine = nativeEngine( video, engineOptions() );
		}
		if ( engine ) {
			startPlayback();
			return;
		}
		if ( how === 'user' ) {
			
			video.load();
		}
		setWaiting( true );
		if ( ! starting ) {
			starting = createEngine( video, engineOptions() );
			starting.then(
				( ready ) => {
					if ( destroyed ) {
						ready.destroy();
					} else {
						engine = ready;
					}
				},
				( error: unknown ) => {
					starting = null;
					if ( ! destroyed ) {
						fail(
							true,
							explain(
								error instanceof Error ? error.message : ''
							)
						);
					}
				}
			);
		}
		starting.then( startPlayback, noop );
	};

	const pause = () => {
		intent = 'user';
		video.pause();
	};
	const toggle = () =>
		video.paused || video.ended ? play( 'user' ) : pause();

	const retry = () => {
		const at = video.currentTime;
		failed = false;
		cls.remove( 'is-error' );
		if ( at > 0 ) {
			startAt = at;
		}
		engine?.destroy();
		engine = null;
		starting = null;
		figure.focus( { preventScroll: true } );
		play( 'user' );
	};

	const finish = () => {
		cls.add( 'is-ended' );
		setButton( big, 'replay', __( 'Play again', 'blubiq' ), draw );
		emit( 'ended' );
	};

	 
	const paintVolume = () => {
		const level = video.muted ? 0 : video.volume;
		const percent = Math.round( level * 100 );
		setButton(
			mute,
			// eslint-disable-next-line no-nested-ternary
			level === 0
				? 'volume-off'
				: level < 0.5
					? 'volume-low'
					: 'volume-high',
			video.muted ? __( 'Unmute', 'blubiq' ) : LABEL.mute,
			draw
		);
		volumeFill.style.transform = `scaleX(${ level })`;
		volumeKnob.style.left = `${ percent }%`;
		attr( volume, 'aria-valuenow', String( percent ) );
		attr(
			volume,
			'aria-valuetext',
			video.muted ? LABEL.muted : `${ percent }%`
		);
	};
	const setVolume = ( value: number ) => {
		const level = Math.min(
			1,
			Math.max( 0, Math.round( value * 100 ) / 100 )
		);
		video.volume = level;
		video.muted = level === 0;
		announce(
			setting( LABEL.volume, `${ Math.round( level * 100 ) }%` ),
			400
		);
	};
	const toggleMute = () => {
		video.muted = ! video.muted;
		
		if ( ! video.muted && video.volume === 0 ) {
			video.volume = 0.5;
		}
		announce( video.muted ? LABEL.muted : __( 'Unmuted', 'blubiq' ) );
	};

	const setRate = ( rate: number ) => {
		video.playbackRate = rate;
		
		video.defaultPlaybackRate = rate;
		announce( setting( LABEL.speed, formatRate( rate, locale ) ) );
	};
	const stepRate = ( by: 1 | -1 ) => {
		const index = rates.indexOf( video.playbackRate );
		const from = index < 0 ? rates.indexOf( 1 ) : index;
		setRate(
			rates[ Math.min( rates.length - 1, Math.max( 0, from + by ) ) ]
		);
	};

	const qualityLabels = () => {
		if ( engine ) {
			return engine.labels();
		}
		if ( engineKind() !== 'hls' ) {
			return [];
		}
		
		const cap = override?.maxHeight ?? 0;
		return cap
			? config.qualities.filter(
					( q ) => ( parseInt( q, 10 ) || 0 ) <= cap
				)
			: config.qualities;
	};
	const autoLabel = () => {
		const inUse = ! wanted && engine ? engine.current() : '';
		return inUse
			? sprintf(
					/* translators: %s: e.g. 720p. */
					_x( 'Auto (%s)', 'feminine, player quality', 'blubiq' ),
					inUse
				)
			: LABEL.auto;
	};
	const setQuality = ( label: string ) => {
		wanted = label;
		engine?.pick( label );
		announce( setting( LABEL.quality, label || LABEL.auto ) );
	};

	 
	const renderCues = () => {
		captions.textContent = '';
		const track = subtitle >= 0 ? tracks[ subtitle ].track : null;
		const cues = track?.activeCues;
		if ( ! cues || nativeFullscreen ) {
			return;
		}
		for ( let i = 0; i < cues.length; i++ ) {
			const cue = cues[ i ];
			if ( 'getCueAsHTML' in cue ) {
				
				el( 'span', 'cue', captions ).append(
					( cue as VTTCue ).getCueAsHTML()
				);
			}
		}
	};
	 
	const applySubtitle = () => {
		tracks.forEach( ( t, i ) => {
			if ( i !== subtitle ) {
				t.track.mode = 'disabled';
			} else {
				t.track.mode = nativeFullscreen ? 'showing' : 'hidden';
			}
		} );
		renderCues();
	};
	const setSubtitle = ( index: number ) => {
		subtitle = index;
		if ( index >= 0 ) {
			lastSubtitle = index;
		}
		applySubtitle();
		cc?.setAttribute( 'aria-pressed', String( index >= 0 ) );
		announce(
			setting(
				LABEL.subtitles,
				index >= 0 ? tracks[ index ].label : LABEL.off
			)
		);
	};
	const toggleCaptions = () => {
		if ( tracks.length ) {
			setSubtitle( subtitle >= 0 ? -1 : lastSubtitle );
		}
	};

	 
	const fullscreenElement = () =>
		doc.fullscreenElement || doc.webkitFullscreenElement || null;
	const orientation = () =>
		typeof screen !== 'undefined'
			? ( screen.orientation as Orientation | undefined )
			: undefined;
	const lockLandscape = () => {
		
		if (
			matchMedia( '(pointer: coarse)' ).matches &&
			config.width > config.height
		) {
			orientation()?.lock?.( 'landscape' ).catch( noop );
		}
	};
	const toggleFullscreen = () => {
		const target = figure as WebkitElement;
		if ( fullscreenElement() === figure ) {
			if ( typeof doc.exitFullscreen === 'function' ) {
				doc.exitFullscreen().catch( noop );
			} else {
				doc.webkitExitFullscreen?.();
			}
			return;
		}
		if (
			doc.fullscreenEnabled &&
			typeof target.requestFullscreen === 'function'
		) {
			target.requestFullscreen().then( lockLandscape, noop );
		} else if (
			doc.webkitFullscreenEnabled &&
			target.webkitRequestFullscreen
		) {
			target.webkitRequestFullscreen();
		} else if ( webkit.webkitEnterFullscreen ) {
			
			try {
				webkit.webkitEnterFullscreen();
			} catch {
				
			}
		}
	};
	const syncFullscreen = () => {
		const active = fullscreenElement() === figure;
		cls.toggle( 'is-fullscreen', active );
		if ( fullscreen ) {
			setButton(
				fullscreen,
				active ? 'minimize' : 'maximize',
				active ? __( 'Exit full screen', 'blubiq' ) : LABEL.fullscreen,
				draw
			);
		}
		if ( ! active ) {
			try {
				orientation()?.unlock?.();
			} catch {
				
			}
		}
	};

	const pipActive = () =>
		document.pictureInPictureElement === video ||
		webkit.webkitPresentationMode === 'picture-in-picture';
	const togglePip = () => {
		if ( document.pictureInPictureElement === video ) {
			document.exitPictureInPicture().catch( noop );
		} else if (
			document.pictureInPictureEnabled &&
			typeof video.requestPictureInPicture === 'function'
		) {
			video.requestPictureInPicture().catch( noop );
		} else {
			webkit.webkitSetPresentationMode?.(
				pipActive() ? 'inline' : 'picture-in-picture'
			);
		}
	};
	const syncPip = () => {
		if ( pip ) {
			setButton(
				pip,
				'pip',
				pipActive()
					? __( 'Exit Picture-in-Picture', 'blubiq' )
					: LABEL.pip,
				draw
			);
		}
	};

	 
	const panels = ( name: string ): MenuPanel => {
		switch ( name ) {
			case 'speed':
				return {
					title: LABEL.speed,
					items: rates.map( ( rate ) => ( {
						label: formatRate( rate, locale ),
						checked: video.playbackRate === rate,
						run: () => setRate( rate ),
					} ) ),
				};
			case 'quality':
				return {
					title: LABEL.quality,
					items: [
						{
							label: autoLabel(),
							checked: ! wanted,
							run: () => setQuality( '' ),
						},
						...qualityLabels().map( ( label ) => ( {
							label,
							checked: wanted === label,
							run: () => setQuality( label ),
						} ) ),
					],
				};
			case 'subtitles':
				return {
					title: LABEL.subtitles,
					items: [
						{
							label: LABEL.off,
							checked: subtitle < 0,
							run: () => setSubtitle( -1 ),
						},
						...tracks.map( ( track, i ) => ( {
							label: track.label,
							checked: subtitle === i,
							run: () => setSubtitle( i ),
						} ) ),
					],
				};
			case 'chapters':
				return {
					title: LABEL.chapters,
					items: segments.map( ( segment, i ) => ( {
						label: segment.title || __( 'Start', 'blubiq' ),
						value: formatTime( segment.start ),
						checked: i === segmentAt( segments, current() ),
						run: () => seek( segment.start ),
					} ) ),
				};
		}
		const items: MenuItem[] = [];
		if ( ui.speed ) {
			items.push( {
				label: LABEL.speed,
				value: formatRate( video.playbackRate, locale ),
				panel: 'speed',
			} );
		}
		if ( ui.quality && engineKind() !== 'none' ) {
			items.push( {
				label: LABEL.quality,
				value: wanted || autoLabel(),
				panel: 'quality',
			} );
		}
		if ( tracks.length ) {
			items.push( {
				label: LABEL.subtitles,
				value: subtitle >= 0 ? tracks[ subtitle ].label : LABEL.off,
				panel: 'subtitles',
			} );
		}
		if ( hasChapters ) {
			items.push( {
				label: LABEL.chapters,
				value:
					segments[ segmentAt( segments, current() ) ]?.title ?? '',
				panel: 'chapters',
			} );
		}
		return { title: LABEL.settings, items };
	};

	const menu = createMenu(
		menuBox,
		settings,
		panels,
		( open ) => {
			cls.toggle( 'is-menu', open );
			attr( settings, 'aria-expanded', String( open ) );
			poke();
		},
		signal,
		draw
	);

	 
	const run = ( action: KeyAction ) => {
		switch ( action.type ) {
			case 'toggle':
				toggle();
				break;
			case 'seekBy':
				seek( current() + action.by );
				break;
			case 'seekTo':
				seek( action.ratio * duration() );
				break;
			case 'volumeBy':
				setVolume( ( video.muted ? 0 : video.volume ) + action.by );
				break;
			case 'mute':
				toggleMute();
				break;
			case 'fullscreen':
				toggleFullscreen();
				break;
			case 'captions':
				toggleCaptions();
				break;
			case 'rate':
				
				if ( ui.speed ) {
					stepRate( action.by );
				}
				break;
		}
	};

	on( figure, 'keydown', ( e ) => {
		const key = e as KeyboardEvent;
		if (
			key.defaultPrevented ||
			isTypingTarget( key.target ) ||
			activatesControl( key.key, key.target )
		) {
			return;
		}
		if ( key.key === 'Escape' && menu.isOpen() ) {
			key.preventDefault();
			menu.close( true );
			return;
		}
		let action = keyAction( key );
		if ( ! action ) {
			return;
		}
		
		if ( key.target === progress && action.type === 'volumeBy' ) {
			action = { type: 'seekBy', by: action.by > 0 ? 5 : -5 };
		}
		key.preventDefault();
		run( action );
		poke();
	} );

	on( volume, 'keydown', ( e ) => {
		const key = ( e as KeyboardEvent ).key;
		const level = video.muted ? 0 : video.volume;
		const steps: Record< string, number > = {
			ArrowRight: level + 0.1,
			ArrowUp: level + 0.1,
			ArrowLeft: level - 0.1,
			ArrowDown: level - 0.1,
			Home: 0,
			End: 1,
		};
		if ( key in steps ) {
			e.preventDefault();
			e.stopPropagation();
			setVolume( steps[ key ] );
			poke();
		}
	} );

	 
	on(
		figure,
		'pointerdown',
		( e ) => {
			pointer = ( e as PointerEvent ).pointerType || 'mouse';
		},
		true
	);
	
	on(
		document,
		'pointerdown',
		( e ) => {
			const target = e.target as Node;
			if (
				! menu.isOpen() ||
				menuBox.contains( target ) ||
				settings.contains( target ) ||
				chapter.contains( target )
			) {
				return;
			}
			menu.close();
			
			swallowClick = target === video;
		},
		true
	);
	on( video, 'click', () => {
		if ( swallowClick ) {
			swallowClick = false;
			return;
		}
		if ( ! figure.contains( figure.ownerDocument.activeElement ) ) {
			figure.focus( { preventScroll: true } );
		}
		if ( failed ) {
			return;
		}
		
		if ( pointer !== 'mouse' && idle && ! fresh() ) {
			poke();
			return;
		}
		toggle();
		poke();
	} );
	on( video, 'dblclick', () => {
		if ( pointer === 'mouse' && ! fresh() ) {
			toggleFullscreen();
		}
	} );
	on( figure, 'pointermove', ( e ) => {
		if ( ( e as PointerEvent ).pointerType === 'mouse' ) {
			poke();
		}
	} );
	on( figure, 'pointerleave', ( e ) => {
		if ( ( e as PointerEvent ).pointerType === 'mouse' && hideable() ) {
			setIdle( true );
		}
	} );
	on( figure, 'focusin', poke );
	on( figure, 'focusout', poke );
	
	on( bar, 'pointerdown', poke );
	on( menuBox, 'pointerdown', poke );

	drag( progress, signal, ( clientX, phase ) => {
		scrubTime = ratioAt( clientX ) * duration();
		scrubbing = phase !== 'end';
		cls.toggle( 'is-scrubbing', scrubbing );
		showPreview( clientX );
		if ( phase === 'end' ) {
			seek( scrubTime );
			if ( pointer !== 'mouse' ) {
				hidePreview();
			}
			poke();
		} else {
			paint();
			paintTime();
		}
	} );
	on( progress, 'pointermove', ( e ) => {
		const move = e as PointerEvent;
		if ( move.pointerType === 'mouse' && ! scrubbing ) {
			showPreview( move.clientX );
		}
	} );
	on( progress, 'pointerleave', () => {
		if ( ! scrubbing ) {
			hidePreview();
		}
	} );
	drag( volume, signal, ( clientX ) => {
		const rect = volume.getBoundingClientRect();
		setVolume( rect.width ? ( clientX - rect.left ) / rect.width : 0 );
	} );

	 
	on( big, 'click', () => play( 'user' ) );
	on( playButton, 'click', toggle );
	if ( rewind ) {
		on( rewind, 'click', () => seek( current() - 10 ) );
	}
	if ( forward ) {
		on( forward, 'click', () => seek( current() + 10 ) );
	}
	on( mute, 'click', toggleMute );
	on( settings, 'click', () =>
		menu.isOpen() ? menu.close( true ) : menu.open( 'root', settings )
	);
	on( chapter, 'click', () =>
		menu.isOpen() ? menu.close( true ) : menu.open( 'chapters', chapter )
	);
	on( retryButton, 'click', retry );
	if ( cc ) {
		on( cc, 'click', toggleCaptions );
	}
	if ( pip ) {
		on( pip, 'click', togglePip );
	}
	if ( fullscreen ) {
		on( fullscreen, 'click', toggleFullscreen );
	}
	
	const downloader = downloadButton
		? createDownloader( {
				figure,
				button: downloadButton,
				url: () => config.download ?? '',
				announce,
			} )
		: null;
	if ( downloadButton && downloader ) {
		on( downloadButton, 'click', downloader.start );
	}

	 
	let io: IntersectionObserver | null = null;
	on( video, 'play', () => {
		io?.disconnect();
		io = null;
		cls.remove( 'is-fresh', 'is-ended' );
		cls.add( 'is-playing' );
		setButton( playButton, 'pause', __( 'Pause', 'blubiq' ), draw );
		setButton( big, 'play', bigLabel, draw );
		if ( intent === 'user' ) {
			mounted.forEach( ( other ) => {
				if ( other !== video && ! other.paused ) {
					other.pause();
				}
			} );
		}
		emit( 'play' );
		poke();
	} );
	on( video, 'pause', () => {
		cls.remove( 'is-playing' );
		setButton( playButton, 'play', LABEL.play, draw );
		setWaiting( false );
		window.clearTimeout( hideTimer );
		setIdle( false );
		paint();
		emit( 'pause' );
	} );
	on( video, 'playing', () => {
		setWaiting( false );
		loop();
	} );
	for ( const type of [ 'waiting', 'seeking' ] ) {
		on( video, type, () => {
			if ( ! fresh() ) {
				setWaiting( true );
			}
		} );
	}
	for ( const type of [ 'canplay', 'seeked' ] ) {
		on( video, type, () => {
			setWaiting( false );
			paintTime( true );
		} );
	}
	on( video, 'timeupdate', () => {
		if (
			config.end > 0 &&
			! video.paused &&
			video.currentTime >= config.end
		) {
			if ( config.loop ) {
				video.currentTime = config.start;
			} else {
				video.pause();
				finish();
			}
		}
		
		if ( video.duration === Infinity ) {
			layout();
		}
		if ( ! raf ) {
			paint();
		}
		paintTime();
		const now = Date.now();
		if ( ! video.paused && now - lastEmit >= EMIT_EVERY ) {
			lastEmit = now;
			emit( 'timeupdate' );
		}
	} );
	on( video, 'ended', () => {
		if ( config.loop ) {
			video.currentTime = config.start;
			startPlayback();
			return;
		}
		finish();
	} );
	on( video, 'progress', () => {
		if ( ! raf ) {
			paint();
		}
	} );
	on( video, 'durationchange', layout );
	on( video, 'loadedmetadata', layout );
	on( video, 'volumechange', paintVolume );
	for ( const type of [
		'enterpictureinpicture',
		'leavepictureinpicture',
		'webkitpresentationmodechanged',
	] ) {
		on( video, type, syncPip );
	}
	on( video, 'webkitbeginfullscreen', () => {
		nativeFullscreen = true;
		applySubtitle();
	} );
	on( video, 'webkitendfullscreen', () => {
		nativeFullscreen = false;
		applySubtitle();
	} );
	for ( const track of tracks ) {
		on( track.track, 'cuechange', renderCues );
	}
	on( document, 'fullscreenchange', syncFullscreen );
	on( document, 'webkitfullscreenchange', syncFullscreen );

	 
	let ro: ResizeObserver | null = null;
	if ( typeof ResizeObserver === 'function' ) {
		ro = new ResizeObserver( () => {
			const width = figure.clientWidth;
			cls.toggle( 'is-small', width < 520 );
			cls.toggle( 'is-tiny', width < 360 );
			figure.style.setProperty(
				'--bqvideo-cue',
				`${ Math.round( Math.min( 34, Math.max( 14, width / 34 ) ) ) }px`
			);
		} );
		ro.observe( figure );
	}

	
	if ( config.autoplay ) {
		if ( typeof IntersectionObserver === 'function' ) {
			io = new IntersectionObserver(
				( entries ) => {
					if ( entries.some( ( entry ) => entry.isIntersecting ) ) {
						io?.disconnect();
						io = null;
						play( 'auto' );
					}
				},
				{ threshold: 0.5 }
			);
			io.observe( figure );
		} else {
			play( 'auto' );
		}
	}

	setButton( big, 'play', bigLabel, draw );
	paintVolume();
	syncFullscreen();
	syncPip();
	layout();
	mounted.add( video );
	
	if ( null !== linked && ! linkShown ) {
		linkShown = true;
		requestAnimationFrame( () =>
			figure.scrollIntoView?.( {
				block: 'center',
				behavior: matchMedia( '(prefers-reduced-motion: reduce)' )
					.matches
					? 'auto'
					: 'smooth',
			} )
		);
	}

	const destroy = () => {
		if ( destroyed ) {
			return;
		}
		destroyed = true;
		
		video.pause();
		if ( fullscreenElement() === figure ) {
			toggleFullscreen();
		}
		controller.abort();
		io?.disconnect();
		ro?.disconnect();
		window.clearTimeout( hideTimer );
		window.clearTimeout( liveTimer );
		cancelAnimationFrame( raf );
		engine?.destroy();
		engine = null;
		downloader?.destroy();
		mounted.delete( video );
		nodes.forEach( ( node ) => node.remove() );
		tracks.forEach( ( track ) => track.remove() );
		cls.remove( ...STATES, ...added );
		figure.removeAttribute( 'data-bqvideo-ready' );
		if ( ! hadTabindex ) {
			figure.removeAttribute( 'tabindex' );
		}
		figure.style.removeProperty( '--bqvideo-cue' );
		if ( ownInk ) {
			figure.style.removeProperty( '--bqvideo-on-accent' );
		}
	};

	
	const context: PlayerContext = {
		figure,
		video,
		config,
		signal,
		layer,
		seek,
		play: () => play( 'user' ),
		announce,
		currentTime: current,
		duration,
		hold,
		setSource,
		block: ( message: string ) => fail( false, message ),
		setEngine,
	};

	return { element: figure, video, destroy, context };
}

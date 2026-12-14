

















import type { IconMap } from './icons';

 
export type PlayerTheme = 'scuro' | 'chiaro' | 'colore';

 
export type TimeDisplay = 'both' | 'elapsed' | 'remaining' | 'none';





export interface PlayerUi {
	 
	volume: boolean;
	time: TimeDisplay;
	 
	chapter: boolean;
	 
	skip: boolean;
	 
	speed: boolean;
	 
	quality: boolean;
	 
	captions: boolean;
	pip: boolean;
	fullscreen: boolean;
	 
	speeds: number[];
	 
	hideAfter: number;
}

 
export interface Chapter {
	 
	start: number;
	title: string;
}

 
export interface Subtitle {
	 
	language: string;
	 
	label: string;
	src: string;
	 
	default?: true;
}

 
export interface PlayerConfig {
	 
	id: number;
	title: string;
	 
	hls: string;
	 
	poster: string;
	 
	thumbnails: string;
	subtitles: Subtitle[];
	 
	qualities: string[];
	 
	width: number;
	height: number;
	 
	duration: number;
	 
	chapters: Chapter[];
	autoplay: boolean;
	muted: boolean;
	loop: boolean;
	 
	start: number;
	end: number;
	theme: PlayerTheme;
	 
	controls: boolean;
	 
	ui?: PlayerUi;
	 
	icons?: IconMap;
	 
	restricted?: boolean;
	 
	course?: boolean;
	



	access?: 'viewer';
	 
	lockedMessage?: string;
	



	download?: string;
	 
	page?: number;
	



	heat?: number[];
	




	drm?: PlayerDrm;
	



	token?: string;
}

 
export interface PlayerDrm {
	 
	robustness: string;
	 
	l3Height: number;
}

 
export interface PlayerSource {
	hls?: string;
	thumbnails?: string;
	 
	subtitles?: string[];
	 
	download?: string;
}





export interface EngineOverride {
	 
	prefer?: 'native';
	 
	hlsBuild?: string;
	 
	hlsConfig?: Record< string, unknown >;
	 
	maxHeight?: number;
	



	explain?: ( details: string ) => string;
}

 
export interface PlayerSettings {
	 
	hlsUrl: string;
}

 
export interface PlayerHandle {
	element: HTMLElement;
	video: HTMLVideoElement;
	destroy: () => void;
}








export interface PlayerContext {
	figure: HTMLElement;
	video: HTMLVideoElement;
	 
	config: PlayerConfig;
	 
	signal: AbortSignal;
	





	layer: HTMLElement;
	 
	seek: ( time: number ) => void;
	 
	play: () => void;
	 
	announce: ( message: string ) => void;
	 
	currentTime: () => number;
	 
	duration: () => number;
	




	hold: ( ready: Promise< unknown > ) => void;
	 
	setSource: ( source: PlayerSource ) => void;
	 
	block: ( message: string ) => void;
	



	setEngine: ( override: EngineOverride ) => void;
}







export type PlayerPlugin = ( context: PlayerContext ) => void | ( () => void );

 
export interface PlayerApi {
	




	mount: ( element: HTMLElement, config?: PlayerConfig ) => PlayerHandle;
	 
	mountAll: ( root?: ParentNode ) => PlayerHandle[];
	




	use: ( plugin: PlayerPlugin ) => void;
}

declare global {
	interface Window {
		bqVideoPlayerSettings?: PlayerSettings;
		bqVideoPlayer?: PlayerApi;
	}
}

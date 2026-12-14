




import type { ComponentType } from 'react';
import type { Chapter } from '../player/types';
import type { AdminKit } from './kit';





export type View = string;

 
export interface PageSectionProps {
	config: VideoAdminConfig;
	 
	ui: AdminKit;
	notify: ( text: string, status?: 'success' | 'error' ) => void;
	 
	go: ( view: View ) => void;
	




	player: Pick< PlayerSectionProps, 'settings' | 'onChange' >;
}






export type PlayerSettings = Record< string, unknown >;

 
export interface PlayerSettingsResponse {
	settings: PlayerSettings;
}

 
export interface PlayerSectionProps {
	 
	settings: PlayerSettings;
	 
	onChange: ( key: string, value: unknown ) => void;
	config: VideoAdminConfig;
	 
	ui: AdminKit;
}





export interface VideoSectionProps {
	 
	video: Video;
	 
	draft: Record< string, unknown >;
	onChange: ( key: string, value: unknown ) => void;
	 
	onVideo: ( video: Video ) => void;
	notify: ( text: string, status?: 'success' | 'error' ) => void;
	 
	ui: AdminKit;
}







export type AdminSection =
	| {
			 
			tab: 'page';
			 
			key: string;
			order?: number;
			label: string;
			 
			icon?: string;
			Component: ComponentType< PageSectionProps >;
	  }
	| {
			 
			tab: 'player';
			 
			key: string;
			 
			order?: number;
			Component: ComponentType< PlayerSectionProps >;
	  }
	| {
			 
			tab: 'video';
			key: string;
			order?: number;
			



			group?: VideoSectionGroup;
			Component: ComponentType< VideoSectionProps >;
	  }
	| {
			 
			tab: 'connection';
			key: string;
			order?: number;
			Component: ComponentType< ConnectionSectionProps >;
	  };

 
export interface ConnectionSectionProps {
	config: VideoAdminConfig;
	 
	ui: AdminKit;
}

 
export type VideoSectionGroup = 'video' | 'subtitles' | 'access' | 'stats';

 
export interface VideoAdminConfig {
	restRoot: string;
	nonce: string;
	 
	withBlubiq: boolean;
	 
	logos: Record< string, string >;
	 
	provider: string;
	 
	pro: boolean;
	 
	proMessage?: string;
	 
	proUrl: string;
	 
	prices?: { servicePlan: number | null; proLicense: number | null };
}

 
export interface Field {
	key: string;
	label: string;
	 
	type: 'text' | 'url' | 'secret' | 'switch';
	required: boolean;
	 
	requiredUnless?: string;
	placeholder?: string;
	help?: string;
	 
	default?: string;
}

 
export interface Provider {
	id: string;
	label: string;
	kind: 'own' | 'service';
	 
	logos: string[];
	fields: Field[];
	 
	upload?: UploadMethod;
	 
	setup?: ProviderSetup;
}

 
export type UploadMethod = 'parts' | 'tus' | '';

 
export interface ProviderSetup {
	title?: string;
	steps?: string[];
	 
	copy?: { label: string; text: string }[];
	 
	notice?: SetupNotice;
}

 
export interface SetupNotice {
	text: string;
	action?: {
		label: string;
		 
		path: string;
		 
		confirm?: string;
	};
}

 
export interface VideoSettings {
	 
	provider: string;
	keepOriginal: boolean;
	 
	values: Record< string, Record< string, string > >;
	 
	saved: Record< string, Record< string, boolean > >;
	 
	retired?: boolean;
}

 
export interface SettingsResponse {
	providers: Provider[];
	settings: VideoSettings;
}

 
export interface SaveRequest {
	provider: string;
	keepOriginal: boolean;
	values: Record< string, Record< string, string > >;
	 
	clear: Record< string, string[] >;
}

 
export interface TestRequest {
	provider: string;
	values: Record< string, string >;
}

 
export interface TestResult {
	ok: boolean;
	message: string;
}

export type VideoStatus =
	'uploading' | 'queued' | 'transcoding' | 'ready' | 'error';

 
export interface Video {
	id: number;
	title: string;
	 
	created: string;
	status: VideoStatus;
	provider: string;
	 
	duration: number;
	qualities: string[];
	 
	poster: string;
	 
	size: number;
	keepOriginal: boolean;
	 
	error: string;
	 
	fileName: string;
	 
	partSize: number;
	 
	progress: number;
	 
	playback: Playback | null;
	 
	chapters: Chapter[];
	 
	chaptersText: string;
	 
	download?: DownloadSummary;
	 
	subtitles?: SubtitleTrack[];
	 
	subtitlesAi?: unknown;
	 
	restricted?: boolean;
	 
	access?: unknown;
	shares?: unknown;
	 
	drm?: unknown;
	 
	previewMissing?: '' | 'files' | 'domain';
	 
	shareDefault?: { date: string; time: string };
	



	badges?: VideoBadge[];
	 
	live?: unknown;
}

 
export interface VideoBadge {
	label: string;
	tone: 'ok' | 'warn' | 'error' | 'off';
	 
	status?: boolean;
}

 
export type SubtitleSource =
	'original' | 'upload' | 'edited' | 'generated' | 'translated' | 'ai';

 
export interface SubtitleTrack {
	 
	id: string;
	language: string;
	 
	label: string;
	source: SubtitleSource;
	sourceLabel: string;
	 
	engine: string;
	 
	default: boolean;
	 
	updated: number;
}

 
export interface SubtitleProblem {
	 
	line: number;
	message: string;
}

 
export interface SubtitleText {
	track: SubtitleTrack;
	 
	text: string;
	cues: { start: number; end: number; text: string }[];
}

 
export interface SubtitleCheck {
	format: '' | 'vtt' | 'srt';
	errors: string[];
	problems: SubtitleProblem[];
	cues: { start: number; end: number; text: string }[];
	text: string;
}

 
export interface SubtitleSave {
	language: string;
	label: string;
	 
	text: string;
	 
	track: string;
	source: 'upload' | 'edited';
	default: boolean;
}

 
export interface DownloadSummary {
	 
	allowed: boolean;
	 
	supported: boolean;
	 
	reason?: string;
	 
	original: boolean;
	 
	file: '' | 'preparing' | 'ready' | 'error';
	progress: number;
	error: string;
}

 
export interface DownloadReply {
	state: 'ready' | 'preparing' | 'unavailable' | 'error';
	 
	url?: string;
	message: string;
	 
	inline?: boolean;
}

 
export interface Playback {
	 
	hls: string;
	 
	key: string;
	poster: string;
	 
	thumbnails: string;
	subtitles: {
		language: string;
		label: string;
		src: string;
		 
		default?: true;
	}[];
	qualities: string[];
	width: number;
	height: number;
	duration: number;
}

 
export interface PurgeState {
	count: number;
	 
	error: string;
}

 
export interface DeleteResult {
	deleted: boolean;
	 
	storage: 'done' | 'pending' | 'error';
	message: string;
	purge: PurgeState;
}

 
export interface VideosResponse {
	items: Video[];
	total: number;
	 
	statuses: Record< string, string >;
	purge: PurgeState;
	 
	counts?: Record< string, number >;
}

 
export interface CorsResult {
	ok: boolean;
	message: string;
	 
	origins: string[];
}

 







export interface TusTicket {
	 
	endpoint: string;
	 
	location?: string;
	 
	headers: Record< string, string >;
	 
	expires: number;
	 
	title: string;
	 
	service?: string;
}

 
export interface UploadCreated {
	video: Video;
	 
	partSize: number;
	partCount: number;
	 
	tus?: TusTicket;
}

 
export interface SignedParts {
	urls: Record< string, string >;
	 
	expires: number;
	 
	tus?: TusTicket;
}

 
export interface StoredPart {
	number: number;
	etag: string;
	size: number;
}

 
export interface UploadParts {
	video: Video;
	parts: StoredPart[];
	 
	tus?: TusTicket;
}

 
export interface CompletedPart {
	number: number;
	etag: string;
}

 
export type UploadStatus =
	| 'preparing'
	| 'uploading'
	| 'paused'
	| 'completing'
	| 'done'
	| 'canceled'
	| 'error';

 
export interface UploadSnapshot {
	name: string;
	 
	size: number;
	status: UploadStatus;
	 
	loaded: number;
	 
	speed: number;
	 
	remaining: number | null;
	error: string;
	 
	cors: boolean;
	 
	videoId: number;
}





export interface UploadTask {
	readonly file: File;
	start: () => void;
	pause: () => void;
	resume: () => void;
	cancel: () => Promise< void >;
	snapshot: () => UploadSnapshot;
}

declare global {
	interface Window {
		bqVideoAdmin?: VideoAdminConfig;
		 
		bqVideoAdminSections?: AdminSection[];
	}
}

 
export interface ServiceUsage {
	storage: { used: number; limit: number; counted: string };
	hours: { month: string; used: number; running: number; limit: number };
	live: { used: number; included: number; extra: number };
	jobs: { queued: number; running: number };
}

 
export interface ServiceState {
	 
	inUse: boolean;
	plan: string;
	 
	state: string;
	until: string;
	live: boolean;
	checked: number;
	 
	moved: string;
	error: string;
	 
	sameHost: boolean;
	 
	canExport: boolean;
	usage: ServiceUsage | null;
	usageError: string;
}

 
export interface AdoptSummary {
	 
	available: boolean;
	 
	videos: number;
	 
	missing: number;
}

 
export interface AdoptPage extends AdoptSummary {
	moved: number;
	 
	left: number;
}

 
export interface ExportPage {
	 
	files: { key: string; size: number; url: string }[];
	 
	cursor: string;
	 
	skipped: number;
}




import type { ProLocks } from '../../config';
import type { ScheduleRule } from '../../ui/schedule';

export type View =
	| 'overview'
	| 'page'
	| 'images'
	| 'files'
	| 'loading'
	| 'database'
	| 'server'
	| 'integrations';

export interface CacheSettings {
	page: {
		enabled: boolean;
		lifespan: number;
		gzip: boolean;
		server: boolean;
		mobile: boolean;
		purgeHome: boolean;
		purgeArchives: boolean;
		purgeComments: boolean;
		purgeBlog: boolean;
		purgeDates: boolean;
		purgeAdjacent: boolean;
		purgeAlways: string[];
		purgeAllOnPublish: boolean;
		purgeOnUpdate: boolean;
		schedule: 'off' | 'daily' | 'weekly';
		scheduleHour: number;
		 
		scheduleMinute: number;
		excludeUrls: string[];
		excludeCookies: string[];
		excludeAgents: string[];
		ignoreParams: string[];
		cacheParams: string[];
	};
	preload: {
		enabled: boolean;
		limit: number;
		batch: number;
		extra: string[];
	};
	files: {
		html: boolean;
		css: boolean;
		cssExclude: string[];
		js: boolean;
		jsExclude: string[];
		defer: boolean;
		deferJquery: boolean;
		deferExclude: string[];
		delay: boolean;
		delayScripts: string[];
		delayOff: string[];
		delayTimeout: number;
	};
	loading: {
		lcp: boolean;
		iframes: boolean;
		fonts: boolean;
		videos: boolean;
		shop: boolean;
		speculation: 'auto' | 'off' | 'prefetch' | 'prerender';
		preconnect: string[];
		dnsPrefetch: string[];
	};
	images: ImageSettings;
	cleanup: {
		emoji: boolean;
		embeds: boolean;
		head: boolean;
		jqueryMigrate: boolean;
		dashicons: boolean;
		 
		blockCss: boolean;
		heartbeatFront: 'default' | 'off';
		heartbeatAdmin: 'default' | 'slow' | 'off';
		revisions: number;
	};
	browser: { enabled: boolean };
	database: {
		schedule: boolean;
		frequency: 'daily' | 'weekly' | 'monthly' | 'custom';
		 
		rule: ScheduleRule;
		scope: 'safe' | 'all' | 'custom';
		scheduleItems: string[];
		scheduleOptimize: boolean;
		scheduleImages: boolean;
		keepRevisions: number;
		backup: boolean;
		keepBackups: number;
	};
	cdn: { enabled: boolean; url: string; exclude: string[] };
	cloudflare: { enabled: boolean; zone: string; hasToken: boolean };
	bunny: { enabled: boolean; zone: string; hasKey: boolean };
	sucuri: { enabled: boolean; hasKey: boolean; hasSecret: boolean };
	 
	fastly: { enabled: boolean; service: string; hasToken: boolean };
	keycdn: { enabled: boolean; zone: string; host: string; hasKey: boolean };
	webhook: { enabled: boolean; url: string };
	varnish: { enabled: boolean; ip: string };
}

export interface ImageSettings {
	enabled: boolean;
	onUpload: boolean;
	format: 'webp' | 'avif' | 'original';
	quality: number;
	strong: boolean;
	compress: boolean;
	backup: boolean;
	exif: boolean;
	maxWidth: number;
	serve: boolean;
	exclude: string[];
	 
	excludeIds: number[];
}

 
export interface ExcludedImage {
	id: number;
	title: string;
	thumb: string;
}

 
export interface ServerCheck {
	state: 'server' | 'php' | 'miss' | 'error' | 'unknown';
	time: number;
}

 
export type CdnIntegration =
	'cloudflare' | 'bunny' | 'sucuri' | 'fastly' | 'keycdn' | 'webhook';

 
export interface CdnEvidence {
	provider: string;
	header: string;
	 
	value: string;
	where: 'request' | 'response';
}

 
export interface CdnAssets {
	external: boolean;
	host: string;
	provider: string;
}

 
export interface CdnDetection {
	found: boolean;
	provider: string;
	label: string;
	source: 'request' | 'response' | 'both' | '';
	evidence: CdnEvidence[];
	others: { provider: string; label: string }[];
	 
	host: string;
	integration: CdnIntegration | '';
	connected: boolean;
	purge: 'api' | 'host' | 'none';
	 
	canPurge: boolean;
	status: 'absent' | 'connected' | 'connect' | 'host' | 'none';
	message: string;
	 
	checked: number;
	error: string;
	assets: CdnAssets;
}

 
export interface CdnPurgeResult {
	ok: boolean;
	message: string;
	results: { name: string; label: string; ok: boolean; message: string }[];
	state: CacheState;
}

export interface DayCount {
	day: string;
	hits: number;
	stored: number;
}

export interface Backup {
	id: string;
	time: number;
	items: Record< string, number >;
	rows: number;
	tables: string[];
	bytes: number;
}

export interface DatabaseItem {
	label: string;
	help: string;
	safe: boolean;
	 
	why: string;
}

export interface MinError {
	type: 'css' | 'js';
	source: string;
	reason: 'minify' | 'write' | 'browser';
	message: string;
	count: number;
	time: number;
}

export interface MinTotals {
	count: number;
	before: number;
	after: number;
}

export interface CacheState {
	settings: CacheSettings;
	page: {
		ready: boolean;
		ours: boolean;
		foreign: boolean;
		conflicts: string[];
		managedHost: string;
		wpConfig: boolean;
		browserActive: boolean;
		apache: boolean;
		htaccessRules: string;
		nginxRules: string;
		server: {
			active: boolean;
			eligible: boolean;
			check: ServerCheck | null;
			nginx: string;
		};
	};
	shop: boolean;
	stats: {
		size: { pages: number; bytes: number };
		days: DayCount[];
		lastPurge: number;
		queue: number;
		preloadTotal: number;
		preloadDone: number;
		preloadErrors: number;
		preloadLast: number;
		databaseLast: number;
		databaseTotal: number;
		cloudflare: { ok: boolean; message: string; time: number } | null;
	};
	environment: {
		server: string;
		apache: boolean;
		cloudflare: boolean;
		host: string;
		notes: string[];
	};
	cdn: CdnDetection;
	objectCache: {
		active: boolean;
		name: string;
		backend: string;
		extensions: string[];
		hits: number;
		misses: number;
	};
	opcache: {
		available: boolean;
		enabled: boolean;
		memoryUsed: number;
		memoryFree: number;
		scripts: number;
		hitRate: number;
	};
	server: {
		php: string;
		memory: string;
		time: number;
		upload: string;
		protocol: string;
		modules: Record< string, boolean | null > | null;
		gzip: boolean;
		brotli: boolean;
		zlibOutput: boolean;
		cron: 'server' | 'wordpress';
	};
	minified: {
		 
		html: MinTotals;
		css: MinTotals;
		js: MinTotals;
		stale: number;
		bytes: number;
		errors: MinError[];
	};
	schedule: { purge: number; database: number };
	database: {
		items: Record< string, DatabaseItem >;
		safe: string[];
		backups: Backup[];
		tableRisk: string;
	};
	links: { status: string; plugins: string; home: string };
}

export interface TableInfo {
	name: string;
	engine: string;
	rows: number;
	bytes: number;
	overhead: number;
	ours: boolean;
}

export interface DatabaseReport {
	counts: Record< string, number >;
	tables: TableInfo[];
	backups: Backup[];
}

 
export type { SitePage } from '../../ui/PagePicker';

 
export interface DayPage {
	key: string;
	url: string;
	title: string;
	count: number;
	ms: number;
	with: number | null;
	without: number | null;
	gain: number | null;
}

export interface DayReport {
	day: string;
	kind: 'hits' | 'stored';
	pages: DayPage[];
	total: number;
}

 
export interface ImageEngine {
	library: string;
	version: string;
	imagick: boolean;
	gd: boolean;
	webp: boolean;
	avif: boolean;
	memory: string;
}

export interface ImageStats {
	total: number;
	optimized: number;
	pending: number;
	outdated: number;
	errors: number;
	before: number;
	after: number;
	saved: number;
	percent: number;
}

export interface BulkLog {
	id: number;
	title: string;
	before: number;
	after: number;
	error: string;
}

export interface BulkStatus {
	running: boolean;
	mode: 'optimize' | 'reoptimize' | 'restore';
	total: number;
	done: number;
	errors: number;
	saved: number;
	started: number;
	last: number;
	finished: number;
	current: string;
	log: BulkLog[];
}

export interface ImagesState {
	engine: ImageEngine;
	stats: ImageStats;
	bulk: BulkStatus;
	signature: string;
	 
	disk: DiskReport | null;
	 
	excluded: ExcludedImage[];
}

 
export interface DiskTotal {
	count: number;
	bytes: number;
}

 
export interface DiskReport {
	time: number;
	format: ImageSettings[ 'format' ];
	webp: DiskTotal;
	avif: DiskTotal;
	backups: DiskTotal;
	 
	unused: DiskTotal;
	 
	orphans: DiskTotal;
	 
	free: DiskTotal;
	total: number;
}

export interface DiskClean {
	removed: number;
	freed: number;
	disk: DiskReport;
}

export interface ImageItem {
	id: number;
	title: string;
	thumb: string;
	url: string;
	edit: string;
	mime: string;
	width: number;
	height: number;
	sizes: number;
	status: 'optimized' | 'pending' | 'outdated' | 'error';
	before: number;
	after: number;
	formats: { webp: number; avif: number };
	notes: string[];
	errors: string[];
	time: number;
}

export interface ImageList {
	items: ImageItem[];
	total: number;
	pages: number;
	page: number;
}

export interface ImagePreview {
	before: {
		src: string;
		size: number;
		format: string;
		width: number;
		height: number;
	};
	after: { src: string; size: number; format: string };
	saved: number;
	title: string;
}

export interface CacheAdminConfig {
	restRoot: string;
	nonce: string;
	state: CacheState;
	 
	locks?: ProLocks;
}

export interface ViewProps {
	state: CacheState;
	onState: ( state: CacheState ) => void;
	onDirty: ( dirty: boolean ) => void;
	 
	locks?: ProLocks;
}

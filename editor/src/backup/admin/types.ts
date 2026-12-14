




import type { LogEvent } from '../../security/admin/types';

import type { AdminUser } from '../../ui/RecipientsField';

 
export type View =
	| 'overview'
	| 'sets'
	| 'restore'
	| 'schedule'
	| 'destinations'
	| 'staging'
	 
	| 'replace'
	| 'settings'
	| 'log'
	 
	| 'activity';

 
export type Part =
	| 'database'
	| 'uploads'
	| 'plugins'
	| 'themes'
	| 'mu-plugins'
	| 'others'
	| 'core';

 
export type SetType =
	| 'manual'
	| 'scheduled'
	| 'update'
	| 'restore-point'
	| 'imported'
	| 'migration'
	 
	| 'ai';

 
export interface SetFile {
	name: string;
	part: Part;
	size: number;
	sha256: string;
	 
	count: number;
}

 
export interface SetRemote {
	archive: string;
	label: string;
	provider: string;
	 
	sent: number;
	 
	until?: number;
	 
	logo?: string;
}

 
export interface BackupSet {
	id: string;
	 
	created: number;
	type: SetType;
	 
	label: string;
	parts: Part[];
	files: SetFile[];
	 
	size: number;
	 
	locked: boolean;
	 
	local: boolean;
	remotes: SetRemote[];
	encrypted: boolean;
	 
	source: 'blubiq' | 'updraftplus' | 'all-in-one' | 'duplicator';
	 
	indexed?: boolean;
	 
	incremental?: {
		 
		base: string;
		 
		previous: string;
		 
		length: number;
		 
		needs: string[];
	} | null;
	 
	verified?: {
		time: number;
		ok: boolean;
		message: string;
	} | null;
	site: {
		home: string;
		siteurl: string;
		prefix: string;
		multisite: boolean;
	};
	versions: {
		wordpress: string;
		php: string;
		mysql: string;
		blubiq: string;
	};
}

 
export type JobStep =
	| 'prepare'
	| 'database'
	| 'files'
	| 'verify'
	| 'send'
	| 'prune'
	| 'download'
	| 'unpack'
	| 'import'
	| 'replace'
	| 'swap'
	| 'finish'
	| 'check'
	| 'zips'
	| 'test'
	| 'pick'
	| 'place'
	| 'tables'
	| 'copy'
	| 'search'
	| 'config';

 
export type JobType =
	| 'backup'
	| 'send'
	| 'fetch'
	| 'restore'
	| 'import'
	| 'push'
	 
	| 'verify'
	 
	| 'pick'
	 
	| 'staging'
	 
	| 'publish'
	 
	| 'replace'
	 
	| 'recover'
	 
	| 'replay';

 
export interface BackupJob {
	id: string;
	type: JobType;
	status: 'running' | 'done' | 'error' | 'stopped';
	step: JobStep;
	 
	stepLabel: string;
	 
	percent: number;
	 
	message: string;
	 
	error: string;
	 
	set: string;
	started: number;
	updated: number;
	finished: number;
	 
	canResume: boolean;
	 
	via: string;
	




	token?: string;
	 
	result: {
		 
		reconnect?: string[];
		 
		replaced?: number;
		 
		loginAgain?: boolean;
		notes?: string[];
		 
		[ key: string ]: unknown;
	};
}

 
export type Frequency =
	'off' | '15m' | '1h' | '4h' | '8h' | '12h' | 'daily' | 'weekly' | 'monthly';

 
export interface Schedule {
	frequency: Frequency;
	 
	time: string;
	 
	weekday: number;
	 
	monthday: number;
	parts: Part[];
	 
	destinations: string[];
	 
	keep: number;
	 
	keepRemote: number;
	 
	onlyRemote: boolean;
	 
	incremental?: boolean;
	 
	fullEvery?: number;
	 
	retention?: Retention;
}

 
export interface Retention {
	mode: 'count' | 'gfs';
	daily: number;
	weekly: number;
	monthly: number;
	yearly: number;
}

 
export type WebhookPlatform =
	| 'slack'
	| 'discord'
	| 'teams'
	| 'googlechat'
	| 'mattermost'
	| 'rocketchat'
	| 'ntfy'
	| 'generic';

 
export interface BackupSettings {
	 
	partMb: number;
	exclude: {
		 
		folders: string[];
		 
		extensions: string[];
		 
		maxFileMb: number;
		 
		tables: string[];
	};
	 
	otherTables: boolean;
	 
	chatFiles?: boolean;
	notify: 'failure' | 'always' | 'never';
	 
	email: string;
	 
	admins?: number[];
	 
	restorePoint: boolean;
	 
	beforeUpdates: boolean;
	 
	checkUpdates?: boolean;
	 
	rollbackUpdates?: boolean;
	 
	shotsUpdates?: boolean;
	 
	beforeAi?: boolean;
	 
	telegram?: boolean;
	



	webhook?: {
		enabled: boolean;
		 
		platform: WebhookPlatform | '';
		hasUrl: boolean;
		 
		hint: string;
	};
	 
	verify?: { frequency: 'off' | 'weekly' | 'monthly' };
	encryption: {
		 
		enabled: boolean;
		 
		hasPhrase: boolean;
	};
	schedules: {
		files: Schedule;
		database: Schedule;
	};
}

 
export interface ArchiveChoice {
	id: string;
	label: string;
	provider: string;
	where: string;
	 
	logo?: string;
}

 
export interface BackupStatus {
	 
	dir: string;
	 
	importDir: string;
	 
	used: number;
	 
	free: number | null;
	 
	last: BackupSet | null;
	sets: number;
	 
	next: { files: number; database: number };
	 
	job: BackupJob | null;
	archives: ArchiveChoice[];
	cron: {
		 
		disabled: boolean;
		 
		late: boolean;
	};
	 
	zip: boolean;
	multisite: boolean;
	 
	undo: { until: number } | null;
	 
	warnings: string[];
	 
	cli: string;
	 
	verified?: {
		set: string;
		time: number;
		ok: boolean;
		message: string;
	} | null;
	 
	telegram?: boolean;
	site: { name: string; home: string };
}

 
export interface Estimate {
	bytes: number;
	files: number;
	tables: number;
	free: number | null;
	 
	enough: boolean;
}

 
export interface RestoreProblem {
	level: 'error' | 'warning';
	message: string;
}

 
export interface RestoreChange {
	from: string;
	to: string;
	changes: boolean;
}

 
export interface RestoreCheck {
	 
	ok: boolean;
	set: BackupSet;
	parts: { part: Part; available: boolean; size: number }[];
	problems: RestoreProblem[];
	url: RestoreChange;
	path: RestoreChange;
	prefix: RestoreChange;
	 
	siteName: string;
	 
	needsDownload: boolean;
	 
	needsPhrase: boolean;
	 
	chain?: {
		id: string;
		created: number;
		present: boolean;
		local: boolean;
		remotes: string[];
	}[];
	 
	tables?: string[];
	 
	sites?: NetworkSite[];
	 
	site?: number;
}

 
export interface NetworkSite {
	id: number;
	domain: string;
	path: string;
	 
	url: string;
	 
	exists: boolean;
	 
	name: string;
	 
	currentUrl: string;
	 
	main: boolean;
}

 
export interface TableInfo {
	name: string;
	rows: number | null;
	bytes?: number;
}

 
export interface SetTables {
	tables: TableInfo[];
	 
	complete: boolean;
	 
	prefix: string;
}

 
export interface ReplaceInfo {
	tables: TableInfo[];
	siteName: string;
	min: number;
	max: number;
}

 
export interface ReplaceSample {
	table: string;
	column: string;
	 
	key: string;
	before: string;
	after: string;
}

 
export interface ReplaceCursor {
	table: number;
	last: string | null;
}

 
export interface ReplacePreview {
	counts: { name: string; rows: number; fields: number }[];
	rows: number;
	fields: number;
	 
	bad: number;
	 
	skipped: string[];
	samples: ReplaceSample[];
	 
	scanned: number;
	total: number;
	 
	next: ReplaceCursor | null;
}

 
export interface ReplaceRequest {
	search: string;
	replace: string;
	 
	tables: string[];
	caseSensitive: boolean;
}

 
export interface BrowseListing {
	set: string;
	 
	parts: Part[];
	part: Part;
	 
	dir: string;
	 
	folders: string[];
	files: {
		name: string;
		 
		path: string;
		size: number;
		mtime: number;
		 
		local: boolean;
	}[];
	 
	encrypted?: boolean;
	 
	phraseKnown?: boolean | null;
}

 
export interface RemoteSet {
	id: string;
	created: number;
	size: number;
	files: number;
	 
	local: boolean;
}

 
export interface ImportFile {
	name: string;
	size: number;
	modified: number;
	 
	kind: 'bqbackup' | 'updraftplus' | 'all-in-one' | 'duplicator' | 'unknown';
}

 
export interface MigrationKey {
	key: string;
	 
	expires: number;
}

 
 
export type TierFeature =
	| 'incremental'
	| 'frequent'
	| 'retention'
	| 'staging_publish'
	| 'anonymize'
	| 'restore_parts'
	| 'diff'
	| 'verify'
	| 'encryption'
	| 'object_lock'
	| 'network'
	| 'installer'
	| 'replace'
	| 'alerts'
	| 'mcp'
	| 'before_ai'
	| 'remote_restore'
	| 'keep_year'
	| 'dashboard'
	| 'report'
	| 'safe_updates'
	| 'safe_rollback'
	| 'safe_shots'
	| 'realtime'
	| 'activity';

 
export interface TierInfo {
	tier: 'free' | 'pro' | 'ultra';
	 
	needed: string;
	 
	open: boolean;
	 
	owned: boolean;
	 
	message?: string;
}

export interface BackupTiers {
	 
	tier: 'free' | 'pro' | 'ultra';
	features: Partial< Record< TierFeature, TierInfo > >;
}

 
export interface CloudKeyRequest {
	request: string;
	 
	site: string;
	 
	asked: string;
	ready: string;
}

 
export interface CloudState {
	 
	connected: boolean;
	 
	on: boolean;
	 
	available: boolean;
	 
	error: string;
	plan: string;
	planId: string;
	 
	reserve: string;
	 
	state: string;
	until: string;
	usedBytes: number;
	limitBytes: number;
	siteBytes: number;
	countedAt: string;
	lockDays: number;
	 
	addonsGb: number;
	 
	sites: number;
	upgradeUrl: string;
	 
	copy: boolean;
	 
	copyStored: boolean;
	 
	hasPhrase: boolean;
	requests: CloudKeyRequest[];
	 
	licenseUrl: string;
	 
	phrase?: string;
	 
	notice?: string;
}

 
export interface CloudSite {
	install: string;
	site: string;
	 
	last: string;
	bytes: number;
	backups: number;
	 
	keyIds: string[];
	 
	copy: boolean;
	 
	known: string[];
}

 
export interface CloudKeyAsk {
	request: string;
	 
	other: string;
	site: string;
	keyId: string;
	state:
		| 'codice'
		| 'attesa'
		| 'pronta'
		| 'ritirata'
		| 'annullata'
		| 'rifiutata'
		| 'scaduta';
	 
	expires: string;
	 
	ready: string;
}

 
export interface CloudKeys {
	requests: CloudKeyAsk[];
	recovered: string[];
}

export interface BackupAdminConfig {
	restRoot: string;
	nonce: string;
	status: BackupStatus;
	settings: BackupSettings;
	 
	downloadUrl: string;
	 
	archivesUrl: string;
	 
	emailUrl: string;
	 
	bqsendUrl: string;
	 
	 
	upgradeUrl: string;
	statusUrl: string;
	 
	cloudLogo?: string;
	 
	tiers?: BackupTiers;
	 
	shotsReady?: boolean;
	 
	chunkBytes: number;
	timezone: string;
	dateFormat: string;
	timeFormat: string;
	 
	loginUrl: string;
	



	guideUrl?: string;
	 
	adminEmail?: string;
	 
	admins?: AdminUser[];
}

declare global {
	interface Window {
		 
		blubiqBackupAdmin?: BackupAdminConfig;
	}
}

 

 
export interface BackupPage {
	 
	id: number;
	title: string;
	type: string;
	 
	typeLabel: string;
	 
	status: string;
	slug: string;
	 
	modified: number;
	hasPublished: boolean;
	 
	hasDraft: boolean;
	 
	exists: boolean;
	 
	currentStatus: string;
	 
	changed: boolean | null;
	 
	editUrl: string;
}

 
export interface BackupPages {
	 
	ready: boolean;
	 
	job?: BackupJob | null;
	pages: BackupPage[];
	total: number;
	 
	truncated: boolean;
	 
	importedAt: number;
}

 
export type RecoverMode = 'revision' | 'draft' | 'restore';

 
export interface PageSection {
	id: string;
	type: string;
	label: string;
	 
	text: string;
}

 
export interface PageDiffItem {
	id: string;
	label: string;
	text: string;
	 
	change: 'back' | 'gone' | 'changed' | 'same';
}

 
export interface BackupPagePreview {
	page: BackupPage;
	 
	which: 'published' | 'draft';
	sections: PageSection[];
	 
	diff: {
		counts: Record< PageDiffItem[ 'change' ], number >;
		 
		nodesChanged: number;
		same: boolean;
		items: PageDiffItem[];
	} | null;
	 
	valid: boolean;
	 
	options: RecoverMode[];
	 
	slugFree: boolean;
	 
	terms?: BackupPageTerms;
}

 
export interface BackupPageTerms {
	 
	available: boolean;
	terms: {
		taxonomy: string;
		 
		taxonomyLabel: string;
		name: string;
		slug: string;
		 
		exists: boolean;
	}[];
	 
	language: string | null;
	 
	translations: Record< string, number >;
}

 
export interface RecoverResult {
	postId: number;
	as: RecoverMode;
	documentVersion: number;
	editUrl: string;
	message: string;
	sameId?: boolean;
	slugKept?: boolean;
	 
	terms?: { attached: string[]; created: string[]; skipped: string[] };
	 
	termsLines?: string[];
}

 

 
export interface DiffFileItem {
	 
	path: string;
	size: number;
	 
	from?: number;
}

 
export interface DiffPart {
	part: Part;
	added: DiffFileItem[];
	removed: DiffFileItem[];
	changed: DiffFileItem[];
	counts: { added: number; removed: number; changed: number; same: number };
	 
	partial: boolean;
}

 
export interface DiffNames {
	added: string[];
	removed: string[];
	same: number;
}

 
export interface BackupDiff {
	from: { id: string; created: number; label: string };
	 
	to: { id: string; created: number; label: string };
	 
	swapped: boolean;
	versions: Record<
		'wordpress' | 'php' | 'mysql' | 'blubiq',
		{ from: string; to: string; changed: boolean }
	>;
	theme: { from: string; to: string };
	 
	active: DiffNames;
	tables: {
		available: boolean;
		reason: string;
		added?: { name: string; rows: number }[];
		removed?: { name: string; rows: number }[];
		changed?: { name: string; from: number; to: number; delta: number }[];
		counts?: {
			added: number;
			removed: number;
			changed: number;
			same: number;
		};
		rows?: { from: number; to: number };
		 
		approximate?: boolean;
	};
	files: {
		available: boolean;
		reason: string;
		parts?: DiffPart[];
		 
		onlyFrom?: Part[];
		onlyTo?: Part[];
		 
		installed?: { plugins?: DiffNames; themes?: DiffNames };
	};
	 
	partial: boolean;
	limit: number;
}

 
export type ReportPart = 'security' | 'backup';

 
export interface SiteReportState {
	 
	enabled: boolean;
	 
	on: boolean;
	 
	parts: ReportPart[];
	 
	to: string[];
	 
	chosen: string[];
	last: {
		month: string;
		sent: number;
		to: number;
		parts: ReportPart[];
	} | null;
}

 
export interface UpdateCheck {
	time: number;
	 
	items: string[];
	ok: boolean;
	problems: { code: string; url: string; text: string }[];
	 
	rolledBack: string[];
	notes: string[];
	 
	control?: string;
	 
	shots?: UpdateShot[];
}

 
export interface UpdateShot {
	url: string;
	width: number;
	 
	before: string;
	after: string;
	 
	changed: number;
	 
	height: number;
	moving: number;
	ok: boolean;
}

 
export type ActivityItem =
	| {
			kind: 'event';
			time: number;
			id: number;
			event: LogEvent;
			username: string;
			via: string;
			detail: string;
			 
			before: {
				set: string;
				time: number;
				label: string;
				type: string;
			} | null;
	  }
	| {
			kind: 'backup';
			time: number;
			set: string;
			label: string;
			type: string;
			parts: Part[];
			encrypted: boolean;
			local: boolean;
	  };

 
export interface ActivityTimeline {
	 
	available: boolean;
	 
	on: boolean;
	days: number;
	items: ActivityItem[];
}

 
export interface RemoteAccessInput {
	protocol: 'sftp' | 'ftps' | 'ftp';
	host: string;
	port: number;
	user: string;
	password: string;
	 
	key: string;
	passphrase: string;
	 
	folder: string;
	 
	fingerprint: string;
}

 
export interface RemoteRestoreState {
	 
	access: {
		protocol: 'sftp' | 'ftps' | 'ftp';
		host: string;
		port: number;
		user: string;
		auth: 'password' | 'key';
		folder: string;
		fingerprint: string;
		saved: number;
	} | null;
	 
	cloud: boolean;
	 
	ready: boolean;
	 
	abspath: string;
	sftp: boolean;
	ftp: boolean;
	ftps: boolean;
	 
	wpConfig?: { ok: boolean; problem: '' | 'outside' | 'values' };
}

 
export interface RemoteAccessResult {
	ok: boolean;
	message?: string;
	 
	confirm?: boolean;
	changed?: boolean;
	fingerprint?: string;
}

 
export interface RealtimeState {
	settings: {
		on: boolean;
		 
		archive: string;
		 
		tables: Record< string, string >;
		 
		ignored: string[];
	};
	 
	unavailable: string;
	archives: { id: string; label: string }[];
	 
	found: { table: string; column: string }[];
	 
	missing: string[];
	 
	pending: number;
	 
	oldest: number;
	last: number;
	files: number;
	objects: number;
	error: string;
	errorAt: number;
	keepDays: number;
}

 
export interface ReportDraft {
	enabled: boolean;
	to: string[];
}

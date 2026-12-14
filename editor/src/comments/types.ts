



import type { ScheduleRule } from '../ui/schedule';

export type Level = 'relaxed' | 'balanced' | 'strict';

 
export type DeleteReason =
	| 'honeypot'
	| 'bbcode'
	| 'known_email'
	| 'pattern'
	| 'custom_rule'
	| 'country'
	| 'language'
	| 'script'
	| 'disposable'
	| 'email_domain';

export interface AntispamSettings {
	enabled: boolean;
	level: Level;
	obvious: 'discard' | 'spam';
	minSeconds: number;
	maxLinks: number;
	rateLimit: number;
	scripts: string[];
	 
	languages: string[];
	countryMode: 'off' | 'allow' | 'block';
	 
	countries: string[];
	emailDomain: boolean;
	disposable: boolean;
	patterns: boolean;
	 
	rules: string;
	gravatar: boolean;
	deleteReasons: DeleteReason[];
	digest: 'off' | 'daily' | 'weekly' | 'custom';
	 
	digestRule: ScheduleRule;
	 
	digestTo: 'admin' | 'custom';
	digestEmails: string[];
	learning: boolean;
	 
	shared: boolean;
	trustApproved: boolean;
	captcha: boolean;
	pings: boolean;
	spamDays: number;
	ip: 'anonymized' | 'full';
}

 
export type AttachmentType = 'jpg' | 'png' | 'gif' | 'webp' | 'pdf';

 
export interface AttachmentSettings {
	enabled: boolean;
	who: 'all' | 'users';
	maxFiles: number;
	maxSizeMb: number;
	types: AttachmentType[];
}

 
export interface InlineSettings {
	enabled: boolean;
	postTypes: string[];
	who: 'all' | 'users';
}

 
export interface SocialProviderSettings {
	enabled: boolean;
	clientId: string;
	 
	secret: boolean | string;
	 
	removeSecret?: boolean;
	 
	teamId?: string;
	 
	keyId?: string;
	 
	via?: 'site' | 'zenzero';
}

export interface SocialSettings {
	providers: Record< string, SocialProviderSettings >;
	 
	sessionDays: number;
	 
	createUsers: 'off' | 'registration' | 'always';
	 
	avatars: boolean;
}

 
export interface SocialInfo {
	providers: {
		id: string;
		label: string;
		 
		redirectUri: string;
		docsUrl: string;
		scope: string;
		pkce: boolean;
		 
		icon?: string;
		color?: string;
		 
		fields?: ( 'teamId' | 'keyId' )[];
		 
		zenzero?: boolean;
	}[];
	 
	registrationOpen: boolean;
	https: boolean;
}

export interface CommentSettings {
	enabled: boolean;
	order: 'newest' | 'oldest' | 'popular' | 'discussed';
	perPage: number;
	loadMode: 'button' | 'scroll';
	voting: 'both' | 'up' | 'off';
	guestVotes: boolean;
	editMinutes: number;
	subscriptions: boolean;
	toolbar: boolean;
	website: boolean;
	reports: boolean;
	reportThreshold: number;
	liveUpdates: boolean;
	avatars: 'initials' | 'gravatar' | 'none';
	minLength: number;
	maxLength: number;
	consent: boolean;
	consentText: string;
	
	rating: boolean;
	share: boolean;
	search: boolean;
	bubble: boolean;
	highlightNew: boolean;
	collapseLong: boolean;
	repliesCollapsed: boolean;
	attachments: AttachmentSettings;
	inline: InlineSettings;
	social: SocialSettings;
	antispam: AntispamSettings;
}

 
export interface WordPressRules {
	moderation: boolean;
	previouslyApproved: boolean;
	requireNameEmail: boolean;
	registration: boolean;
	threadDepth: number;
	defaultOpen: boolean;
	 
	moderationKeys: string;
	 
	disallowedKeys: string;
	 
	maxLinks: number;
}

export interface Day {
	date: string;
	ham: number;
	hold: number;
	spam: number;
	discard: number;
	 
	approved: number;
	 
	rejected: number;
	 
	deleted: number;
}

export interface Report {
	enabled: boolean;
	days: Day[];
	totals: Omit< Day, 'date' >;
	reasons: { code: string; label: string; count: number }[];
	learning: {
		ready: boolean;
		totals: { spam: number; ham: number };
		min: number;
	};
	sources: Record< string, number >;
	queue: { pending: number; spam: number };
	subscriptions: { confirmed: number; pending: number };
}

 
export interface AgreementStatus {
	version: string;
	title: string;
	processor: string;
	 
	url: string;
	 
	essentials: string[];
	 
	current: boolean;
	 
	inForce: boolean;
	accepted: {
		version: string;
		userId: number;
		userName: string;
		date: string;
		dateLabel: string;
		siteUrl: string;
	} | null;
}

export interface SettingsResponse {
	settings: CommentSettings;
	wordpress: WordPressRules;
	 
	conflict: string;
	 
	social: SocialInfo;
	agreement: AgreementStatus;
}

export interface AdminState extends SettingsResponse {
	report: Report;
	 
	others: string[];
	 
	captcha:
		| ''
		| 'turnstile'
		| 'recaptcha2'
		| 'recaptcha'
		| 'hcaptcha'
		| 'friendly'
		| 'altcha';
	defaults: CommentSettings;
	 
	language: string;
	 
	country: string;
	 
	adminEmail: string;
	 
	shared: { linked: boolean; accountUrl: string };
	 
	server: {
		maxUploadMb: number;
		postTypes: { name: string; label: string }[];
	};
}

export interface CommentsAdminConfig {
	restRoot: string;
	nonce: string;
	state: AdminState;
	locale: string;
	urls: {
		moderate: string;
		spam: string;
		discussion: string;
		privacy: string;
		forms: string;
		email: string;
		plugins: string;
	};
}

export interface TrainResult {
	ham: number;
	spam: number;
	remaining: number;
	totals: { spam: number; ham: number };
	report: Report;
}

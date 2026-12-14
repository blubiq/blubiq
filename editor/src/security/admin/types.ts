




 
export type View =
	| 'overview'
	| 'access'
	| 'twofactor'
	| 'hardening'
	| 'scan'
	| 'advisories'
	| 'quarantine'
	| 'reports'
	| 'settings';

 
export type Period = 'day' | 'week' | 'month';

 
export type LogEvent =
	| 'login_ok'
	| 'login_failed'
	| 'lockout'
	| 'unlock'
	| 'blocked_request'
	| 'suspicious_login'
	| 'settings_changed'
	| 'list_changed'
	| 'alert_sent'
	| 'twofactor_on'
	| 'twofactor_off'
	| 'twofactor_failed'
	| 'twofactor_recovery'
	| 'firewall_blocked'
	| 'password_breached'
	| 'plugin_installed'
	| 'plugin_activated'
	| 'plugin_deactivated'
	| 'plugin_deleted'
	| 'plugin_updated'
	| 'theme_switched'
	| 'core_updated'
	| 'user_created'
	| 'user_deleted'
	| 'user_role_changed'
	| 'option_changed'
	| 'quarantine_added'
	| 'quarantine_restored'
	| 'quarantine_deleted'
	| 'session_ended'
	| 'recovery_code'
	| 'recovery_set'
	| 'recovery_changed'
	| 'recovery_removed'
	| 'recovery_failed'
	| 'recovery_sent'
	| 'cleanup_started'
	| 'cleanup_action'
	| 'cleanup_update'
	| 'cleanup_salts'
	| 'cleanup_passwords'
	| 'cleanup_finished'
	| 'cleanup_failed';

 
export interface LogRow {
	id: number;
	 
	time: number;
	event: LogEvent;
	ip: string;
	username: string;
	userId: number;
	agent: string;
	country: string;
	via: string;
	 
	detail: string;
}

 
export type Counts = Record< Period, number >;

 
export interface ScanSummary {
	score: number | null;
	critical: number;
	warnings: number;
	last: number;
}

 
export interface HardeningSummary {
	active: number;
	available: number;
	server: string;
}

 
export interface SecurityState {
	protection: {
		enabled: boolean;
		emergency: boolean;
		ip: string;
		allowlisted: boolean;
		source: IpSource;
		alerts: boolean;
		recipients: string[];
	};
	counts: Record<
		| 'failed'
		| 'lockouts'
		| 'blocked'
		| 'suspicious'
		| 'alerts'
		| 'logins'
		| 'firewall'
		| 'twofactor',
		Counts
	>;
	days: { day: string; login_failed: number; lockout: number }[];
	active: number;
	allowed: number;
	blocklist: number;
	recent: LogRow[];
	scan: ScanSummary | null;
	hardening: HardeningSummary | null;
	 
	twoFactor: {
		admins: number;
		protected: number;
		enabled: boolean;
		required: string[];
		mine: boolean;
	};
	 
	firewall: {
		mode: FirewallMode;
		scanners: boolean;
		 
		active: number;
	};
	 
	tier: SecurityTier;
	 
	monitor: MonitorSummary;
	 
	report: {
		enabled: boolean;
		last: {
			month: string;
			sent: number;
			to: number;
			parts?: ReportPart[];
		} | null;
		to: string[];
		 
		parts?: ReportPart[];
	};
}

 
export type ReportPart = 'security' | 'backup';

 
export type SecurityTier = 'free' | 'pro' | 'ultra';

 
export interface MonitorSummary {
	available: boolean;
	enabled: boolean;
	 
	fetched: number;
	error: string;
	active: boolean;
	online: boolean | null;
	 
	checked: string;
	ms: number;
	uptime7: number | null;
	uptime30: number | null;
	incidents: {
		start: string;
		end: string;
		seconds: number;
		error: string;
	}[];
	certificate: {
		valid: boolean;
		issuer: string;
		expires: string;
		days: number;
		error: string;
	} | null;
	



	maintenance: {
		since: string;
		source: string;
	} | null;
}

 
export type FirewallMode = 'block' | 'log' | 'off';

 
export type IpSource = 'remote' | 'cf' | 'xff' | 'xreal' | 'true-client';

 
export interface SecuritySettings {
	login: {
		enabled: boolean;
		maxFailures: number;
		window: number;
		lockout: number;
		progressive: boolean;
		maxLockout: number;
		userFailures: number;
		genericErrors: boolean;
		unknownUsers: boolean;
		 
		unlockEmail: boolean;
		 
		captcha: boolean;
	};
	ip: {
		source: IpSource;
		proxies: string[];
	};
	log: {
		ip: 'truncated' | 'full' | 'none';
		days: number;
		success: boolean;
		 
		activity: boolean;
	};
	alerts: {
		enabled: boolean;
		to: string[];
		newDevice: boolean;
		newDeviceWho: 'admins' | 'editors';
		newDeviceDays: number;
		notifyUser: boolean;
		lockout: boolean;
		bruteForce: boolean;
		bruteThreshold: number;
		bruteMinutes: number;
		maxPerDay: number;
		 
		advisories: boolean;
	};
	 
	twoFactor: {
		enabled: boolean;
		requiredRoles: string[];
		graceDays: number;
	};
	 
	firewall: {
		mode: FirewallMode;
		maxBlocked: number;
		window: number;
		blockMinutes: number;
		scanners: boolean;
		max404: number;
		window404: number;
		block404: number;
		 
		shared: boolean;
		 
		tor: boolean;
	};
	 
	vulnerabilities: {
		enabled: boolean;
	};
	 
	passwords: {
		breached: boolean;
		strong: boolean;
	};
	 
	countries: {
		mode: 'off' | 'block' | 'allow';
		list: string[];
		scope: 'site' | 'login';
	};
	 
	cleanup: {
		auto: boolean;
		updatePlugins: boolean;
		updateCore: boolean;
		rotateSalts: boolean;
		resetPasswords: boolean;
	};
	 
	monitor: { enabled: boolean; to: string[] };
	 
	report: { enabled: boolean; to: string[] };
}

 
export interface IpPreview {
	source: IpSource;
	header: string;
	present: boolean;
	ip: string;
	trusted: boolean;
}

 
export interface SettingsState {
	settings: SecuritySettings;
	defaults: SecuritySettings;
	ip: {
		current: string;
		suggest: { source: IpSource; provider: string };
		preview: IpPreview[];
		constant: string;
	};
	emergency: boolean;
	adminTo: string[];
	siteEmail: string;
	 
	roles: { value: string; label: string }[];
	 
	shared?: SharedListsInfo;
	 
	captcha?: { provider: string; url: string };
	 
	geo?: {
		source: 'cdn' | 'city' | 'country' | 'none';
		updated: number;
		error: string;
		country: string;
	};
	 
	tier?: SecurityTier;
	 
	reportParts?: ReportPart[];
}

 
export interface SharedListsInfo {
	linked: boolean;
	downloaded: number;
	version: string;
	rules: number;
	signatures: number;
	ips: number;
	tor: number;
	 
	delay?: number;
	error: string;
	accountUrl: string;
}

 
export interface Lockout {
	id: number;
	kind: 'ip' | 'user' | 'site';
	label: string;
	until: number;
	since: number;
	strikes: number;
	hits: number;
	reason: string;
}

 
export interface ListItem {
	value: string;
	note: string;
	added: number;
	by: number;
	 
	until?: number;
	 
	scope?: 'site' | 'login';
}

 
export interface ListsState {
	lockouts: Lockout[];
	allow: ListItem[];
	block: ListItem[];
	ip: string;
}

 
export interface LogFilters {
	event: string;
	q: string;
	from: string;
	to: string;
}

import type { ProfileConfig } from '../profile/api';

 
export interface SecurityAdminConfig {
	restRoot: string;
	nonce: string;
	state: SecurityState;
	settings: SettingsState;
	lists: ListsState;
	user: { id: number; login: string; email: string };
	timezone: string;
	 
	locale?: string;
	statusUrl: string;
	emailUrl: string;
	 
	advisories: number;
	 
	updatesUrl: string;
	




	needs?: { pro: string; ultra: string };
	 
	open?: { pro: boolean; ultra: boolean };
	 
	extension?: { name: string; has: boolean; url: string };
	 
	twoFactor?: ProfileConfig;
}

 
export type Notify = ( text: string, status?: 'success' | 'error' ) => void;

 
export interface SessionRow {
	 
	id: string;
	user: number;
	login: string;
	name: string;
	admin: boolean;
	device: string;
	ip: string;
	started: number;
	expires: number;
	 
	current: boolean;
}

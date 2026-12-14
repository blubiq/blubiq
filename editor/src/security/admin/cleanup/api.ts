



import { request } from '../../../api/client';
import type { Severity } from '../scan/api';

 
export type ActionType = 'replace' | 'restore' | 'quarantine';

 
export interface CleanupAction {
	id: string;
	type: ActionType;
	 
	path: string;
	 
	finding: string;
	title: string;
	severity: Severity;
	 
	why: string;
	source: { kind: string; slug: string; version: string } | null;
}

 
export interface ReviewItem {
	id: string;
	finding: string;
	title: string;
	severity: Severity;
	label: string;
	detail: string;
	url: string;
	 
	path: string;
	why: string;
	canQuarantine: boolean;
	canOpen: boolean;
}

 
export interface CleanupPlan {
	 
	scanned: number;
	critical: number;
	infected: boolean;
	automatic: CleanupAction[];
	review: ReviewItem[];
	 
	more: number;
	 
	candidates: { type: 'plugin' | 'theme' | 'core'; name: string }[];
}

export type Phase = 'backup' | 'actions' | 'updates' | 'rescan' | 'finish';

 
export interface CleanupProgress {
	running: boolean;
	trigger?: 'manual' | 'auto';
	started?: number;
	phase?: Phase;
	phases?: Phase[];
	label?: string;
	percent?: number;
	done?: number;
	total?: number;
	backup?: { status: string; percent: number; step: string } | null;
	 
	current?: string;
	 
	busy?: boolean;
	 
	report?: CleanupReport | null;
}

export type ActionStatus = 'done' | 'skipped' | 'review' | 'failed';

 
export interface ActionResult {
	id: string;
	type: ActionType;
	path: string;
	status: ActionStatus;
	ok: boolean;
	message: string;
	 
	quarantine: string;
}

export interface UpdateResult {
	type: 'plugin' | 'theme' | 'core';
	name: string;
	from: string;
	to: string;
	ok: boolean;
	message: string;
}

 
export interface CleanupReport {
	id: string;
	trigger: 'manual' | 'auto';
	status: 'done' | 'cancelled' | 'failed';
	 
	error: string;
	started: number;
	finished: number;
	user: string;
	backup: {
		requested: boolean;
		ok: boolean;
		 
		set: string;
		error: string;
	};
	actions: ActionResult[];
	 
	pending?: number;
	updates: UpdateResult[];
	salts: { ok: boolean; message: string; blubiqKey: boolean } | null;
	passwords: {
		users: number;
		failed: number;
		ok: boolean;
		message: string;
		 
		mailed: boolean;
	} | null;
	before: { score: number; critical: number; warning: number };
	after: { score: number; critical: number; warning: number } | null;
	review?: number;
	mail: { recovery: boolean; alerts: boolean };
}

 
export interface CleanupHistoryItem {
	id: string;
	trigger: 'manual' | 'auto';
	status: 'done' | 'cancelled' | 'failed';
	finished: number;
	done: number;
	failed: number;
	backup: string;
}

export interface CleanupPermissions {
	auto: boolean;
	updatePlugins: boolean;
	updateCore: boolean;
	rotateSalts: boolean;
	resetPasswords: boolean;
}

 
export interface CleanupState {
	plan: CleanupPlan | null;
	progress: CleanupProgress;
	last: CleanupReport | null;
	history: CleanupHistoryItem[];
	permissions: {
		settings: CleanupPermissions;
		effective: CleanupPermissions;
	};
	recovery: { set: boolean; broken: boolean };
	backup: { available: boolean; reason: string; url: string };
	urls: { quarantine: string; settings: string };
}

 
export interface FilePreview {
	path: string;
	size: number;
	truncated: boolean;
	binary: boolean;
	content: string;
}

export const cleanupApi = {
	get: () => request< CleanupState >( '/security/cleanup' ),
	
};

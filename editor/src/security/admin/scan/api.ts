



import type { ScheduleRule } from '../../../ui/schedule';
import { __, _x } from '../../../i18n';
import { request } from '../../../api/client';
import type { ProtectionId } from '../hardening/api';

export type Severity = 'critical' | 'warning' | 'info' | 'ok';

export type GroupId =
	'config' | 'core' | 'plugins' | 'files' | 'data' | 'vulns';

export interface FindingItem {
	label: string;
	detail?: string;
	 
	url?: string;
	 
	path?: string;
}

export interface Finding {
	id: string;
	group: GroupId;
	severity: Severity;
	title: string;
	 
	text: string;
	 
	fix: string;
	items: FindingItem[];
	 
	more: number;
	 
	action: { type: 'protection'; id: ProtectionId } | null;
}

export interface ScanResult {
	id: string;
	trigger: 'manual' | 'cron';
	started: number;
	finished: number;
	score: number;
	counts: Record< Severity, number >;
	findings: Finding[];
	 
	timing: Partial< Record< GroupId, number > >;
}

export interface ScanProgress {
	running: boolean;
	trigger?: 'manual' | 'cron';
	started?: number;
	group?: GroupId;
	label?: string;
	percent?: number;
	groups?: {
		id: GroupId;
		label: string;
		state: 'done' | 'running' | 'waiting';
	}[];
	critical?: number;
	warnings?: number;
	 
	busy?: boolean;
	 
	result?: ScanResult;
}

export interface ScanSettings {
	 
	weekly: boolean;
	email: boolean;
	 
	frequency: 'daily' | 'weekly' | 'monthly' | 'custom';
	 
	rule: ScheduleRule;
}

export interface ScanState {
	last: ScanResult | null;
	progress: ScanProgress;
	settings: ScanSettings;
	 
	next: number;
	 
	email: string[];
}

export const scanApi = {
	get: () => request< ScanState >( '/security/scan' ),
	 
	start: () =>
		request< ScanProgress >( '/security/scan', { method: 'POST' } ),
	 
	step: () =>
		request< ScanProgress >( '/security/scan/step', { method: 'POST' } ),
	cancel: () =>
		request< ScanState >( '/security/scan', { method: 'DELETE' } ),
	settings: ( changes: Partial< ScanSettings > ) =>
		request< ScanState >( '/security/scan/settings', {
			method: 'POST',
			data: changes,
		} ),
};

 
export const GROUPS = (): Record< GroupId, string > => ( {
	config: __( 'Configuration', 'blubiq' ),
	core: __( 'WordPress files', 'blubiq' ),
	plugins: __( 'Plugin', 'blubiq' ),
	files: __( 'Suspicious files', 'blubiq' ),
	data: __( 'Site data', 'blubiq' ),
	vulns: __( 'Known vulnerabilities', 'blubiq' ),
} );

 
export const SEVERITIES = (): {
	id: Severity;
	label: string;
	plural: string;
	tone: 'ok' | 'warn' | 'error' | 'off';
}[] => [
	{
		id: 'critical',
		label: __( 'Serious', 'blubiq' ),
		plural: _x( 'Serious', 'plural, severity', 'blubiq' ),
		tone: 'error',
	},
	{
		id: 'warning',
		label: __( 'To check', 'blubiq' ),
		plural: __( 'To check', 'blubiq' ),
		tone: 'warn',
	},
	{
		id: 'info',
		label: _x( 'Information', 'singular, API message type', 'blubiq' ),
		plural: __( 'Information', 'blubiq' ),
		tone: 'off',
	},
	{
		id: 'ok',
		label: __( 'All good', 'blubiq' ),
		plural: __( 'All good', 'blubiq' ),
		tone: 'ok',
	},
];






export const scoreTone = ( score: number ): 'ok' | 'warn' | 'error' => {
	if ( score >= 80 ) {
		return 'ok';
	}
	return score >= 50 ? 'warn' : 'error';
};

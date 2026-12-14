


import { request } from '../../../api/client';

 
export type ProtectionId =
	| 'indexes'
	| 'protectFiles'
	| 'uploadsPhp'
	| 'xmlrpcFile'
	| 'headers'
	| 'hsts'
	| 'xmlrpc'
	| 'enumeration'
	| 'version'
	| 'fileEditor'
	| 'registration';






export type Where =
	| 'off'
	| 'php'
	| 'server'
	| 'ignored'
	| 'pending'
	| 'pending-php'
	| 'manual'
	| 'constant';

export interface Protection {
	id: ProtectionId;
	layer: 'server' | 'php' | 'both';
	enabled: boolean;
	recommended: boolean;
	effective: boolean;
	where: Where;
	 
	rules: string;
	 
	nginx: string;
}

 
export interface HtaccessFile {
	path: string;
	exists: boolean;
	writable: boolean;
	present: boolean;
	current: boolean;
	needed: boolean;
	verified: '' | 'yes' | 'no' | 'unknown' | 'manual' | 'error';
	backup: boolean;
}

export interface HardeningState {
	server: 'apache' | 'litespeed' | 'nginx' | 'iis' | 'other';
	serverLabel: string;
	 
	htaccess: boolean;
	 
	canWrite: boolean;
	files: { root: HtaccessFile; uploads: HtaccessFile };
	protections: Protection[];
	preview: { root: string; uploads: string };
	nginx: string;
	jetpack: boolean;
	registrations: boolean;
	fileEditConstant: boolean;
	https: boolean;
	pageCache: boolean;
	lastWrite: number;
	lastProblem: string;
	removedOnDeactivation: boolean;
	 
	maintenance: boolean;
	 
	maintenanceUrl: string;
}

export interface HardeningResult {
	state: HardeningState;
	problems: string[];
}

export const hardeningApi = {
	get: () => request< HardeningState >( '/security/hardening' ),
	 
	save: ( protections: Partial< Record< ProtectionId, boolean > > ) =>
		request< HardeningResult >( '/security/hardening', {
			method: 'POST',
			data: { protections },
		} ),
	 
	apply: () =>
		request< HardeningResult >( '/security/hardening/apply', {
			method: 'POST',
		} ),
	 
	remove: () =>
		request< HardeningResult >( '/security/hardening', {
			method: 'DELETE',
		} ),
};




import apiFetch from '@wordpress/api-fetch';
import { request } from '../../api/client';

 
export interface TwoFactorStatus {
	userId: number;
	self: boolean;
	available: boolean;
	enabled: boolean;
	 
	broken: boolean;
	since: number;
	recoveryLeft: number;
	required: boolean;
	 
	graceEnds: number;
	canDisable: boolean;
	 
	methods: TwoFactorMethod[];
	totp: boolean;
	 
	pro: boolean;
	 
	proExtension: boolean;
	 
	proLevel: string;
	 
	proLock: string;
	email: boolean;
	 
	emailAddress: string;
	 
	emailWait: number;
	passkeys: Passkey[];
}

export type TwoFactorMethod = 'passkey' | 'totp' | 'email';

 
export interface Passkey {
	id: string;
	name: string;
	created: number;
	used: number;
}

 
export interface MethodResponse {
	status: TwoFactorStatus;
	 
	recoveryCodes: string[];
}

 
export interface ProfileConfig {
	restRoot: string;
	nonce: string;
	userId: number;
	self: boolean;
	name: string;
	status: TwoFactorStatus;
}

export interface SetupData {
	 
	secret: string;
	uri: string;
	 
	qr: string;
}

 
export function setupApi( config: ProfileConfig ): void {
	apiFetch.use( apiFetch.createRootURLMiddleware( config.restRoot ) );
	apiFetch.use( apiFetch.createNonceMiddleware( config.nonce ) );
}

export const twoFactorApi = {
	setup: () =>
		request< SetupData >( '/security/2fa/setup', { method: 'POST' } ),
	enable: ( code: string ) =>
		request< { status: TwoFactorStatus; recoveryCodes: string[] } >(
			'/security/2fa/enable',
			{ method: 'POST', data: { code } }
		),
	recovery: ( code: string ) =>
		request< { status: TwoFactorStatus; recoveryCodes: string[] } >(
			'/security/2fa/recovery',
			{ method: 'POST', data: { code } }
		),
	disable: ( userId: number, code: string ) =>
		request< { status: TwoFactorStatus } >( '/security/2fa/disable', {
			method: 'POST',
			data: { user: userId, code },
		} ),
	remove: ( method: 'totp' | 'email', code: string ) =>
		request< { status: TwoFactorStatus } >( '/security/2fa/remove', {
			method: 'POST',
			data: { method, code },
		} ),
	
	passkeyDelete: ( id: string, code: string ) =>
		request< { status: TwoFactorStatus } >(
			`/security/2fa/passkeys/${ encodeURIComponent( id ) }`,
			{ method: 'DELETE', data: { code } }
		),
};

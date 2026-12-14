




import { request } from '../api/client';

 
export type BlubiqPlan =
	| 'free'
	| 'pro'
	| 'plus'
	| 'suite'
	| 'agency'
	| 'agency_ultra'
	| 'enterprise';

 
export type ModulePlan =
	| 'send_pro'
	| 'send_ultra'
	| 'security_pro'
	| 'security_ultra'
	| 'backup_pro'
	| 'backup_ultra'
	| 'video_tools'
	| 'video_pro'
	| 'video_agency'
	| 'video_ultra';

export type Plan = BlubiqPlan | ModulePlan;

export type LicenseStatus =
	'inactive' | 'active' | 'expired' | 'disabled' | 'invalid' | 'trial';

 
export interface AccountState {
	 
	available: boolean;
	connected: boolean;
	 
	account: { email: string; name: string } | null;
	 
	agency: { name: string } | null;
	 
	services: string[];
	



	verified: boolean;
	checkedText: string;
	 
	connectUrl: string;
}

 



export interface PartnerState {
	 
	code: string;
	 
	constant: boolean;
	 
	active: string;
	 
	credit: boolean;
}





export interface AffiliateState {
	available: boolean;
	code?: string;
	link?: string;
	visits?: number;
	customers?: number;
	pending?: number;
	earned?: number;
	paid?: number;
	currency?: string;
	termsUrl?: string;
	pageUrl?: string;
}

export type MoreSlot = 'send' | 'security' | 'backup' | 'video';





export interface MoreLicense {
	slot: MoreSlot;
	plan: Plan;
	planName: string;
	status: LicenseStatus;
	reason: string;
	lapsed: boolean;
	masked: string;
	expires: number;
	expiresText: string;
	daysLeft: number | null;
	renewUrl: string;
	accountUrl: string;
	activations: { used: number; max: number };
	error: string;
}

export interface LicenseState {
	 
	plan: BlubiqPlan;
	 
	licensed: Plan;
	status: LicenseStatus;
	 
	reason: string;
	 
	lapsed: boolean;
	key: {
		set: boolean;
		 
		masked: string;
		 
		constant: boolean;
	};
	 
	expires: number;
	expiresText: string;
	daysLeft: number | null;
	autoRenew: boolean;
	renewUrl: string;
	accountUrl: string;
	 
	activations: { used: number; max: number };
	 
	customer: string;
	checkedText: string;
	goodText: string;
	 
	graceText: string;
	 
	error: string;
	service: {
		 
		live: boolean;
		 
		known: boolean;
		buyUrl: string;
	};
	 
	site: { domain: string; local: boolean; install: string; version: string };
	 
	more: MoreLicense[];
	account: AccountState;
	 
	partner: PartnerState;
	 
	message: string;
	tone: 'ok' | 'warning' | 'error';
}

 
export interface LicenseAdminConfig {
	restRoot: string;
	nonce: string;
	state: LicenseState;
}







export const loadLicense = ( fresh: boolean ): Promise< LicenseState > =>
	request< LicenseState >( `/license${ fresh ? '?fresh=1' : '' }` );








export const activateLicense = (
	key: string,
	slot: MoreSlot | '' = ''
): Promise< LicenseState > =>
	request< LicenseState >( '/license/activate', {
		method: 'POST',
		data: { key, slot },
	} );

export const checkLicense = (): Promise< LicenseState > =>
	request< LicenseState >( '/license/check', { method: 'POST' } );






export const removeLicense = (
	slot: MoreSlot | '' = ''
): Promise< LicenseState > =>
	request< LicenseState >(
		`/license${ slot ? `?slot=${ encodeURIComponent( slot ) }` : '' }`,
		{ method: 'DELETE' }
	);

 
export const checkAccount = (): Promise< LicenseState > =>
	request< LicenseState >( '/license/account', { method: 'POST' } );

 
export const removeAccount = (): Promise< LicenseState > =>
	request< LicenseState >( '/license/account', { method: 'DELETE' } );

export const revealKey = (): Promise< { key: string } > =>
	request< { key: string } >( '/license/key', { method: 'POST' } );







export const savePartner = (
	code: string,
	credit: boolean
): Promise< LicenseState > =>
	request< LicenseState >( '/license/partner', {
		method: 'POST',
		data: { code, credit },
	} );






export const loadAffiliate = (
	fresh = false
): Promise< { affiliate: AffiliateState | null } > =>
	request< { affiliate: AffiliateState | null } >(
		`/license/affiliate${ fresh ? '?fresh=1' : '' }`
	);






import type { ProLocks } from '../../config';
import type { PixelEventChoice } from '../types';

export interface PlatformSettings {
	enabled: boolean;
	ids: string[];
	 
	token?: boolean;
	testCode?: string;
	matching?: boolean;
	 
	account?: string;
	test?: boolean;
	 
	labels?: Record< string, string >;
	remarketing?: boolean;
	enhanced?: boolean;
	 
	server?: string;
	 
	conversions?: Record< string, string >;
	 
	url?: string;
	cookieless?: boolean;
	 
	script?: string;
	 
	eu?: boolean;
}

export interface AutoSettings {
	form: string;
	phone: string;
	email: string;
	whatsapp: string;
	download: string;
	extensions: string[];
	outbound: boolean;
	scroll: number[];
	time: number[];
	search: boolean;
	notFound: boolean;
	comment: boolean;
	signup: boolean;
	login: boolean;
	video: boolean;
	videoMarks: number[];
	internal: boolean;
	rage: boolean;
	forms: boolean;
	params: boolean;
}

export interface ShopSettings {
	enabled: boolean;
	idFormat: 'id' | 'sku';
	idPrefix: string;
	idSuffix: string;
	tax: boolean;
	shipping: boolean;
	variations: boolean;
	percent: number;
	fees: boolean;
	skipZero: boolean;
	recover: boolean;
	segments: boolean;
	frequent: number;
	vipOrders: number;
	vipAverage: number;
	whale: number;
}

export interface PixelRule {
	id: string;
	name: string;
	enabled: boolean;
	trigger:
		| ''
		| 'page'
		| 'click'
		| 'hover'
		| 'copy'
		| 'scroll'
		| 'time'
		| 'pageviews';
	selector: string;
	url: string;
	match: 'contains' | 'start' | 'exact';
	percent: number;
	seconds: number;
	views: number;
	device: '' | 'desktop' | 'tablet' | 'mobile';
	source: string;
	param: string;
	landing: string;
	event: string;
	custom: string;
	value: number;
	platforms: string[];
	once: boolean;
	ids: Record< string, string >;
}

export interface CodeSettings {
	head: string;
	body: string;
	footer: string;
	 
	purchase: string;
	category: 'necessary' | 'preferences' | 'statistics' | 'marketing';
	device: 'all' | 'desktop' | 'mobile';
}

export interface PixelSettings {
	platforms: Record< string, PlatformSettings >;
	auto: AutoSettings;
	shop: ShopSettings;
	events: PixelRule[];
	code: CodeSettings;
	consent: 'auto' | 'none';
	exclude: { roles: string[]; paths: string[]; ips: string[] };
	attribution: { days: number };
	debug: boolean;
}

export interface PlatformInfo {
	id: string;
	name: string;
	idLabel: string;
	example: string;
	category: string[];
	multi: boolean;
	server: boolean;
	mapped: boolean;
	 
	recovery: boolean;
	group: string;
	help: string;
	docs: string;
	 
	steps: string[];
}

export interface ServerStatus {
	ok: boolean;
	message: string;
	time: number;
}

export interface PixelState {
	settings: PixelSettings;
	platforms: PlatformInfo[];
	events: PixelEventChoice[];
	consentManager: {
		type: 'blubiq' | 'wp' | 'other' | 'none';
		name: string;
	};
	serverStatus: Record< string, ServerStatus >;
	serverPlatforms: string[];
	woocommerce: boolean;
	 
	groups: Record< string, string >;
	 
	stats: boolean;
	 
	locks?: ProLocks;
}

 
export interface SalesReport {
	from: string;
	to: string;
	dim: string;
	model: 'first' | 'last';
	currency: string;
	totals: {
		orders: number;
		revenue: number;
		average: number;
		 
		attributed: number;
		 
		paid: number;
		 
		new: number;
	};
	groups: {
		key: string;
		label: string;
		orders: number;
		revenue: number;
		average: number;
		 
		share: number;
		new: number;
	}[];
}

 
export interface PixelAdminConfig {
	restRoot: string;
	nonce: string;
	state: PixelState;
	canCode: boolean;
	roles: { value: string; label: string }[];
	siteUrl: string;
	debugParam: string;
	privacyUrl: string;
	statusUrl: string;
}

export type View =
	| 'overview'
	| 'platforms'
	| 'events'
	| 'shop'
	| 'reports'
	| 'code'
	| 'advanced';

 
export interface SaveResult {
	status: 'success' | 'warning' | 'error';
	messages: string[];
}

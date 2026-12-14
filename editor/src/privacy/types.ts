



import type { ProLocks } from '../config';

export type Category = 'necessary' | 'preferences' | 'statistics' | 'marketing';

export type Placement =
	| 'bottom'
	| 'bottom-left'
	| 'bottom-right'
	| 'top'
	| 'top-left'
	| 'top-right'
	| 'left'
	| 'right'
	| 'center';

export type Status = 'error' | 'warning' | 'info' | 'ok';

export interface Owner {
	type: 'company' | 'individual' | 'professional' | 'association' | 'person';
	name: string;
	legalForm: string;
	street: string;
	postalCode: string;
	city: string;
	province: string;
	country: string;
	vatId: string;
	taxCode: string;
	rea: string;
	shareCapital: string;
	soleShareholder: boolean;
	liquidation: boolean;
	email: string;
	pec: string;
	phone: string;
	privacyEmail: string;
	professionalBody: string;
	professionalTitle: string;
	professionalRules: string;
}





export type ColorValue = string;





export type Radius = number[];

 
export type BannerColorKey =
	| 'accent'
	| 'background'
	| 'text'
	| 'close'
	| 'acceptBg'
	| 'acceptText'
	| 'acceptBorder'
	| 'rejectBg'
	| 'rejectText'
	| 'rejectBorder'
	| 'customizeBg'
	| 'customizeText'
	| 'customizeBorder'
	| 'prefsBackground'
	| 'prefsText'
	| 'prefsClose'
	| 'prefsSwitch'
	| 'prefsAcceptBg'
	| 'prefsAcceptText'
	| 'prefsAcceptBorder'
	| 'prefsRejectBg'
	| 'prefsRejectText'
	| 'prefsRejectBorder'
	| 'prefsSaveBg'
	| 'prefsSaveText'
	| 'prefsSaveBorder'
	
	| 'floatBg'
	| 'floatFg'
	| 'floatBorder';






export interface ButtonOffset {
	custom: boolean;
	x: string;
	y: string;
	mobileX: string;
	mobileY: string;
}

export interface BannerSettings extends Record< BannerColorKey, ColorValue > {
	enabled: boolean;
	placement: Placement;
	prefsPosition: 'center' | 'left' | 'right';
	 
	style: 'site' | 'light' | 'dark';
	 
	radius: Radius;
	 
	buttonRadius: Radius;
	title: string;
	message: string;
	 
	prefsTitle: string;
	 
	prefsIntro: string;
	 
	acceptLabel?: string;
	rejectLabel?: string;
	customizeLabel?: string;
	saveLabel?: string;
	 
	categoryTexts?: Partial< Record< Category, CategoryText > >;
	 
	always?: boolean;
	months: number;
	perService: boolean;
	consentMode: 'basic' | 'advanced' | 'off';
	floating: boolean;
	floatingPosition: 'left' | 'right';
	 
	floatingOffset?: ButtonOffset;
	 
	floatingMobile?: boolean;
	 
	floatingIcon?: string;
	reload: boolean;
	block: boolean;
	log: boolean;
	logMonths: number;
	logIp: boolean;
}

export type ProcessingKey =
	| 'contact'
	| 'newsletter'
	| 'account'
	| 'orders'
	| 'comments'
	| 'ugc'
	| 'jobs'
	| 'booking'
	| 'aiChat'
	| 'aiContent'
	| 'affiliate'
	| 'minors';

 
export type ToolbarFeature =
	| 'profiles'
	| 'textSize'
	| 'lineHeight'
	| 'letterSpacing'
	| 'readableFont'
	| 'textAlign'
	| 'contrast'
	| 'brightness'
	| 'saturation'
	| 'hue'
	| 'grayscale'
	| 'links'
	| 'headings'
	| 'focus'
	| 'cursor'
	| 'animations'
	| 'images'
	| 'guide'
	| 'mask'
	| 'speak';

 
export type ToolbarColorKey =
	| 'accent'
	| 'toggleBg'
	| 'toggleIcon'
	| 'toggleBorder'
	| 'panelBg'
	| 'panelText'
	| 'panelClose'
	| 'tileBg'
	| 'tileText'
	| 'tileBorder'
	| 'activeBg'
	| 'activeText'
	| 'activeBorder';

export interface ToolbarSettings extends Record< ToolbarColorKey, ColorValue > {
	enabled: boolean;
	position:
		| 'bottom-right'
		| 'bottom-left'
		| 'middle-right'
		| 'middle-left'
		| 'top-right'
		| 'top-left';
	 
	icon: string;
	size: 'small' | 'medium' | 'large';
	features: ToolbarFeature[];
	mobile: boolean;
	statement: boolean;
	shortcut: boolean;
	 
	toggleRadius: Radius;
	 
	panelRadius: Radius;
	 
	offset?: ButtonOffset;
}

export interface AccessibilitySettings {
	enabled: boolean;
	entity: 'private' | 'micro' | 'large' | 'public';
	status: 'full' | 'partial' | 'none';
	standard: 'wcag21aa' | 'wcag22aa';
	service: string;
	issues: string;
	burden: string;
	alternatives: string;
	evaluation: 'self' | 'third';
	evaluator: string;
	methods: string;
	date: string;
	reviewDate: string;
	contactEmail: string;
	contactPhone: string;
	responseDays: number;
	 
	agidUrl: string;
	microenterprise: boolean;
}

export type AiContent = 'text' | 'images' | 'video' | 'audio';

export interface AiSettings {
	chatName: string;
	chatProvider: string;
	chatTraining: boolean;
	chatHuman: boolean;
	content: AiContent[];
	review: boolean;
	label: boolean;
	deepfake: boolean;
	publicInfo: boolean;
	decisions: boolean;
	tools: string;
	 
	toolList?: AiTool[];
	professional: boolean;
	tdmOptOut: boolean;
	notes: string;
}

 
export interface AiTool {
	 
	tool: string;
	 
	name: string;
	purpose: string;
}

 
export interface AiToolChoice {
	id: string;
	name: string;
	company: string;
	image: string;
}

export interface CustomService {
	name: string;
	provider: string;
	country: string;
	role: string;
	category: Category;
	purpose: string;
	data: string;
	transfer: string;
	privacy: string;
	cookies: Array< { name: string; duration: string } >;
	hosts: string[];
	embed: boolean;
	 
	translations?: Record< string, CustomServiceTexts >;
}

 
export interface CustomServiceTexts {
	name?: string;
	purpose?: string;
	data?: string;
	 
	cookies?: Record< string, string >;
}

 
export type LawId = 'ch' | 'uk';

 
export interface Representative {
	name: string;
	address: string;
	email: string;
}

export interface DescribedCookie {
	category: Category;
	duration: string;
	purpose: string;
	service: string;
}

export interface Settings {
	owner: Owner;
	dpo: { name: string; email: string };
	 
	representative: Representative;
	 
	laws: Record< LawId, boolean >;
	 
	chRepresentative: Representative;
	 
	ukRepresentative: Representative;
	hosting: { service: string; name: string; country: string };
	processing: Record< ProcessingKey, boolean | null >;
	retention: {
		contactMonths: number;
		marketingMonths: number;
		jobsMonths: number;
		accountMonths: number;
	};
	shop: {
		withdrawalDays: number;
		returnCosts: 'consumer' | 'seller';
		returnAddress: string;
		deliveryDays: string;
		shipsTo: string;
		shippingCosts: string;
		commercialGuarantee: string;
		adrBody: string;
		adrUrl: string;
		b2b: boolean;
		 
		goods?: boolean;
		digital: boolean;
		services: boolean;
		 
		subscription?: boolean;
		subscriptionPeriods?: string;
		autoRenew?: boolean;
		renewalNotice?: number;
		cancelHow?: string;
		minAge: number;
		orderButton: boolean;
		 
		channel?: 'site' | 'checkout' | 'platform';
		platformName?: string;
		platformUrl?: string;
		 
		payments?: string;
	};
	accessibility: AccessibilitySettings;
	toolbar: ToolbarSettings;
	ai: AiSettings;
	extras: Record< string, string >;
	 
	extrasByLanguage?: Record< string, Record< string, string > >;
	banner: BannerSettings;
	services: {
		used: Record< string, { category: string } >;
		custom: Record< string, CustomService >;
		dismissed: string[];
		cookies: Record< string, DescribedCookie >;
	};
}

export interface ServiceSummary {
	id: string;
	name: string;
	group: string;
	provider: string;
	category: Category;
	purpose: string;
	cookies: string[];
	warning: string;
}

export interface UsedService extends ServiceSummary {
	detected: boolean;
	custom: boolean;
	override: string;
}

export interface CatalogService extends ServiceSummary {
	country: string;
	transfer: string;
	role: string;
	privacy: string;
	embed: boolean;
	keywords: string[];
	used: boolean;
}

 
export interface CatalogSync {
	version: string;
	reviewed: string;
	downloaded: number;
	services: number;
	pending: boolean;
	error: string;
	available: boolean;
	accountUrl: string;
}

export interface Catalog {
	groups: Record< string, string >;
	services: CatalogService[];
	reviewed: string;
	catalog: CatalogSync;
	cookieDb: { cookies: number; platforms: number; updated: string };
	countries: Record< string, string >;
}

export interface CookieSuggestion {
	name: string;
	platform: string;
	controller: string;
	privacy: string;
	category: Category;
	duration: string;
	purpose: string;
	service: string;
}

export interface FoundCookie {
	name: string;
	type: 'cookie' | 'local' | 'session';
	duration: string;
	service: string;
	category: Category | '';
	purpose: string;
	pages: string[];
	known: boolean;
	suggestion: CookieSuggestion | null;
}

export interface Check {
	id: string;
	status: Status;
	label: string;
	description: string;
	tab: string;
}

 
export interface WizardProgress {
	step: string;
	completed: string[];
	 
	closed: boolean;
}

 
export interface Obligation {
	id: string;
	level: 'required' | 'recommended' | 'exempt' | 'info';
	title: string;
	text: string;
	law: string;
	url: string;
}

export interface LegalDocument {
	id: string;
	title: string;
	description: string;
	available: boolean;
	public: boolean;
	 
	remoteOnly?: boolean;
	pageId: number;
	pageTitle: string;
	pageStatus: string;
	editUrl: string;
	url: string;
	updatedAt: string;
	shortcode: string;
	extra: string;
	 
	extras?: Record< string, string >;
	 
	pages?: LegalPage[];
	 
	custom?: boolean;
	 
	outdated?: boolean;
	 
	norm?: NormItem | null;
}

 
export interface NormItem {
	id: string;
	 
	date: string;
	 
	text: string;
	docs: string[];
	law: string;
	url: string;
}

 
export interface Norms {
	 
	updated: string;
	changes: NormItem[];
	upcoming: NormItem[];
}

 
export interface LegalPage {
	code: string;
	name: string;
	pageId: number;
	status: string;
	url: string;
	editUrl: string;
}

 
export interface LegalLanguage {
	code: string;
	name: string;
	default: boolean;
}

export interface PrivacyState {
	settings: Settings;
	detected: Record< ProcessingKey, boolean >;
	services: UsedService[];
	suggested: ServiceSummary[];
	dismissed: Array< { id: string; name: string } >;
	consent: {
		active: boolean;
		version: string;
		categories: Category[];
		 
		stats: {
			total: number;
			accept: number;
			reject: number;
			custom: number;
		} | null;
	};
	scan: {
		at: string;
		browserAt: string;
		pages: string[];
		cookies: FoundCookie[];
		unknownHost: string[];
	};
	checks: Check[];
	documents: LegalDocument[];
	 
	engine?: {
		available: boolean;
		 
		paid?: boolean;
		pending: boolean;
		error: string;
		accountUrl: string;
		upgradeUrl?: string;
	};
	shop: boolean;
	 
	norms?: Norms;
	 
	laws?: {
		active: LawId[];
		suggested: Partial< Record< LawId, string > >;
	};
	 
	wizard: string;
	progress: WizardProgress;
	 
	a11y: Obligation[];
	texts: { title: string; message: string };
	catalog: Array< {
		id: string;
		name: string;
		group: string;
		category: Category;
	} >;
}

export interface PrivacyAdminConfig {
	restRoot: string;
	nonce: string;
	state: PrivacyState;
	 
	locks?: ProLocks;
	site: string;
	homeUrl: string;
	previewUrl: string;
	today: string;
	locale: string;
	 
	languages?: LegalLanguage[];
	pages: Array< { id: number; title: string } >;
	menus: Array< { id: number; name: string } >;
	woo: boolean;
	menusUrl: string;
	policyUrl: string;
	consentCss: string;
	 
	palette: SiteColor[];
	 
	siteRadius: number;
	 
	aiTools?: AiToolChoice[];
	 
	hostLogos?: Record< string, string >;
	 
	prefsTexts: {
		title: string;
		intro: string;
		 
		categories?: Record< Category, CategoryText >;
	};
}

 
export interface CategoryText {
	title: string;
	text: string;
}

 
export interface SiteColor {
	key: string;
	color: string;
	label: string;
}

export interface ScanResult {
	at: string;
	browserAt: string;
	pages: string[];
	errors: string[];
	found: string[];
	suggested: string[];
	cookies: FoundCookie[];
	unknown: Record< string, string[] >;
	token?: string;
	urls?: string[];
}

 
export interface BrowserPage {
	url: string;
	cookies: string[];
	local: string[];
	session: string[];
	resources: string[];
}

export interface ConsentTotals {
	total: number;
	visitors: number;
	accept: number;
	reject: number;
	custom: number;
	changed: number;
	categories: Record< 'preferences' | 'statistics' | 'marketing', number >;
}

export interface ConsentPoint {
	key: string;
	total: number;
	accept: number;
	reject: number;
	custom: number;
	preferences: number;
	statistics: number;
	marketing: number;
}

export interface ConsentRow {
	value: string;
	total: number;
	accept: number;
	label?: string;
}

export interface ConsentReport {
	range: { from: string; to: string; interval: 'day' | 'month' };
	summary: ConsentTotals;
	previous: ConsentTotals;
	series: ConsentPoint[];
	pages: ConsentRow[];
	browsers: ConsentRow[];
	denied: ConsentRow[];
}

export interface ConsentLogRow {
	id: string;
	consent_id: string;
	created_at: string;
	action: 'accept' | 'reject' | 'custom';
	categories: string;
	denied: string;
	version: string;
	snapshot: string;
	url: string;
	ip: string;
	browser: string;
}

export interface Snapshot {
	snapshot: string;
	createdAt: string;
	data: {
		texts?: { title?: string; message?: string };
		months?: number;
		services?: Array< {
			name?: string;
			category?: string;
			purpose?: string;
			cookies?: string[];
		} >;
	};
}

export interface Withdrawal {
	id: number;
	createdAt: string;
	name: string;
	email: string;
	orderRef: string;
	orderDate: string;
	orderUrl: string;
	items: string;
	notes: string;
}

 
export interface PrefillItem {
	field: string;
	label: string;
	value: string;
	source: string;
	 
	status: 'copied' | 'same' | 'kept';
}

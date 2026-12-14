




import type { Operation } from '../api/types';

 
export type ScoreTone = 'good' | 'ok' | 'bad';

 
export interface SeoMode {
	mode: 'blubiq' | 'guest';
	 
	plugin: string;
	pluginName: string;
	 
	bridge: boolean;
	



	fields?: string[];
	 
	pluginsUrl?: string;
}

 
export interface SeoEditorConfig extends SeoMode {
	 
	analysis: boolean;
	 
	settingsUrl: string;
	 
	canManage: boolean;
	 
	ai?: boolean;
}

 
export interface SeoLinkSuggestion {
	id: number;
	title: string;
	url: string;
	 
	terms: string[];
}

export interface ImageRef {
	id?: number;
	url?: string;
	alt?: string;
}

export interface SeoRobots {
	index?: boolean;
	follow?: boolean;
	maxSnippet?: number;
	maxImagePreview?: 'none' | 'standard' | 'large';
	 
	maxVideoPreview?: number;
	noarchive?: boolean;
	noimageindex?: boolean;
	notranslate?: boolean;
}

 
export interface SeoTwitter {
	title?: string;
	description?: string;
	image?: ImageRef;
}

export interface SeoSocial {
	title?: string;
	description?: string;
	image?: ImageRef;
	twitterCard?: 'summary' | 'summary_large_image';
	twitter?: SeoTwitter;
}

 
export interface SeoFields {
	title?: string;
	description?: string;
	keyphrase?: string;
	keyphrases?: string[];
	synonyms?: string[];
	canonical?: string;
	robots?: SeoRobots;
	social?: SeoSocial;
	schemaType?: string;
	pageType?: string;
	breadcrumbTitle?: string;
	cornerstone?: boolean;
	llms?: boolean;
	 
	articleType?: string;
	 
	primaryTerms?: Record< string, number >;
	 
	extraSchema?: Record< string, unknown >[];
}

 
export interface SeoTaxonomyChoice {
	taxonomy: string;
	label: string;
	terms: { id: number; name: string }[];
}

export interface SeoPreviewImage {
	url: string;
	width?: number;
	height?: number;
	alt?: string;
}

 
export interface SeoPreview {
	title: string;
	description: string;
	url: string;
	displayUrl: string;
	siteName: string;
	favicon?: string | null;
	 
	image?: SeoPreviewImage | null;
	 
	pageImage?: SeoPreviewImage | null;
	 
	pageImageSource?: 'document' | 'featured' | 'other' | 'none';
	social?: {
		title?: string;
		description?: string;
		 
		image?: SeoPreviewImage | string | null;
		twitter?: {
			title?: string;
			description?: string;
			image?: SeoPreviewImage | null;
			card?: 'summary' | 'summary_large_image';
		};
	};
}

export interface SeoStatus {
	published: boolean;
	indexable: boolean;
	inSitemap: boolean;
	inLlms: boolean;
	blogPublic: boolean;
}

 
export interface SeoSearchConsole {
	property?: string;
	inspect?: string;
	performance?: string;
	richResults?: string;
}

export type SpeedStrategy = 'mobile' | 'desktop';

export type SpeedScore =
	'performance' | 'accessibility' | 'bestPractices' | 'seo';

 
export interface SpeedLabMetric {
	value: number;
	 
	display: string;
	score: number | null;
}

 
export interface SpeedFieldMetric {
	 
	value: number;
	category: 'fast' | 'average' | 'slow' | string;
}

 
export interface SpeedResult {
	strategy: SpeedStrategy;
	 
	testedAt: string;
	scores: Partial< Record< SpeedScore, number > >;
	lab: Partial<
		Record< 'fcp' | 'lcp' | 'tbt' | 'cls' | 'si', SpeedLabMetric >
	>;
	 
	field: {
		scope: 'page' | 'origin';
		passed: boolean;
		metrics: Partial<
			Record< 'lcp' | 'inp' | 'cls' | 'fcp' | 'ttfb', SpeedFieldMetric >
		>;
	} | null;
	advice: { id: string; title: string; display: string; savingsMs: number }[];
	 
	page?: { bytes?: number; requests?: number; load?: number };
	lighthouse?: string;
	draft: boolean;
	url: string;
	 
	reportUrl: string;
}

 
export interface SpeedPanel {
	hasKey: boolean;
	fromConstant: boolean;
	 
	reachable: boolean;
	results: Partial< Record< SpeedStrategy, SpeedResult > >;
}

 
export interface SearchConsoleSite {
	siteUrl: string;
	 
	permissionLevel: string;
}

 
export interface SearchConsoleStatus {
	 
	available: boolean;
	 
	ready: boolean;
	connected: boolean;
	 
	error: string;
	 
	property: string;
	permission: string;
	 
	canSubmit: boolean;
	 
	verified: boolean;
	sitemapUrl: string;
	 
	waitUrl?: string;
	links: SeoSearchConsole & {
		home?: string;
		sitemaps?: string;
		 
		add?: string;
		bing?: string;
		sitemap?: string;
	};
	 
	rankings?: SearchConsoleRankings | null;
	 
	email?: string;
	connectedAt?: string;
	sites?: SearchConsoleSite[];
}

 
export interface SearchConsoleRankings {
	ranAt: string;
	from: string;
	to: string;
	 
	pages: number;
	error: string;
}

 
export interface SearchPerformanceNumbers {
	clicks: number;
	impressions: number;
	ctr: number;
	 
	position: number | null;
}

export interface SearchPerformanceQuery {
	query: string;
	clicks: number;
	impressions: number;
	position: number;
}

 
export interface SearchPerformance extends SearchPerformanceNumbers {
	url: string;
	fetchedAt: string;
	 
	from: string;
	to: string;
	queries: SearchPerformanceQuery[];
	 
	previous?: SearchPerformanceNumbers & { from: string; to: string };
	 
	source?: 'daily' | 'manual';
}

export interface SearchConsoleSitemap {
	path: string;
	lastSubmitted: string;
	lastDownloaded: string;
	isPending: boolean;
	errors: number;
	warnings: number;
	 
	submitted: number;
}

 
export interface SearchConsoleInspection {
	url: string;
	checkedAt: string;
	 
	link: string;
	 
	verdict: string;
	 
	coverageState: string;
	indexingState: string;
	robotsTxtState: string;
	pageFetchState: string;
	lastCrawlTime: string;
	googleCanonical: string;
	userCanonical: string;
	crawledAs: string;
}

 
export interface SeoDocument {
	mode: SeoMode;
	fields: SeoFields;
	 
	inherited: SeoFields;
	preview: SeoPreview;
	 
	variables?: Record< string, string >;
	status?: SeoStatus;
	searchConsole?: SeoSearchConsole | null;
	markdownUrl?: string | null;
	pageSpeed?: SpeedPanel;
	 
	taxonomies?: SeoTaxonomyChoice[];
}

export type SeoLevel = 'error' | 'warning' | 'tip';

export type SeoCategory =
	'seo' | 'testo' | 'struttura' | 'immagini' | 'tecnica' | 'geo' | 'annunci';

 
export interface SeoFix {
	label: string;
	operations?: Operation[];
	focus?: { nodeId: string; path: string };
	seoField?: string;
	insertSection?: { name: string; index: number };
	url?: string;
}

export interface SeoIssue {
	id: string;
	level: SeoLevel;
	category: SeoCategory;
	message: string;
	 
	nodeIds: string[];
	fix?: SeoFix;
	 
	penalty?: number;
}

 
export interface SeoExplainFact {
	label: string;
	value: string;
}

 
export interface SeoExplainCategory {
	label: string;
	measures: string;
	score: number;
	tone: 'good' | 'ok' | 'bad';
	 
	weight: number;
	summary: string;
	facts: SeoExplainFact[];
	deductions: {
		id: string;
		level: SeoLevel;
		title: string;
		message: string;
		why: string;
		penalty: number;
	}[];
	passed: { id: string; title: string; message: string; why: string }[];
	skipped: { title: string; reason: string }[];
}

 
export interface SeoExplain {
	penalties: Record< SeoLevel, number >;
	total: {
		score: number;
		tone: 'good' | 'ok' | 'bad';
		summary: string;
		parts: {
			category: SeoCategory;
			label: string;
			score: number;
			weight: number;
			points: number;
		}[];
	};
	categories: Partial< Record< SeoCategory, SeoExplainCategory > >;
}

 
export interface SeoAnalysis {
	postId: number;
	 
	linkSuggestions?: SeoLinkSuggestion[];
	documentVersion: number;
	mode?: SeoMode;
	pageType?: string;
	keyphrase?: string;
	score: number;
	scores: Partial< Record< SeoCategory, number > >;
	issues: SeoIssue[];
	 
	passed?: { id: string; category: SeoCategory; message: string }[];
	 
	language?: string;
	stats?: Record< string, number | null >;
	preview?: SeoPreview;
	 
	explain?: SeoExplain;
	



	full?: 'ok' | 'vecchia' | 'spenta';
}

 
export interface SeoEntity {
	type?: 'Organization' | 'Person' | 'LocalBusiness';
	businessType?: string;
	name?: string;
	description?: string;
	logo?: ImageRef;
	sameAs?: string[];
	telephone?: string;
	email?: string;
	vatId?: string;
	priceRange?: string;
	address?: {
		street?: string;
		postalCode?: string;
		city?: string;
		region?: string;
		country?: string;
	};
	geo?: { lat?: number; lng?: number };
	openingHours?: unknown[];
}

 
export interface OnboardingSeoConfig {
	mode: 'blubiq' | 'guest';
	pluginName: string;
	entity?: SeoEntity | null;
	 
	siteName?: string;
	 
	siteUrl?: string;
	 
	proOptions?: { llms?: boolean; indexNow?: boolean };
}




import type { BreakpointTokens, Device } from '../../../schema/breakpoints';
import type { ConditionRule } from '../config';
import type { AbApi } from './wordpress/ab';
import type { FontsApi } from './wordpress/fonts';
import type { IconsApi } from './wordpress/icons';
import type { NotesApi } from './wordpress/notes';
import type { SiteApi } from './wordpress/site';
import type { StockImagesApi } from './wordpress/stockImages';
import type { PixelsApi } from './wordpress/pixels';
import type {
	BqVideoApi,
	CommerceApi,
	ContentApi,
	ImportsApi,
	LegalApi,
	SitesApi,
	TemplatesApi,
} from './wordpress/plugin';
import type { TranslateApi } from './wordpress/translate';
import type { StatsApi } from './wordpress/stats';
import type { SeoApi } from './wordpress/seo';

 
type Responsive< T > = T | Partial< Record< Device, T > >;

export interface DocNode {
	id: string;
	type: string;
	component?: string;
	label?: string;
	props?: Record< string, unknown >;
	style?: Record< string, unknown >;
	locks?: Record< string, string >;
	 
	dynamic?: Record< string, { tag: string; key?: string } >;
	 
	classes?: string[];
	 
	conditions?: NodeConditions;
	children?: DocNode[];
}





export interface NodeConditions {
	 
	rules: ConditionRule[];
	 
	fallback?: 'none' | 'text';
	 
	text?: string;
	 
	linkText?: string;
	 
	linkUrl?: string;
}






export type DocumentId = number | string;

export interface ZzDocument {
	schemaVersion: number;
	documentVersion: number;
	root: DocNode;
}

export interface DocumentState {
	postId: DocumentId;
	documentVersion: number;
	hasUnpublishedChanges: boolean;
	publishedVersion: number | null;
	document: ZzDocument;
}

export type Operation =
	| {
			op: 'insert';
			parentId: string;
			index?: number;
			node: DocNode;
			regenerateIds?: boolean;
	  }
	| {
			op: 'update';
			nodeId: string;
			set?: Record< string, unknown >;
			unset?: string[];
	  }
	| { op: 'move'; nodeId: string; parentId: string; index: number }
	| { op: 'delete'; nodeId: string }
	| { op: 'duplicate'; nodeId: string }
	| { op: 'replace'; nodeId: string; node: DocNode };

export interface ApplyResult {
	documentVersion: number;
	changed: string[];
	created: Record< string, string[] >;
	document: ZzDocument;
	



	rebased?: { from: number; othersChanged: string[] } | null;
}

export interface RenderResult {
	html: Record< string, string >;
	css: string;
	nodeCss: Record< string, string >;
	components: Record< string, { css: string; js: string | null } >;
	 
	emailDocument?: string;
}

 
export interface IntegrationSummary {
	id: string;
	name: string;
	connected: boolean;
	verified: boolean;
	 
	doubleOptIn: 'flag' | 'list' | 'none';
	 
	doubleOptInHelp?: string;
	



	doubleOptInIssue?: string;
	




	mode?: 'contact' | 'submission';
	 
	category?: string;
}

 
export interface IntegrationList {
	id: string;
	name: string;
}

 
export interface IntegrationField {
	key: string;
	label: string;
}






export interface FormIntegration {
	 
	provider: string;
	 
	list?: string;
	 
	doubleOptIn?: boolean;
	 
	consentField?: string;
	tags?: string[];
	 
	map?: Record< string, string >;
}

 
export interface ComponentDefinition {
	name: string;
	version: number;
	title: string;
	description?: string;
	category: string;
	icon?: string;
	tags?: string[];
	props: Record< string, PropDef >;
	template: string;
	css?: string;
	js?: string;
}

 
export interface ComponentPreview extends RenderResult {
	 
	script: string | null;
	 
	errors: string[];
}

export interface GlobalBlockSummary {
	id: number;
	title: string;
	status: string;
}

export interface SectionSummary {
	name: string;
	title: string;
	category: string;
	group: string | null;
	variant: string | null;
	tags: string[];
	 
	email?: boolean;
	 
	source?: LibrarySource;
	 
	plan?: LibraryPlan;
	 
	locked?: boolean;
	 
	badge?: 'Pro' | 'Suite' | null;
	 
	outdated?: boolean;
	 
	thumbnail?: string | null;
	 
	site?: { name: string; url: string };
	 
	author?: string;
	 
	updated?: string;
}

 
export type LibrarySource = 'local' | 'cloud' | 'agency';

 
export type LibraryPlan = 'free' | 'pro' | 'suite';

 
export interface SharedLibraryStatus {
	connected: boolean;
	 
	enabled: boolean | null;
	owner: { type: 'account' | 'agency'; name: string } | null;
	count: number;
	error: string;
	checked: number;
}

 
export interface LibraryStatus {
	 
	ready: boolean;
	 
	consent: boolean;
	 
	switch: boolean;
	licensed: boolean;
	plan: string;
	checked: number;
	error: string;
	 
	stale: boolean;
	count: number;
	 
	buyUrl: string;
	shared: SharedLibraryStatus;
}

 
export interface LibraryRefresh {
	ok: boolean;
	error: string | null;
	status: LibraryStatus;
}

 
export interface SharedItem {
	id: string;
	name: string;
	category: string;
	tags: string[];
	version: number;
	site: { name: string; url: string };
	author: string;
	updated: string;
}

 
export interface SharedSave {
	postId: DocumentId;
	nodeId: string;
	name: string;
	category?: string;
	tags?: string[];
	 
	id?: string;
}

export interface SectionDefinition extends SectionSummary {
	node: DocNode;
}

 
export interface SectionImport {
	sections: { name: string; title: string; node: DocNode }[];
	 
	created: { classes: string[]; variables: string[] };
	 
	inline: { classes: string[]; variables: string[] };
	 
	tokens: TokensState | null;
}

export interface PropDef {
	type: string;
	label: string;
	default?: unknown;
	required?: boolean;
	level?: string;
	help?: string;
	responsive?: boolean;
	options?: { value: string | number; label: string; group?: string }[];
	min?: number;
	max?: number;
	step?: number;
	 
	units?: ( 'px' | 'em' | 'rem' | '%' | 'vh' | 'vw' )[];
	maxLength?: number;
	fields?: Record< string, PropDef >;
	minItems?: number;
	maxItems?: number;
	itemLabel?: string;
	




	inline?: boolean;
	 
	language?: 'html' | 'css' | 'javascript' | 'json';
	 
	guide?: string;
	



	group?: string;
	 
	onlyIfSet?: boolean;
	 
	icons?: Record< string, string >;
}

export interface ComponentSummary {
	name: string;
	version: number;
	title: string;
	description: string;
	category: string;
	icon: string;
	tags?: string[];
	props: Record< string, PropDef >;
	 
	source: 'library' | 'custom' | 'plugin';
	 
	preview?: Record< string, unknown > | null;
	 
	plugin?: string | null;
}

export interface TokensState {
	tokens: {
		colors: Record< string, string >;
		schemes?: Record< string, Record< string, string > >;
		typography: {
			fonts?: Record< string, unknown >;
			scale: Record< string, unknown >;
		};
		 
		spacing: Record< string, Responsive< string > >;
		radius: Record< string, Responsive< string > >;
		shadows: Record< string, string >;
		containers: Record< string, Responsive< string > >;
		breakpoints: BreakpointTokens;
		 
		 
		theme?: Record<
			string,
			Record< string, string | number | Record< string, string > >
		>;
		 
		labels?: {
			colors?: Record< string, string >;
			fonts?: Record< string, string >;
		};
		 
		classes?: Record< string, GlobalClass >;
		 
		variables?: Record< string, DesignVariable >;
	};
	css: string;
}

 
export type ClassState =
	| 'focus'
	| 'active'
	| 'focus-within'
	| 'first-child'
	| 'last-child'
	| 'odd'
	| 'even';

 
export interface GlobalClass {
	 
	name: string;
	label?: string;
	group?: string;
	 
	type?: string;
	style: Record< string, unknown >;
	states?: Partial< Record< ClassState, Record< string, unknown > > >;
	locked?: boolean;
}

 
export type VariableType =
	| 'size'
	| 'spacing'
	| 'number'
	| 'percentage'
	| 'color'
	| 'string'
	| 'duration'
	| 'font';

 
export interface DesignVariable {
	type: VariableType;
	 
	value: string | number | Record< string, string | number >;
	label?: string;
	group?: string;
}

export interface RevisionSummary {
	id: number;
	documentVersion: number;
	author: { id: number; name: string };
	source: 'editor' | 'mcp' | 'restore' | string;
	label: string;
	createdAt: string;
}

export interface Revision extends RevisionSummary {
	document: ZzDocument;
}

 
export interface MenuSummary {
	id: number;
	name: string;
	count: number;
}






export interface SavedMenuItem {
	id?: number;
	title: string;
	url?: string;
	postId?: number;
	termId?: number;
	taxonomy?: string;
	archive?: string;
	target?: '_blank';
	classes?: string[];
	attrTitle?: string;
	description?: string;
	 
	icon?: string | { id?: number; url?: string; alt?: string };
	badge?: string;
	 
	accent?: string;
	children?: SavedMenuItem[];
}

 
export interface SavedMenu {
	id?: number;
	name: string;
	locations?: string[];
	items: SavedMenuItem[];
}

 
export interface ResolvedMenuItem {
	title: string;
	url: string;
	current: boolean;
	currentAncestor: boolean;
	target: '' | '_blank';
	rel: string;
	 
	attrs: string;
	children: ResolvedMenuItem[];
	lang: string;
	flag: string;
	description: string;
	icon: { name: string; svg: string | null; url: string; alt: '' } | null;
	badge: string;
	accent: string;
	classes: string;
}

 
export interface ResolvedMenu {
	id: number;
	items: ResolvedMenuItem[];
}

 
export interface DuplicateResult {
	postId: DocumentId;
	title: string;
	status: 'draft';
	 
	editUrl: string;
}

 
export interface ElementorConvertItem {
	sourceId: number;
	status:
		| 'created'
		| 'updated'
		| 'published'
		| 'replaced'
		| 'skipped'
		| 'planned';
	message?: string;
	 
	id?: number;
	editUrl?: string;
}

export interface ElementorConvertReport {
	items: ElementorConvertItem[];
}

 
export type RenderViewAs = 'visitor' | 'user' | 'member';

 
export interface RenderNodesOptions {
	




	viewAs?: RenderViewAs;
}

export interface Api {
	getDocument: ( postId: DocumentId ) => Promise< DocumentState >;
	applyOperations: (
		postId: DocumentId,
		baseVersion: number,
		operations: Operation[],
		label?: string
	) => Promise< ApplyResult >;
	




	renderNodes: (
		postId: DocumentId,
		nodeIds: string[],
		options?: RenderNodesOptions
	) => Promise< RenderResult >;
	publish: (
		postId: DocumentId
	) => Promise< { publishedVersion: number; url: string } >;
	 
	duplicate?: ( postId: DocumentId ) => Promise< DuplicateResult >;
	 
	convertElementor?: (
		postId: DocumentId,
		applyKit: boolean,
		mode?: 'draft' | 'publish' | 'replace'
	) => Promise< ElementorConvertReport >;
	 
	replaceElementor?: (
		sourceId: number
	) => Promise< { id: number; editUrl: string; url: string } >;
	renderNode: ( node: DocNode ) => Promise< RenderResult >;
	listSections: () => Promise< SectionSummary[] >;
	getSection: ( name: string ) => Promise< SectionDefinition >;
	




	importSections?: (
		sections: string[],
		page?: string
	) => Promise< SectionImport >;
	




	libraryStatus?: () => Promise< LibraryStatus >;
	refreshLibrary?: ( force?: boolean ) => Promise< LibraryRefresh >;
	setLibraryConsent?: ( on: boolean ) => Promise< LibraryRefresh >;
	saveShared?: ( data: SharedSave ) => Promise< { item: SharedItem } >;
	updateShared?: (
		id: string,
		fields: { name?: string; category?: string; tags?: string[] }
	) => Promise< { item: SharedItem } >;
	deleteShared?: ( id: string ) => Promise< { deleted: boolean } >;
	listComponents: () => Promise< ComponentSummary[] >;
	 
	getComponent: ( key: string ) => Promise< ComponentDefinition >;
	 
	saveComponent?: (
		definition: ComponentDefinition,
		create: boolean
	) => Promise< ComponentDefinition >;
	




	listIntegrations?: () => Promise< IntegrationSummary[] >;
	 
	updateTemplate?: (
		id: number,
		data: {
			conditions?: unknown;
			title?: string;
			popup?: unknown;
			 
			publish?: boolean;
		}
	) => Promise< {
		summary: string;
		conditions: unknown;
		popup?: unknown;
		active?: boolean;
	} >;
	 
	listGlobalBlocks?: () => Promise< GlobalBlockSummary[] >;
	getGlobalBlock?: ( id: number ) => Promise< GlobalBlockSummary >;
	 
	createGlobalBlock?: ( title: string ) => Promise< GlobalBlockSummary >;
	 
	deleteGlobalBlock?: ( id: number ) => Promise< unknown >;
	 
	setPageTemplate?: (
		restPath: string,
		template: string
	) => Promise< unknown >;
	 
	savePostTitle?: ( restPath: string, title: string ) => Promise< string >;
	 
	getPageMeta?: ( restPath: string ) => Promise< PageMeta >;
	 
	savePageMeta?: (
		restPath: string,
		fields: PageMetaFields
	) => Promise< PageMeta >;
	 
	searchContent: (
		query: string
	) => Promise< { id: number; title: string; subtype: string }[] >;
	 
	integrationLists?: ( id: string ) => Promise< IntegrationList[] >;
	 
	integrationFields?: (
		id: string,
		list?: string
	) => Promise< IntegrationField[] >;
	previewComponent?: (
		definition: ComponentDefinition,
		props?: Record< string, unknown >
	) => Promise< ComponentPreview >;
	getTokens: () => Promise< TokensState >;
	listMenus: () => Promise< MenuSummary[] >;
	



	getMenu?: ( id: number ) => Promise< SavedMenu | null >;
	listRevisions: ( postId: DocumentId ) => Promise< RevisionSummary[] >;
	getRevision: ( postId: DocumentId, id: number ) => Promise< Revision >;
	 
	deleteRevisions?: (
		postId: DocumentId,
		ids: number[]
	) => Promise< { deleted: number; revisions: RevisionSummary[] } >;
	restoreRevision: (
		postId: DocumentId,
		id: number
	) => Promise< DocumentState >;
	discardDraft: ( postId: DocumentId ) => Promise< DocumentState >;
	



	checkpoint?: (
		postId: DocumentId,
		manual: boolean
	) => Promise< { saved: boolean; documentVersion: number } >;
	saveTokens: ( tokens: TokensState[ 'tokens' ] ) => Promise< TokensState >;

	



	 
	saveEmailFields?: (
		postId: DocumentId,
		fields: EmailFields
	) => Promise< unknown >;
	 
	reviewEmail?: (
		postId: DocumentId,
		subject: string
	) => Promise< EmailReviewResult >;
	 
	reviewEmailAi?: (
		postId: DocumentId,
		subject: string
	) => Promise< EmailAiReview >;
	 
	emailCatalog?: () => Promise< Record< string, EmailCatalogEntry > >;
	 
	previewEmail?: (
		postId: DocumentId,
		email: string
	) => Promise< EmailPreview >;
	 
	sendTestEmail?: (
		postId: DocumentId,
		to: string[],
		email: string
	) => Promise< EmailSendResult[] >;

	



	 
	seo?: SeoApi;
	 
	pixels?: PixelsApi;
	 
	media?: MediaApi;
	 
	stats?: StatsApi;
	 
	ab?: AbApi;
	 
	notes?: NotesApi;
	 
	translate?: TranslateApi;
	 
	icons?: IconsApi;
	 
	fonts?: FontsApi;
	 
	stockImages?: StockImagesApi;
	 
	site?: SiteApi;
	 
	templates?: TemplatesApi;
	 
	sites?: SitesApi;
	 
	imports?: ImportsApi;
	 
	commerce?: CommerceApi;
	 
	content?: ContentApi;
	 
	bqvideo?: BqVideoApi;
	 
	legal?: LegalApi;
}

 
export interface UploadedImage {
	url: string;
	alt: string;
	width?: number;
	height?: number;
}

 
export interface MediaApi {
	 
	url: ( id: number ) => Promise< string >;
	 
	upload: ( file: File ) => Promise< UploadedImage >;
	 
	info: ( id: number ) => Promise< { url: string; name: string } >;
}

 
export type SiteSettingsKey =
	'effects' | 'scroll-top' | 'custom-code' | 'smooth-scroll';

 
export interface SiteIdentity {
	title: string;
	description: string;
	site_logo?: number | null;
	site_icon?: number | null;
}

 
export interface EmailFields {
	title?: string;
	preheader?: string;
	subject?: string;
}

export type EmailCheckStatus = 'ok' | 'info' | 'warn' | 'bad';

 
export interface EmailReviewCheck {
	group: string;
	id: string;
	status: EmailCheckStatus;
	title: string;
	detail: string;
	fix: string;
	 
	link?: string;
}

 
export interface EmailReviewResult {
	score: number;
	grade: 'great' | 'good' | 'fair' | 'poor';
	spam: { score: number; level: 'low' | 'medium' | 'high' };
	stats: { kb: number; words: number; images: number; links: number };
	checks: EmailReviewCheck[];
	subject: string;
	preheader: string;
	aiAvailable: boolean;
}

 
export interface EmailAiReview {
	summary: string;
	corrections: { original: string; suggestion: string; reason: string }[];
	improvements: string[];
	spamRisks: string[];
	subjects: string[];
}

 
export interface EmailCatalogEntry {
	group: string;
	label: string;
}

 
export interface EmailPreview {
	html: string;
	subject: string;
	preheader: string;
	from: { name: string; email: string };
}

 
export interface EmailSendResult {
	to: string;
	sent: boolean;
}






export class ApiError extends Error {
	public code: string;

	constructor(
		code: string,
		message: string,
		public status: number,
		public data: Record< string, unknown > = {}
	) {
		super( message );
		this.code = code.startsWith( 'zz_' )
			? `blubiq_${ code.slice( 3 ) }`
			: code;
	}
}

 
export interface PageMeta {
	slug: string;
	status: string;
	 
	link: string;
	 
	permalinkTemplate: string;
	featuredMedia: number;
	featuredUrl: string;
	 
	excerpt: string | null;
	 
	menuOrder: number | null;
	 
	commentStatus: 'open' | 'closed' | null;
	 
	titleChoice: '' | 'show' | 'hide';
	 
	effects: PageEffects;
	



	categories?: number[] | null;
	 
	tags?: number[] | null;
	





	membersOnly?: boolean | null;
}






export interface PageEffects {
	scrollTop?: 'on' | 'off' | 'custom';
	cursor?: 'on' | 'off' | 'custom';
	readingBar?: 'on' | 'off' | 'custom';
	scrollTopSettings?: Record< string, unknown >;
	cursorSettings?: Record< string, unknown >;
	readingBarSettings?: Record< string, unknown >;
	toc?: {
		enabled: boolean;
		levels: 'h2' | 'h2-h3' | 'h2-h4';
		position: 'top' | 'side';
		title: string;
		open: boolean;
	};
}

 
export interface PageMetaFields {
	slug?: string;
	featuredMedia?: number;
	excerpt?: string;
	menuOrder?: number;
	commentStatus?: 'open' | 'closed';
	titleChoice?: '' | 'show' | 'hide';
	effects?: PageEffects;
	 
	categories?: number[];
	 
	tags?: number[];
	 
	membersOnly?: boolean;
}

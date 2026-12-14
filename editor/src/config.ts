




import type { DocumentId, TokensState } from './api/types';
import type { Level } from './document/levels';
import type { AiConfig } from './ui/askAiChat';
import { modeAllows } from './modes';
import type { ProFeature } from './proFeatures';

 
export interface ConditionRule {
	type: string;
	postType?: string;
	 
	taxonomy?: string;
	 
	ids?: number[];
	 
	deep?: boolean;
	 
	template?: string;
	 
	match?: 'contains' | 'starts' | 'ends' | 'exact' | 'regex';
	 
	value?: string | boolean;
	 
	roles?: string[];
	 
	from?: string;
	to?: string;
	 
	days?: number[];
	 
	name?: string;
	 
	op?:
		| 'filled'
		| 'empty'
		| 'equals'
		| 'not_equals'
		| 'contains'
		| 'not_contains';
	 
	contains?: string;
	 
	plans?: string[];
	 
	courses?: number[];
	 
	or?: boolean;
}






export interface ElementConditionChoices {
	roles?: { name: string; label: string }[];
	plans?: Record< string, string > | [];
	courses?: Record< string, string > | [];
}

export interface TemplateConditions {
	 
	include: ConditionRule[];
	 
	exclude: ConditionRule[];
	 
	require?: ConditionRule[];
}

 
export interface ConditionChoices {
	roles?: { name: string; label: string }[];
	pageTemplates?: { value: string; label: string }[];
}

export interface PageTemplate {
	name: string;
	title: string;
	description: string;
	sections: string[];
}






export interface CloudPageTemplate {
	name: string;
	title: string;
	description: string;
	plan: import( './api/types' ).LibraryPlan;
	badge: 'Pro' | 'Suite' | null;
	 
	thumbnail: string | null;
}

 
export interface UserPage {
	id: number;
	title: string;
	 
	sections: number;
}

export interface StyleKit {
	name: string;
	title: string;
	description: string;
	tokens: TokensState[ 'tokens' ];
}

 
export interface SwitchPage {
	id: number;
	title: string;
	status: string;
	url: string;
	current: boolean;
	 
	typeLabel?: string;
}

export interface EditorConfig {
	postId: DocumentId;
	postTitle: string;
	 
	previewUrl: string;
	 
	draftUrl: string;
	 
	viewUrl: string;
	 
	cssUrl: string;
	 
	libraryUrl?: string;
	




	assetsUrl?: string;
	 
	thumbsUrl?: string;
	 
	canHtml?: boolean;
	




	codeLocked?: boolean;
	 
	upgradeUrl?: string;
	






	proLocked?: ProFeature[];
	 
	proWidgets?: LockedWidget[];
	 
	proTexts?: Partial< Record< ProFeature, string > >;
	




	widgetsOff?: string[];
	 
	canImport?: boolean;
	




	canIdentity?: boolean;
	





	googleFontsPreviewUrl?: string | null;
	 
	isAdmin?: boolean;
	 
	canIcons?: boolean;
	 
	iconSets?: import( './inspector/icons' ).IconSetSummary[];
	 
	svgUpload?: import( './inspector/icons' ).SvgUploadState;
	 
	iconsUrl?: string;
	 
	fontAwesomePro?: boolean;
	 
	iconify?: boolean;
	 
	stockImages?: { key: string; label: string }[];
	 
	canTheme?: boolean;
	 
	duplicable?: boolean;
	 
	 
	stats?: { enabled: boolean; url: string; canManage: boolean } | null;
	 
	runtimeUrl?: string;
	exitUrl: string;
	 
	mcp?: {
		url: string;
		 
		status: 'ready' | 'adapter' | 'passwords' | 'pro';
		profileUrl: string;
		statusUrl: string;
		 
		upgradeUrl?: string;
	};
	 
	ai?: AiConfig;
	 
	shapes?: { name: string; label: string; svg: string }[];
	 
	returnTo?: string | null;
	restRoot: string;
	nonce: string;
	 
	level?: Level;
	 
	abilities?: string[];
	 
	lockedBy?: import( './presence' ).PresenceEditor | null;
	 
	template?: {
		id: number;
		type: string;
		typeLabel: string;
		 
		inPage?: boolean;
		conditions: TemplateConditions;
		titles: Record< number, string >;
		 
		termNames?: Record< string, string >;
		 
		popup?: import( './document/popup' ).PopupSettings | null;
		postTypes: { name: string; label: string }[];
		 
		shop?: boolean;
		roles?: ConditionChoices[ 'roles' ];
		pageTemplates?: ConditionChoices[ 'pageTemplates' ];
	} | null;
	 
	siteParts?: {
		postTypes: { name: string; label: string }[];
		shop: boolean;
		roles?: ConditionChoices[ 'roles' ];
		pageTemplates?: ConditionChoices[ 'pageTemplates' ];
	} | null;
	 
	popups?: { id: number; title: string }[];
	 
	queryTypes?: import( './inspector/query' ).QueryType[];
	 
	plugins?: Record< string, boolean >;
	 
	conditions?: ElementConditionChoices;
	 
	loops?: import( './loops/loopsConfig' ).LoopsConfig;
	 
	dynamic?: import( './inspector/dynamic' ).DynamicConfig;
	 
	notes?: { open: string };
	 
	block?: { usage: number } | null;
	 
	pageLayout?: {
		value: string;
		options: { value: string; label: string }[];
		restPath: string;
		 
		themeHidesTitle?: boolean;
	} | null;
	 
	pages?: PageTemplate[];
	 
	cloudPages?: CloudPageTemplate[];
	 
	userPages?: UserPage[];
	 
	welcome?: boolean;
	 
	canSites?: boolean;
	 
	switcher?: {
		menu: SwitchPage[];
		all: SwitchPage[];
		total: number;
		 
		kind?: 'page' | 'post' | 'template';
	} | null;
	 
	kits?: StyleKit[];
	 
	fonts?: { family: string; category: string }[];
	 
	fontsUrl?: string | null;
	 
	customFonts?: import( './design/fonts' ).CustomFont[];
	 
	elementor?: import( './document/elementorInfo' ).ElementorInfo | null;
	 
	forms?: {
		canManage: boolean;
		settingsUrl: string;
		submissionsUrl: string;
		 
		captchas?: Record< string, string > | [];
		 
		defaultCaptcha?: string;
		 
		antispamUrl?: string;
	};
	 
	seo?: import( './seo/types' ).SeoEditorConfig;
	



	pixels?: import( './pixels/types' ).PixelEditorConfig | null;
	 
	pixelsOn?: boolean;
	 
	ab?: import( './ab/types' ).AbEditorConfig;
	 
	translate?:
		import( './translate/editor/types' ).TranslateEditorConfig | null;
	





	placeholders?: Record< string, string >;
	



	placeholderValues?: Record< string, string >;
	 
	email?: import( './email/mode' ).EmailModeConfig;
	 
	bqvideo?: BqVideoEditorConfig | null;
	 
	mode?: EditorMode;
	




	widgets?: string[];
	





	hostWidgets?: import( './host/hostWidgets' ).HostWidget[];
	 
	features?: EditorFeature[];
}

 
export type EditorMode = 'email' | 'page' | 'article' | 'form';






export const FEATURE_FIELDS = {
	seo: [ 'seo' ],
	pixels: [ 'pixels' ],
	ab: [ 'ab' ],
	translate: [ 'translate' ],
	stats: [ 'stats' ],
	notes: [ 'notes' ],
	ai: [ 'ai' ],
	mcp: [ 'mcp' ],
	loops: [ 'loops' ],
	dynamic: [ 'dynamic' ],
	popups: [ 'popups' ],
	siteParts: [ 'siteParts' ],
	sites: [ 'canSites' ],
	stockImages: [ 'stockImages' ],
	iconify: [ 'iconify' ],
	fontAwesomePro: [ 'fontAwesomePro' ],
	bqvideo: [ 'bqvideo' ],
	elementor: [ 'elementor' ],
} as const satisfies Record< string, readonly ( keyof EditorConfig )[] >;

export type EditorFeature = keyof typeof FEATURE_FIELDS;

 
let mounted: EditorConfig | undefined;

 
export function setEditorConfig( config: EditorConfig | undefined ): void {
	mounted = config;
}






export type { ProFeature } from './proFeatures';
export {
	FREE_BACKGROUND,
	FREE_ENTRANCE,
	FREE_HOVER,
	PLUS_FEATURES,
} from './proFeatures';






export type ProLocks = Pick< EditorConfig, 'proLocked' | 'proTexts' > & {
	upgradeUrl?: string;
};

 
export interface LockedWidget {
	name: string;
	title: string;
	description?: string;
	category: string;
	icon?: string;
	plan: 'pro' | 'plus';
	 
	feature?: ProFeature;
}







export function proLocked(
	feature: ProFeature,
	config: Pick< EditorConfig, 'proLocked' > | undefined = editorConfig()
): boolean {
	return config?.proLocked?.includes( feature ) ?? false;
}







export function proText(
	feature: ProFeature,
	config: Pick< EditorConfig, 'proTexts' > | undefined = editorConfig()
): string {
	return config?.proTexts?.[ feature ] ?? '';
}







export function lockedWidget(
	component: string | undefined,
	config: Pick< EditorConfig, 'proWidgets' > | undefined = editorConfig()
): LockedWidget | undefined {
	if ( ! component ) {
		return undefined;
	}
	const name = component.replace( /@\d+$/, '' );
	return config?.proWidgets?.find( ( widget ) => widget.name === name );
}









export function emailLocked(
	config:
		| Pick< EditorConfig, 'proLocked' | 'mode' | 'email' >
		| undefined = editorConfig()
): boolean {
	return (
		editorMode( config ) === 'email' && proLocked( 'email_editor', config )
	);
}






export function codeLocked(
	config: Pick< EditorConfig, 'codeLocked' > | undefined = editorConfig()
): boolean {
	return config?.codeLocked === true;
}





export function editorConfig(): EditorConfig | undefined {
	if ( mounted ) {
		return mounted;
	}
	return typeof window === 'undefined' ? undefined : window.blubiqEditor;
}

 
export function editorMode(
	config: Pick< EditorConfig, 'mode' | 'email' > | undefined = editorConfig()
): EditorMode {
	return config?.mode ?? ( config?.email ? 'email' : 'page' );
}







export function canIdentity(
	config:
		| Pick< EditorConfig, 'canIdentity' | 'canImport' >
		| undefined = editorConfig()
): boolean {
	return !! ( config?.canIdentity ?? config?.canImport );
}

 
export function hasFeature(
	feature: EditorFeature,
	config: Pick< EditorConfig, 'features' > | undefined = editorConfig()
): boolean {
	return ! config?.features || config.features.includes( feature );
}

 
export function withFeatures( config: EditorConfig ): EditorConfig {
	if ( ! config.features ) {
		return config;
	}
	const result: Record< string, unknown > = { ...config };
	for ( const [ feature, fields ] of Object.entries( FEATURE_FIELDS ) ) {
		if ( ! hasFeature( feature as EditorFeature, config ) ) {
			for ( const field of fields ) {
				delete result[ field ];
			}
		}
	}
	return result as unknown as EditorConfig;
}








export function withoutFeatures(
	config: EditorConfig,
	off: EditorFeature[]
): EditorConfig {
	const on = (
		config.features ?? ( Object.keys( FEATURE_FIELDS ) as EditorFeature[] )
	).filter( ( feature ) => ! off.includes( feature ) );
	return off.length ? { ...config, features: on } : config;
}







export function widgetOffered(
	key: string,
	config:
		| Pick< EditorConfig, 'widgets' | 'widgetsOff' | 'mode' | 'email' >
		| undefined = editorConfig()
): boolean {
	if ( ! modeAllows( editorMode( config ), key ) ) {
		return false;
	}
	if ( config?.widgetsOff?.includes( key ) ) {
		return false;
	}
	return ! config?.widgets || config.widgets.includes( key );
}

 
export interface BqVideoEditorConfig {
	 
	libraryUrl: string;
	 
	rest: string;
	 
	skins?: { slug: string; name: string }[];
}

declare global {
	interface Window {
		blubiqEditor?: EditorConfig;
	}
}








export function getConfig( source?: Window ): EditorConfig {
	const config = source ? source.blubiqEditor : editorConfig();
	if ( ! config || ! config.postId ) {
		throw new Error( 'blubiq: configurazione dell’editor mancante.' );
	}
	return config;
}








import data from '../../schema/pro-features.json';

 
export interface ProFeatureData {
	 
	plan: string;
	 
	area: string;
	 
	module: string | null;
	 
	label: string;
	 
	also?: Record< string, string >;
}

 
export interface ProFeaturesFile {
	version: number;
	plans: string[];
	planNames: Record< string, string >;
	areas: string[];
	features: Record< string, ProFeatureData >;
	widgets: {
		plans: Record< string, string >;
		html: string;
		email: { feature: string; global: boolean; components: string[] };
		gallery: { component: string; prop: string; feature: string };
	};
	free: {
		entrance: string[];
		hover: string[];
		motion: string[];
		background: string[];
	};
	paidEffects: string[];
	texts: { available: string };
}

export const PRO_FEATURES_FILE: ProFeaturesFile = data;






export const PRO_FEATURE_KEYS = [
	'code_components',
	'builder_migration',
	'pro_widgets',
	'shop',
	'custom_code',
	'interactions',
	'advanced_effects',
	'theme_builder',
	'dynamic_data',
	'advanced_forms',
	'pixels',
	'pixels_server',
	'chat_live',
	'chat_assistant',
	'cache_speed',
	'cache_advanced',
	'seo_redirects',
	'seo_analysis',
	'seo_internal_links',
	'seo_speed',
	'seo_ai',
	'seo_schema',
	'seo_shop',
	'seo_console',
	'seo_indexnow',
	'seo_geo',
	'seo_short_links',
	'seo_locations',
	'seo_report',
	'stats_pro',
	'stats_heatmap',
	'stats_returning',
	'ab_tests',
	'stats_export',
	'translate',
	'translate_languages',
	'translate_machine',
	'translate_domains',
	'translate_team',
	'booking',
	'legal_consents',
	'email_editor',
	'email_review',
	'email_ab',
	'shop_currencies',
	'shop_invoices',
	'shop_invoices_sdi',
	'shop_invoices_pa',
	'captcha_friendly',
] as const;

 
export type ProFeature = ( typeof PRO_FEATURE_KEYS )[ number ];

 
export const PLUS_FEATURES = PRO_FEATURE_KEYS.filter(
	( key ) => PRO_FEATURES_FILE.features[ key ]?.plan === 'plus'
) as ProFeature[];

 
export const FREE_ENTRANCE: string[] = PRO_FEATURES_FILE.free.entrance;

 
export const FREE_HOVER: string[] = PRO_FEATURES_FILE.free.hover;

 
export const FREE_BACKGROUND: string[] = PRO_FEATURES_FILE.free.background;







export function proPlanName( feature: string ): string {
	const plan = PRO_FEATURES_FILE.features[ feature ]?.plan ?? 'pro';
	return PRO_FEATURES_FILE.planNames[ plan ] ?? plan;
}

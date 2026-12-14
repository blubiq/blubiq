



import { __, _x } from '../i18n';
import type { SeoCategory, SeoLevel } from './types';

export const categoryLabel = ( category: SeoCategory | string ): string =>
	( {
		seo: __( 'Keyword, title and links', 'blubiq' ),
		testo: __( 'Text', 'blubiq' ),
		struttura: __( 'Structure', 'blubiq' ),
		immagini: __( 'Images', 'blubiq' ),
		tecnica: __( 'Technical', 'blubiq' ),
		geo: __( 'AI search engines (GEO and AEO)', 'blubiq' ),
		annunci: __( 'Ads (SEM)', 'blubiq' ),
	} )[ category ] ?? category;

 
export const levelLabel = ( level: SeoLevel ): string =>
	( {
		error: _x( 'To fix', 'errors in content checks', 'blubiq' ),
		warning: __( 'Needs improvement', 'blubiq' ),
		tip: __( 'Tip', 'blubiq' ),
	} )[ level ];

 
export const levelIcon = ( level: SeoLevel ): string =>
	( {
		error: 'seo-error',
		warning: 'seo-warning',
		tip: 'seo-tip',
	} )[ level ];

export const pageTypeOptions = () => [
	{ value: 'home', label: __( 'Homepage', 'blubiq' ) },
	{ value: 'service', label: __( 'Service', 'blubiq' ) },
	{ value: 'about', label: __( 'About us', 'blubiq' ) },
	{ value: 'contact', label: __( 'Contacts', 'blubiq' ) },
	{
		value: 'landing',
		label: _x( 'Landing page', 'traffic label, entry page type', 'blubiq' ),
	},
	{ value: 'article', label: __( 'Article', 'blubiq' ) },
	{ value: 'product', label: __( 'Product', 'blubiq' ) },
	{ value: 'other', label: __( 'Generic', 'blubiq' ) },
];

export const schemaTypeOptions = () => [
	{ value: 'WebPage', label: __( 'Page (WebPage)', 'blubiq' ) },
	{
		value: 'AboutPage',
		label: __( 'About us (AboutPage)', 'blubiq' ),
	},
	{
		value: 'ContactPage',
		label: __( 'Contact (ContactPage)', 'blubiq' ),
	},
	{
		value: 'FAQPage',
		label: __( 'Frequently asked questions (FAQPage)', 'blubiq' ),
	},
	{
		value: 'CollectionPage',
		label: __( 'Collection (CollectionPage)', 'blubiq' ),
	},
	{
		value: 'ItemPage',
		label: __( 'Item page (ItemPage)', 'blubiq' ),
	},
	{
		value: 'ProfilePage',
		label: __( 'Profile (ProfilePage)', 'blubiq' ),
	},
	{
		value: 'CheckoutPage',
		label: __( 'Checkout (CheckoutPage)', 'blubiq' ),
	},
	{
		value: 'SearchResultsPage',
		label: __( 'Search results (SearchResultsPage)', 'blubiq' ),
	},
	{
		value: 'QAPage',
		label: __( 'Questions and answers (QAPage)', 'blubiq' ),
	},
	{
		value: 'MedicalWebPage',
		label: __( 'Medical page (MedicalWebPage)', 'blubiq' ),
	},
	{
		value: 'RealEstateListing',
		label: __( 'Real estate listing (RealEstateListing)', 'blubiq' ),
	},
];

 
export const articleTypeOptions = () => [
	{ value: 'Article', label: __( 'Article (Article)', 'blubiq' ) },
	{
		value: 'BlogPosting',
		label: __( 'Blog post (BlogPosting)', 'blubiq' ),
	},
	{
		value: 'NewsArticle',
		label: __( 'News (NewsArticle)', 'blubiq' ),
	},
	{
		value: 'TechArticle',
		label: __( 'Technical article (TechArticle)', 'blubiq' ),
	},
	{
		value: 'ScholarlyArticle',
		label: __( 'Scholarly article (ScholarlyArticle)', 'blubiq' ),
	},
	{ value: 'Report', label: __( 'Report (Report)', 'blubiq' ) },
	{
		value: 'SatiricalArticle',
		label: __( 'Satire (SatiricalArticle)', 'blubiq' ),
	},
	{
		value: 'AdvertiserContentArticle',
		label: __( 'Sponsored content (AdvertiserContentArticle)', 'blubiq' ),
	},
	{
		value: 'SocialMediaPosting',
		label: __( 'Social post (SocialMediaPosting)', 'blubiq' ),
	},
];

 
export const SECTION_KINDS = [
	'hero',
	'features',
	'process',
	'faq',
	'team',
	'testimonials',
	'contact',
	'cta',
	'about',
	'stats',
	'pricing',
	'gallery',
	'logos',
	'form',
	'key-points',
	'author',
	'sources',
	'definition',
	'comparison',
	'breadcrumbs',
	'blog',
	'shop',
	'content',
] as const;

export const sectionKindLabel = ( kind: string ): string =>
	( {
		hero: __( 'Hero', 'blubiq' ),
		features: __( 'Benefits and services', 'blubiq' ),
		process: __( 'How it works', 'blubiq' ),
		faq: __( 'FAQ', 'blubiq' ),
		team: __( 'Team', 'blubiq' ),
		testimonials: __( 'Testimonials', 'blubiq' ),
		contact: __( 'Contacts', 'blubiq' ),
		cta: __( 'Call to action', 'blubiq' ),
		about: __( 'About us', 'blubiq' ),
		stats: __( 'Numbers', 'blubiq' ),
		pricing: __( 'Pricing', 'blubiq' ),
		gallery: __( 'Gallery', 'blubiq' ),
		logos: __( 'Logos', 'blubiq' ),
		form: __( 'Form', 'blubiq' ),
		'key-points': __( 'Key points', 'blubiq' ),
		author: __( 'Author', 'blubiq' ),
		sources: _x(
			'Sources',
			'reports and labels, sources of info',
			'blubiq'
		),
		definition: __( 'Definition', 'blubiq' ),
		comparison: __( 'Comparison', 'blubiq' ),
		breadcrumbs: __( 'Breadcrumbs', 'blubiq' ),
		blog: __( 'Blog', 'blubiq' ),
		shop: __( 'Shop', 'blubiq' ),
		content: __( 'Content', 'blubiq' ),
	} )[ kind ] ?? kind;

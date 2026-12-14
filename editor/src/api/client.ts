




import apiFetch from '@wordpress/api-fetch';
import { pageMetaSaved } from './pageMetaEvents';
import { request } from './wordpress/request';
import { viewAsQuery } from '../canvas/viewAs';
import type {
	Api,
	EmailCatalogEntry,
	EmailSendResult,
	GlobalBlockSummary,
	PageEffects,
	PageMeta,
} from './types';
import { editorConfig } from '../config';
import { wpAbApi } from './wordpress/ab';
import { wpFontsApi } from './wordpress/fonts';
import { wpIconsApi } from './wordpress/icons';
import { wpMediaApi } from './wordpress/media';
import { wpSiteApi } from './wordpress/site';
import { wpStockImagesApi } from './wordpress/stockImages';
import { wpStatsApi } from './wordpress/stats';
import { wpNotesApi } from './wordpress/notes';
import { wpPixelsApi } from './wordpress/pixels';
import {
	wpBqVideoApi,
	wpCommerceApi,
	wpContentApi,
	wpImportsApi,
	wpLegalApi,
	wpSitesApi,
	wpTemplatesApi,
} from './wordpress/plugin';
import { wpTranslateApi } from './wordpress/translate';
import { wpSeoApi } from './wordpress/seo';

 
export { request };

interface WpBlock {
	id: number;
	title: { raw?: string; rendered?: string };
	status: string;
}

interface RawPageMeta {
	slug?: string;
	status?: string;
	link?: string;
	permalink_template?: string;
	featured_media?: number;
	excerpt?: { raw?: string };
	menu_order?: number;
	comment_status?: string;
	categories?: number[];
	tags?: number[];
	meta?: {
		_blubiq_title?: string;
		_blubiq_effects?: PageEffects | unknown[];
		
		_blubiq_members_only?: boolean;
	};
}

 
const PAGE_FIELDS =
	'slug,status,link,permalink_template,featured_media,excerpt,menu_order,comment_status,categories,tags,meta';

 
const termIds = ( value: unknown ): number[] | null =>
	Array.isArray( value )
		? value.filter( ( id ): id is number => Number.isInteger( id ) )
		: null;

 
async function pageMeta( raw: RawPageMeta ): Promise< PageMeta > {
	const featuredMedia = raw.featured_media ?? 0;
	let featuredUrl = '';
	if ( featuredMedia ) {
		try {
			const media = await apiFetch< { source_url?: string } >( {
				path: `/wp/v2/media/${ featuredMedia }?_fields=source_url`,
			} );
			featuredUrl = media.source_url ?? '';
		} catch {
			featuredUrl = '';
		}
	}
	const title = raw.meta?._blubiq_title;
	const effects = raw.meta?._blubiq_effects;
	const membersOnly = raw.meta?._blubiq_members_only;
	return {
		slug: raw.slug ?? '',
		status: raw.status ?? '',
		link: raw.link ?? '',
		permalinkTemplate: raw.permalink_template ?? '',
		featuredMedia,
		featuredUrl,
		excerpt: raw.excerpt ? ( raw.excerpt.raw ?? '' ) : null,
		menuOrder: typeof raw.menu_order === 'number' ? raw.menu_order : null,
		commentStatus:
			raw.comment_status === 'open' || raw.comment_status === 'closed'
				? raw.comment_status
				: null,
		titleChoice: title === 'show' || title === 'hide' ? title : '',
		
		effects:
			effects && ! Array.isArray( effects )
				? ( effects as PageEffects )
				: {},
		
		membersOnly: typeof membersOnly === 'boolean' ? membersOnly : null,
		
		categories: termIds( raw.categories ),
		tags: termIds( raw.tags ),
	};
}

 
const globalBlock = ( block: WpBlock ): GlobalBlockSummary => ( {
	id: block.id,
	title: block.title.raw ?? block.title.rendered ?? '',
	status: block.status,
} );








export function createApi( restRoot: string, nonce: string ): Api {
	apiFetch.use( apiFetch.createRootURLMiddleware( restRoot ) );
	apiFetch.use( apiFetch.createNonceMiddleware( nonce ) );
	return wordpressApi();
}

 
export function wordpressApi(): Api {
	return {
		getDocument: ( postId ) => request( `/documents/${ postId }` ),
		applyOperations: ( postId, baseVersion, operations, label ) =>
			request( `/documents/${ postId }/operations`, {
				method: 'POST',
				data: { baseVersion, operations, label, source: 'editor' },
			} ),
		
		
		renderNodes: ( postId, nodeIds, options ) =>
			request(
				`/documents/${ postId }/render${ viewAsQuery(
					options?.viewAs ?? ''
				) }`,
				{
					method: 'POST',
					data: { nodeIds },
				}
			),
		publish: ( postId ) =>
			request( `/documents/${ postId }/publish`, { method: 'POST' } ),
		duplicate: ( postId ) =>
			request( `/documents/${ postId }/duplicate`, { method: 'POST' } ),
		convertElementor: ( postId, applyKit, mode = 'draft' ) =>
			request( '/migration/elementor', {
				method: 'POST',
				
				data: {
					ids: [ postId ],
					applyKit,
					mode,
					confirm: mode === 'replace',
				},
			} ),
		replaceElementor: ( sourceId ) =>
			request( `/migration/elementor/${ sourceId }/replace`, {
				method: 'POST',
			} ),
		renderNode: ( node ) =>
			request( '/render', {
				method: 'POST',
				
				data: {
					node,
					...( editorConfig()?.email
						? { postId: editorConfig()?.postId }
						: {} ),
				},
			} ),
		listSections: () => request( '/sections' ),
		getSection: ( name ) => request( `/sections/${ name }` ),
		importSections: ( sections, page ) =>
			request( '/sections/import', {
				method: 'POST',
				data: { sections, ...( page ? { page } : {} ) },
			} ),
		libraryStatus: () => request( '/library' ),
		refreshLibrary: ( force = false ) =>
			request( '/library/refresh', {
				method: 'POST',
				data: { force },
			} ),
		setLibraryConsent: ( on ) =>
			request( '/library/consent', { method: 'POST', data: { on } } ),
		saveShared: ( data ) =>
			request( '/library/shared', { method: 'POST', data } ),
		updateShared: ( id, fields ) =>
			request( `/library/shared/${ encodeURIComponent( id ) }`, {
				method: 'PATCH',
				data: fields,
			} ),
		deleteShared: ( id ) =>
			request( `/library/shared/${ encodeURIComponent( id ) }`, {
				method: 'DELETE',
			} ),
		listComponents: () => request( '/components' ),
		getComponent: ( key ) => {
			const [ name, version ] = key.split( '@' );
			return request(
				`/components/${ name }${ version ? `?version=${ version }` : '' }`
			);
		},
		saveComponent: ( definition, create ) =>
			create
				? request( '/components', { method: 'POST', data: definition } )
				: request( `/components/${ definition.name }`, {
						method: 'PUT',
						data: definition,
					} ),
		listIntegrations: () => request( '/integrations' ),
		updateTemplate: ( id, data ) =>
			request( `/templates/${ id }`, { method: 'PUT', data } ),
		listGlobalBlocks: () =>
			apiFetch< WpBlock[] >( {
				
				path: '/wp/v2/blubiq-blocks?per_page=100&status=publish,draft,pending,private,future&_fields=id,title,status&context=edit',
			} ).then( ( blocks ) => blocks.map( globalBlock ) ),
		getGlobalBlock: ( id ) =>
			apiFetch< WpBlock >( {
				path: `/wp/v2/blubiq-blocks/${ id }?_fields=id,title,status&context=edit`,
			} ).then( globalBlock ),
		createGlobalBlock: ( title ) =>
			apiFetch< WpBlock >( {
				path: '/wp/v2/blubiq-blocks',
				method: 'POST',
				data: { title, status: 'publish' },
			} ).then( globalBlock ),
		deleteGlobalBlock: ( id ) =>
			apiFetch( {
				path: `/wp/v2/blubiq-blocks/${ id }?force=true`,
				method: 'DELETE',
			} ),
		setPageTemplate: ( restPath, template ) =>
			apiFetch( { path: restPath, method: 'POST', data: { template } } ),
		
		savePostTitle: ( restPath, title ) =>
			apiFetch< { title?: { raw?: string } } >( {
				path: restPath,
				method: 'POST',
				data: { title },
			} ).then( ( post ) => post.title?.raw ?? title ),
		getPageMeta: ( restPath ) =>
			apiFetch< RawPageMeta >( {
				path: `${ restPath }?context=edit&_fields=${ PAGE_FIELDS }`,
			} ).then( pageMeta ),
		savePageMeta: ( restPath, fields ) =>
			apiFetch< RawPageMeta >( {
				path: `${ restPath }?context=edit&_fields=${ PAGE_FIELDS }`,
				method: 'POST',
				data: {
					...( fields.slug !== undefined && { slug: fields.slug } ),
					...( fields.featuredMedia !== undefined && {
						featured_media: fields.featuredMedia,
					} ),
					...( fields.excerpt !== undefined && {
						excerpt: fields.excerpt,
					} ),
					...( fields.menuOrder !== undefined && {
						menu_order: fields.menuOrder,
					} ),
					...( fields.commentStatus !== undefined && {
						comment_status: fields.commentStatus,
					} ),
					...( fields.categories !== undefined && {
						categories: fields.categories,
					} ),
					...( fields.tags !== undefined && { tags: fields.tags } ),
					
					...( ( fields.titleChoice !== undefined ||
						fields.effects !== undefined ||
						fields.membersOnly !== undefined ) && {
						meta: {
							...( fields.titleChoice !== undefined && {
								_blubiq_title: fields.titleChoice,
							} ),
							...( fields.effects !== undefined && {
								_blubiq_effects: fields.effects,
							} ),
							...( fields.membersOnly !== undefined && {
								_blubiq_members_only: fields.membersOnly,
							} ),
						},
					} ),
				},
			} )
				.then( pageMeta )
				.then( ( meta ) => {
					
					pageMetaSaved( restPath, meta );
					return meta;
				} ),
		searchContent: ( query ) =>
			apiFetch( {
				path: `/wp/v2/search?type=post&per_page=10&search=${ encodeURIComponent(
					query
				) }`,
			} ),
		integrationLists: ( id ) => request( `/integrations/${ id }/lists` ),
		integrationFields: ( id, list ) =>
			request(
				`/integrations/${ id }/fields${
					list ? `?list=${ encodeURIComponent( list ) }` : ''
				}`
			),
		previewComponent: ( definition, props ) =>
			request( '/components/preview', {
				method: 'POST',
				data: { definition, props },
			} ),
		getTokens: () => request( '/tokens' ),
		listMenus: () => request( '/menus' ),
		listRevisions: ( postId ) =>
			request( `/documents/${ postId }/revisions` ),
		getRevision: ( postId, id ) =>
			request( `/documents/${ postId }/revisions/${ id }` ),
		deleteRevisions: ( postId, ids ) =>
			request( `/documents/${ postId }/revisions/delete`, {
				method: 'POST',
				data: { ids },
			} ),
		saveTokens: ( tokens ) =>
			request( '/tokens', { method: 'PUT', data: { tokens } } ),
		discardDraft: ( postId ) =>
			request( `/documents/${ postId }/discard`, { method: 'POST' } ),
		restoreRevision: ( postId, id ) =>
			request( `/documents/${ postId }/revisions/${ id }/restore`, {
				method: 'POST',
			} ),
		checkpoint: ( postId, manual ) =>
			request( `/documents/${ postId }/checkpoint`, {
				method: 'POST',
				data: { manual },
			} ),
		saveEmailFields: ( postId, fields ) =>
			request( `/email-templates/${ postId }`, {
				method: 'PUT',
				data: fields,
			} ),
		reviewEmail: ( postId, subject ) =>
			request( `/email-templates/${ postId }/review`, {
				method: 'POST',
				data: { subject },
			} ),
		reviewEmailAi: ( postId, subject ) =>
			request( `/email-templates/${ postId }/review/ai`, {
				method: 'POST',
				data: { subject },
			} ),
		emailCatalog: async () =>
			(
				await request< {
					catalog: Record< string, EmailCatalogEntry >;
				} >( '/email-templates' )
			).catalog,
		previewEmail: ( postId, email ) =>
			request( '/email-templates/preview', {
				method: 'POST',
				data: { id: postId, email },
			} ),
		sendTestEmail: async ( postId, to, email ) =>
			(
				await request< { results: EmailSendResult[] } >(
					`/email-templates/${ postId }/test`,
					{ method: 'POST', data: { to, email, draft: true } }
				)
			).results,
		seo: wpSeoApi,
		pixels: wpPixelsApi,
		media: wpMediaApi,
		stats: wpStatsApi,
		ab: wpAbApi,
		notes: wpNotesApi,
		translate: wpTranslateApi,
		icons: wpIconsApi,
		fonts: wpFontsApi,
		stockImages: wpStockImagesApi,
		site: wpSiteApi,
		templates: wpTemplatesApi,
		sites: wpSitesApi,
		imports: wpImportsApi,
		commerce: wpCommerceApi,
		content: wpContentApi,
		bqvideo: wpBqVideoApi,
		legal: wpLegalApi,
	};
}

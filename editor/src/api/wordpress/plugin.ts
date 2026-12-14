





import apiFetch from '@wordpress/api-fetch';
import { request } from './request';
import type { DocumentId } from '../types';
import type { FoundProduct } from '../../inspector/product';
import type { RawReport } from '../../library/importFile';
import type { SiteInstall, SiteSummary } from '../../library/sites';
import type { SiteArea, TemplateDescription } from '../../templates/siteParts';
import type { TemplateConditions } from '../../config';
import {
	PAGE_TEMPLATE,
	type SavedPageTemplate,
} from '../../templates/pageTemplates';
import { productNamePath, productSearchPath } from '../../inspector/product';
import { videoPath, videosPath } from '../../inspector/bqvideo';

 
export interface NamedItem {
	id: number;
	name: string;
}

 
export interface LegalText {
	title: string;
	generated?: string;
	custom?: string | null;
}

const legalPath = ( doc: string ) =>
	`/blubiq/v1/privacy/documents/${ encodeURIComponent( doc ) }`;

export const wpTemplatesApi = {
	 
	saveFromPage: ( postId: DocumentId, title: string ) =>
		request< SavedPageTemplate >( '/templates', {
			method: 'POST',
			data: {
				type: PAGE_TEMPLATE,
				title,
				fromPost: postId,
				publish: true,
			},
		} ),
	 
	createSitePart: ( data: {
		area: SiteArea;
		title: string;
		postId: DocumentId;
		nodeId: string;
		conditions: TemplateConditions;
	} ) =>
		apiFetch< TemplateDescription >( {
			path: '/blubiq/v1/templates',
			method: 'POST',
			data: {
				type: data.area,
				title: data.title,
				fromPage: { postId: data.postId, nodeId: data.nodeId },
				conditions: data.conditions,
				publish: true,
			},
		} ),
	get: ( id: number ) =>
		apiFetch< TemplateDescription >( {
			path: `/blubiq/v1/templates/${ id }`,
		} ),
	 
	authors: ( query: { search?: string; ids?: number[] } ) =>
		apiFetch< NamedItem[] >( {
			path: query.ids
				? `/wp/v2/users?who=authors&include=${ query.ids.join(
						','
					) }&per_page=100&_fields=id,name`
				: `/wp/v2/users?who=authors&per_page=8&_fields=id,name&search=${ encodeURIComponent(
						query.search ?? ''
					) }`,
		} ),
};

export const wpSitesApi = {
	list: () => apiFetch< SiteSummary[] >( { path: '/blubiq/v1/sites' } ),
	 
	install: ( name: string, applyKit: boolean ) =>
		apiFetch< SiteInstall >( {
			path: '/blubiq/v1/sites/install',
			method: 'POST',
			data: { name, applyKit },
		} ),
};

export const wpImportsApi = {
	 
	importPackage: ( pkg: unknown ) =>
		request< RawReport >( '/import', {
			method: 'POST',
			data: { package: pkg, downloadMedia: true, applyTokens: false },
		} ),
	 
	importElementor: ( file: File ) => {
		const body = new FormData();
		body.append( 'package', file, file.name );
		return request< RawReport >( '/migration/elementor/import', {
			method: 'POST',
			body,
		} );
	},
};

export const wpCommerceApi = {
	 
	searchProducts: async ( search: string ) => {
		const path = productSearchPath( search );
		return path
			? ( await apiFetch< { items: FoundProduct[] } >( { path } ) ).items
			: [];
	},
	 
	product: async ( id: number ) =>
		(
			await apiFetch< { items: FoundProduct[] } >( {
				path: productNamePath( id ),
			} )
		).items,
	 
	sampleProductId: async () =>
		(
			await apiFetch< { items: { id: number }[] } >( {
				path: '/blubiq/v1/commerce/products?count=1',
			} )
		).items[ 0 ]?.id ?? null,
};

export const wpContentApi = {
	 
	terms: ( restBase: string, query: { search?: string; ids?: number[] } ) =>
		apiFetch< NamedItem[] >( {
			path: query.ids
				? `/wp/v2/${ restBase }?include=${ query.ids.join(
						','
					) }&per_page=${ query.ids.length }&_fields=id,name`
				: `/wp/v2/${ restBase }?search=${ encodeURIComponent(
						query.search ?? ''
					) }&per_page=8&orderby=count&order=desc&_fields=id,name`,
		} ),
	



	createTerm: ( restBase: string, name: string ) =>
		apiFetch< NamedItem >( {
			path: `/wp/v2/${ restBase }?_fields=id,name`,
			method: 'POST',
			data: { name },
		} ).catch(
			( error: { code?: string; data?: { term_id?: number } } ) => {
				
				if ( error?.code === 'term_exists' && error.data?.term_id ) {
					return { id: error.data.term_id, name };
				}
				throw error;
			}
		),
};

export const wpBqVideoApi = {
	 
	video: ( rest: string, id: number ) =>
		apiFetch< unknown >( { path: videoPath( rest, id ) } ),
	 
	videos: ( rest: string, search: string ) =>
		apiFetch< unknown >( { path: videosPath( rest, search ) } ),
};

export const wpLegalApi = {
	text: ( doc: string ) =>
		apiFetch< LegalText >( { path: legalPath( doc ) } ),
	saveText: ( doc: string, html: string ) =>
		apiFetch( {
			path: `${ legalPath( doc ) }/custom`,
			method: 'POST',
			data: { html },
		} ),
	 
	resetText: ( doc: string ) =>
		apiFetch( { path: `${ legalPath( doc ) }/custom`, method: 'DELETE' } ),
};







export type TemplatesApi = Pick< typeof wpTemplatesApi, 'saveFromPage' > &
	Partial< Omit< typeof wpTemplatesApi, 'saveFromPage' > >;
 
export type SitesApi = typeof wpSitesApi;
 
export type ImportsApi = typeof wpImportsApi;
 
export type CommerceApi = typeof wpCommerceApi;





export type ContentApi = Pick< typeof wpContentApi, 'terms' > &
	Partial< Pick< typeof wpContentApi, 'createTerm' > >;
 
export type BqVideoApi = typeof wpBqVideoApi;
 
export type LegalApi = typeof wpLegalApi;

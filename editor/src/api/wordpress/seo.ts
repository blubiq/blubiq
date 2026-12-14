



import { request } from './request';
import type {
	SearchConsoleInspection,
	SearchConsoleSitemap,
	SearchConsoleStatus,
	SearchPerformance,
	SeoAnalysis,
	SeoDocument,
	SeoEntity,
	SeoPreview,
	SpeedPanel,
	SpeedResult,
	SpeedStrategy,
} from '../../seo/types';
import type { DocumentId } from '../types';

export const wpSeoApi = {
	 
	get: ( postId: DocumentId ) =>
		request< SeoDocument >( `/documents/${ postId }/seo` ),
	 
	save: ( postId: DocumentId, fields: Record< string, unknown > ) =>
		request< SeoDocument >( `/documents/${ postId }/seo`, {
			method: 'POST',
			data: { fields },
		} ),
	 
	preview: (
		postId: DocumentId,
		fields: Record< string, unknown >,
		signal?: AbortSignal
	) =>
		request< { preview: SeoPreview } >(
			`/documents/${ postId }/seo/preview`,
			{ method: 'POST', data: { fields }, signal }
		),
	 
	 
	settings: () =>
		request< { settings: Record< string, unknown > } >( '/seo/settings' ),
	saveSettings: (
		settings: { entity?: SeoEntity } & Record< string, unknown >
	) =>
		request< { settings: Record< string, unknown > } >( '/seo/settings', {
			method: 'POST',
			data: { settings },
		} ),
};








export interface SeoProMethods {
	 
	analyze: (
		postId: DocumentId,
		signal?: AbortSignal
	) => Promise< SeoAnalysis >;
	



	suggest: (
		postId: DocumentId,
		field: 'title' | 'description' | 'alt',
		imageId?: number
	) => Promise< { suggestions: string[] } >;
	 
	speed: ( postId: DocumentId ) => Promise< SpeedPanel >;
	 
	runSpeed: (
		postId: DocumentId,
		strategy: SpeedStrategy,
		draft: boolean
	) => Promise< SpeedPanel & { result: SpeedResult } >;
	 
	gscStatus: () => Promise< SearchConsoleStatus >;
	 
	gscConnect: (
		returnTo: string,
		popup: boolean
	) => Promise< { url: string } >;
	 
	gscAddSite: () => Promise< SearchConsoleStatus >;
	gscSitemaps: () => Promise< { sitemaps: SearchConsoleSitemap[] } >;
	 
	gscSubmitSitemap: () => Promise< { sitemaps: SearchConsoleSitemap[] } >;
	 
	gscInspection: ( postId: DocumentId ) => Promise< {
		inspection: SearchConsoleInspection | null;
		performance?: SearchPerformance | null;
	} >;
	 
	gscPerformance: (
		postId: DocumentId
	) => Promise< { performance: SearchPerformance } >;
	 
	gscInspect: (
		postId: DocumentId
	) => Promise< { inspection: SearchConsoleInspection } >;
}





export type SeoApi = typeof wpSeoApi & Partial< SeoProMethods >;






import { area } from '../api/current';
import type { LibraryPlan } from '../api/types';
import { planBadge, type PlanBadge } from './cloudLibrary';
import { editorConfig } from '../config';

 
export interface SiteSummary {
	name: string;
	title: string;
	description: string;
	sector: string;
	tags: string[];
	 
	kit: string;
	 
	pages: { slug: string; title: string }[];
	popup: boolean;
	



	thumbnail: string | null;
	 
	source?: 'local' | 'cloud';
	plan?: LibraryPlan;
	 
	locked?: boolean;
	badge?: PlanBadge | null;
}

 
export interface SiteInstall {
	site: string;
	kit: string | null;
	pages: { id: number; title: string; front: boolean; editorUrl: string }[];
}

let list: Promise< SiteSummary[] > | null = null;

 
export function loadSites(): Promise< SiteSummary[] > {
	if ( ! editorConfig()?.canSites ) {
		return Promise.resolve( [] );
	}
	list ??= Promise.resolve()
		.then( () => area( 'sites' ).list() )
		.catch( () => {
			list = null;
			return [];
		} );
	return list;
}

 
export function siteMatches( site: SiteSummary, query: string ): boolean {
	const q = query.trim().toLowerCase();
	return (
		! q ||
		[
			site.title,
			site.sector,
			site.description,
			...site.tags,
			...site.pages.map( ( page ) => page.title ),
		].some( ( text ) => text.toLowerCase().includes( q ) )
	);
}

 
export const isCloudSite = ( site: SiteSummary ) => site.source === 'cloud';








export function siteThumbnail(
	site: SiteSummary,
	base: string | undefined
): string | null {
	if ( ! site.thumbnail ) {
		return null;
	}
	if ( isCloudSite( site ) ) {
		return site.thumbnail;
	}
	return base ? base + site.thumbnail : null;
}

 
export function siteBadge( site: SiteSummary ): PlanBadge | null {
	if ( ! isCloudSite( site ) ) {
		return null;
	}
	if ( site.badge ) {
		return site.badge;
	}
	return site.plan === 'pro' || site.plan === 'suite'
		? planBadge( site.plan )
		: null;
}

 
export function installSite(
	name: string,
	applyKit: boolean
): Promise< SiteInstall > {
	return area( 'sites' ).install( name, applyKit );
}

 
export function homeUrl( result: SiteInstall ): string | null {
	return (
		( result.pages.find( ( page ) => page.front ) ?? result.pages[ 0 ] )
			?.editorUrl ?? null
	);
}

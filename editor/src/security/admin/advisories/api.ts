



import { request } from '../../../api/client';

 
export type AdvisorySeverity = 'critical' | 'warning' | 'info';

 
export type Relevance = 'affected' | 'check' | 'safe' | 'other';

 
export interface SiteAdvisory {
	id: string;
	type: string;
	name: string;
	version: string;
	active: boolean;
	title: string;
	severity: AdvisorySeverity;
	score: number;
	fixed: string;
	unfixed: boolean;
	url: string;
	refs: string[];
	 
	fix: string;
	 
	summary: string;
	 
	original: string;
}

 
export interface NewsAdvisory {
	id: string;
	tech: string;
	label: string;
	date: string;
	score: number;
	description: string;
	 
	kev: boolean;
	ransomware: boolean;
	relevance: Relevance;
	version: string;
	fixed: string;
	url: string;
	fix: string;
	 
	title: string;
	 
	summary: string;
}

export interface AdvisoriesState {
	 
	checked: number;
	trigger: string;
	stack: { key: string; label: string; version: string }[];
	site: SiteAdvisory[];
	 
	unchecked: number;
	 
	siteEnabled: boolean;
	news: NewsAdvisory[];
	sources: Partial< Record< 'site' | 'nvd' | 'kev', string > >;
	 
	days: number;
}

export const advisoriesApi = {
	get: () => request< AdvisoriesState >( '/security/advisories' ),
	refresh: () =>
		request< AdvisoriesState >( '/security/advisories', {
			method: 'POST',
		} ),
};








export function affectedCount( state: AdvisoriesState ): number {
	const seen = new Set( state.site.flatMap( ( item ) => item.refs ) );
	return (
		state.site.filter( ( item ) => item.severity !== 'info' ).length +
		state.news.filter(
			( item ) => item.relevance === 'affected' && ! seen.has( item.id )
		).length
	);
}





import apiFetch from '@wordpress/api-fetch';
import { query } from '../rest';

 
export interface BulkFields {
	title: string;
	description: string;
	keyphrase: string;
	noindex: boolean;
}

export type BulkField = keyof BulkFields;

 
export interface BulkRow {
	id: number;
	name: string;
	type: string;
	typeLabel: string;
	status: string;
	url: string;
	editUrl: string;
	 
	builder: boolean;
	 
	pending: boolean;
	fields: BulkFields;
	 
	placeholder: { title: string; description: string };
}

export interface BulkList {
	items: BulkRow[];
	total: number;
	page: number;
	perPage: number;
	 
	limited: boolean;
	mode: { mode: string; plugin?: string; pluginName?: string };
	types: Record< string, string >;
}

export interface BulkFilters {
	postType: string;
	status: string;
	search: string;
	missing: string;
	noindex: string;
	page: number;
	perPage: number;
}

export type BulkStatus = 'live' | 'draft' | 'error';

export interface BulkResult {
	id: number;
	status: BulkStatus;
	message: string;
}

export const bulkApi = {
	list: ( filters: BulkFilters ) =>
		apiFetch< BulkList >( {
			path: `/blubiq/v1/seo/bulk${ query( { ...filters } ) }`,
		} ),
	save: ( items: { id: number; fields: Partial< BulkFields > }[] ) =>
		apiFetch< { results: BulkResult[]; items: BulkRow[] } >( {
			path: '/blubiq/v1/seo/bulk',
			method: 'POST',
			data: { items },
		} ),
};

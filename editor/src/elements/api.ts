




import { __ } from '../i18n';
import { request } from '../api/client';

 
export interface ElementsAdminConfig {
	restRoot: string;
	nonce: string;
}

 
export interface ElementAccess {
	mode: 'all' | 'roles' | 'users';
	roles: string[];
	users: number[];
}

 
export interface ServerElement {
	 
	key: string;
	kind: 'native' | 'component';
	 
	label: string;
	 
	group: string;
	description: string;
	 
	source: 'blubiq' | 'custom' | 'plugin';
	 
	plugin: string;
	 
	structural: boolean;
	name?: string;
	version?: number;
	category?: string;
	icon?: string;
	tags?: string[];
	 
	uses: number;
	 
	posts: number;
	 
	live: number;
	enabled: boolean;
	access: ElementAccess;
	 
	premium: boolean;
}

export interface ElementRole {
	key: string;
	name: string;
}

export interface Person {
	id: number;
	name: string;
	 
	detail: string;
	 
	admin: boolean;
}

 
export interface IndexSummary {
	status: 'none' | 'running' | 'done';
	done: number;
	total: number;
	percent: number;
	finished: number;
	 
	finishedLabel?: string;
}

export interface PluginError {
	plugin: string;
	name: string;
	message: string;
}

export interface ElementsState {
	elements: ServerElement[];
	roles: ElementRole[];
	 
	people: Person[];
	index: IndexSummary;
	pluginErrors: PluginError[];
	canHtml: boolean;
}

 
export type Totals = Record<
	string,
	{ uses: number; posts: number; live: number }
>;

export interface IndexStatus {
	index: IndexSummary;
	totals: Totals;
}

 
export interface UsageItem {
	id: number;
	title: string;
	type: string;
	typeLabel: string;
	status: string;
	statusLabel: string;
	 
	published: number;
	 
	draft: number | null;
	uses: number;
	editUrl: string;
	viewUrl: string;
	modified: number;
}

export interface UsageData {
	key: string;
	label: string;
	items: UsageItem[];
	total: number;
	more: boolean;
	index: IndexSummary;
}

 
export interface ElementsDraft {
	disabled: string[];
	access: Record< string, ElementAccess >;
}

export const elementsApi = {
	get: () => request< ElementsState >( '/elements' ),
	save: ( draft: ElementsDraft ) =>
		request< ElementsState >( '/elements', {
			method: 'POST',
			data: draft,
		} ),
	users: ( search: string ) =>
		request< { users: Person[] } >(
			`/elements/users?search=${ encodeURIComponent( search ) }`
		),
	
	usage: ( key: string ) =>
		request< UsageData >( `/elements/${ key }/usage` ),
	status: () => request< IndexStatus >( '/elements/usage/status' ),
	rebuild: () =>
		request< IndexStatus >( '/elements/usage/rebuild', {
			method: 'POST',
		} ),
	step: () =>
		request< IndexStatus >( '/elements/usage/step', { method: 'POST' } ),
};







export function errorText( error: unknown, fallback?: string ): string {
	const { code, message } = ( error ?? {} ) as {
		code?: string;
		message?: string;
	};
	if ( code === 'invalid_json' || ! message ) {
		return (
			fallback ??
			__( 'The server didn’t respond as expected: try again.', 'blubiq' )
		);
	}
	return message;
}

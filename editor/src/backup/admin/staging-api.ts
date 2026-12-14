










import { request } from '../../api/client';
import type { BackupJob, Part } from './types';

 
export type PublishTables = 'all' | 'content';

 
export const PUBLISH_PARTS: Part[] = [
	'database',
	'plugins',
	'themes',
	'uploads',
	'mu-plugins',
	'others',
];

 
export const SITE_PUBLISH_PARTS: Part[] = [ 'database', 'uploads' ];

 
export interface StagingCopySite {
	id: number;
	 
	url: string;
	 
	exists: boolean;
	 
	name: string;
	 
	liveUrl: string;
	 
	main: boolean;
}

 
export interface StagingCopy {
	 
	name: string;
	 
	prefix: string;
	status: 'creating' | 'ready' | 'deleting';
	 
	url: string;
	 
	dir: string;
	 
	created: number;
	 
	published: number;
	 
	uploads: boolean;
	 
	bytes: number;
	 
	parts: Partial< Record< Part, number > >;
	 
	dbBytes: number;
	tables: number;
	 
	job: BackupJob | null;
	 
	nginxRules: string;
	



	anonymized?: {
		users: number;
		comments: number;
		orders: number;
		postmeta: number;
		submissions: number;
	} | null;
	 
	network: boolean;
	 
	sites: StagingCopySite[];
}

 
export interface StagingStatus {
	 
	isCopy: boolean;
	 
	live: string;
	 
	liveAdmin: string;
	 
	copies: StagingCopy[];
	 
	limit: {
		max: number;
		used: number;
		 
		more: {
			max: number;
			tier: string;
			message: string;
			url: string;
		} | null;
	};
	 
	name: string;
	 
	url: string;
	 
	base: string;
	 
	dir: string;
	 
	siteName: string;
	 
	nginx: boolean;
	 
	nginxRules: string;
	 
	problem: string;
	 
	legacyOrders: boolean;
	 
	leftovers: { prefix: string; tables: number }[];
	 
	network: {
		subdomain: boolean;
		domain: string;
		path: string;
		sites: number;
	} | null;
}

const enc = encodeURIComponent;

export const stagingApi = {
	status: () => request< StagingStatus >( '/backup/staging' ),
	 
	create: ( name: string, uploads: boolean, anonymize = false ) =>
		request< BackupJob >( '/backup/staging', {
			method: 'POST',
			data: { name, uploads, anonymize },
		} ),
	





	remove: ( target: { name: string } | { prefix: string } ) =>
		request< { done: boolean; kept: string; status: StagingStatus } >(
			'name' in target
				? `/backup/staging?name=${ enc( target.name ) }`
				: `/backup/staging?prefix=${ enc( target.prefix ) }`,
			{ method: 'DELETE' }
		),
	 
	publish: ( data: {
		name: string;
		parts: Part[];
		tables: PublishTables;
		confirm: string;
		restorePoint: boolean;
		site: number;
	} ) =>
		request< BackupJob >( '/backup/staging/publish', {
			method: 'POST',
			data,
		} ),
};

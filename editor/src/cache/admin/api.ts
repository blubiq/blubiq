




import { request } from '../../api/client';
import type {
	Backup,
	CacheState,
	CdnPurgeResult,
	DayReport,
	DiskClean,
	DiskReport,
	ImageItem,
	ImageList,
	ImagePreview,
	ImageSettings,
	ImageStats,
	ImagesState,
	SitePage,
} from './types';







const withQuery = (
	path: string,
	params: Record< string, string | number >
): string =>
	`${ path }?${ new URLSearchParams(
		Object.entries( params ).map( ( [ key, value ] ) => [
			key,
			String( value ),
		] )
	).toString() }`;

 
export type ServiceName = 'bunny' | 'sucuri' | 'webhook' | 'fastly' | 'keycdn';

export const cacheApi = {
	get: () => request< CacheState >( '/cache' ),
	 
	save: ( changes: Record< string, unknown > ) =>
		request< { state: CacheState; warnings: string[] } >(
			'/cache/settings',
			{ method: 'POST', data: { changes } }
		),
	 
	purge: ( urls: string[] = [] ) =>
		request< CacheState >( '/cache/purge', {
			method: 'POST',
			data: urls.length ? { urls } : {},
		} ),
	 
	purgeMinified: ( type: 'html' | 'css' | 'js' | 'all' = 'all' ) =>
		request< CacheState >( '/cache/minified/purge', {
			method: 'POST',
			data: { type },
		} ),
	pages: ( search: string ) =>
		request< SitePage[] >( withQuery( '/cache/pages', { search } ) ),
	day: ( day: string, kind: 'hits' | 'stored' ) =>
		request< DayReport >( withQuery( '/cache/stats/day', { day, kind } ) ),
	 
	deleteBackup: ( id: string ) =>
		request< { backups: Backup[] } >( `/cache/database/backups/${ id }`, {
			method: 'DELETE',
		} ),
	objectFlush: () =>
		request< CacheState & { ok: boolean } >( '/cache/object/flush', {
			method: 'POST',
		} ),
	opcacheReset: () =>
		request< CacheState & { ok: boolean } >( '/cache/opcache/reset', {
			method: 'POST',
		} ),
	cloudflareTest: () =>
		request< { ok: boolean; message: string; state: CacheState } >(
			'/cache/cloudflare/test',
			{ method: 'POST' }
		),
	cloudflarePurge: () =>
		request< { ok: boolean; message: string; state: CacheState } >(
			'/cache/cloudflare/purge',
			{ method: 'POST' }
		),
	serviceTest: ( name: ServiceName ) =>
		request< { ok: boolean; message: string } >(
			`/cache/services/${ name }/test`,
			{ method: 'POST' }
		),
	 
	cdnDetect: () =>
		request< CacheState >( '/cache/cdn/detect', { method: 'POST' } ),
	 
	cdnPurge: () =>
		request< CdnPurgeResult >( '/cache/cdn/purge', { method: 'POST' } ),
};

export const imagesApi = {
	get: () => request< ImagesState >( '/cache/images' ),
	list: ( filter: string, page: number, search: string, perPage: number ) =>
		request< ImageList >(
			withQuery( '/cache/images/list', {
				filter,
				page,
				search,
				per_page: perPage,
			} )
		),
	preview: (
		id: number,
		settings: Pick<
			ImageSettings,
			'format' | 'quality' | 'strong' | 'exif'
		>
	) =>
		request< ImagePreview >( '/cache/images/preview', {
			method: 'POST',
			data: { id, ...settings },
		} ),
	bulk: ( action: 'optimize' | 'reoptimize' | 'restore' | 'stop' ) =>
		request< ImagesState >( '/cache/images/bulk', {
			method: 'POST',
			data: { action },
		} ),
	run: () =>
		request< ImagesState >( '/cache/images/run', { method: 'POST' } ),
	optimize: ( id: number ) =>
		request< { item: ImageItem; stats: ImageStats } >(
			`/cache/images/${ id }/optimize`,
			{ method: 'POST' }
		),
	restore: ( id: number ) =>
		request< { item: ImageItem; stats: ImageStats } >(
			`/cache/images/${ id }/restore`,
			{ method: 'POST' }
		),
	disk: () => request< DiskReport >( '/cache/images/disk' ),
	diskClean: ( what: 'free' | 'backups' ) =>
		request< DiskClean >( '/cache/images/disk/clean', {
			method: 'POST',
			data: { what },
		} ),
};

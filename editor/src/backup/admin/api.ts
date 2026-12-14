



import { request } from '../../api/client';
import { ApiError } from '../../api/types';
import type {
	CloudKeys,
	CloudSite,
	CloudState,
	BackupDiff,
	BackupJob,
	BackupPagePreview,
	BackupPages,
	BackupSet,
	BackupSettings,
	BackupStatus,
	SiteReportState,
	RemoteAccessInput,
	RemoteAccessResult,
	RemoteRestoreState,
	RealtimeState,
	UpdateCheck,
	ActivityTimeline,
	BrowseListing,
	Estimate,
	ImportFile,
	MigrationKey,
	Part,
	RecoverMode,
	RecoverResult,
	RemoteSet,
	ReplaceCursor,
	ReplaceInfo,
	ReplacePreview,
	ReplaceRequest,
	RestoreCheck,
	SetTables,
} from './types';

const enc = encodeURIComponent;









async function restoreProgress(
	id: string,
	token: string
): Promise< BackupJob > {
	const root = window.blubiqBackupAdmin?.restRoot ?? '/wp-json/';
	const query = `job=${ enc( id ) }&token=${ enc( token ) }`;
	
	const url = `${ root }blubiq/v1/backup/restore/progress${
		root.includes( '?' ) ? '&' : '?'
	}${ query }`;
	const response = await window.fetch( url, {
		credentials: 'omit',
		headers: { Accept: 'application/json' },
	} );
	const body = ( await response.json().catch( () => ( {} ) ) ) as Partial<
		BackupJob & { code: string; message: string }
	>;
	if ( ! response.ok ) {
		throw new ApiError(
			body.code ?? 'blubiq_progress',
			body.message ?? '',
			response.status
		);
	}
	return body as BackupJob;
}

export const backupApi = {
	status: () => request< BackupStatus >( '/backup/status' ),
	 
	cloud: ( fresh = false ) =>
		request< CloudState >( `/backup/cloud${ fresh ? '?fresh=1' : '' }` ),
	 
	cloudOn: ( copy: boolean ) =>
		request< CloudState >( '/backup/cloud', {
			method: 'POST',
			data: { copy },
		} ),
	cloudOff: () =>
		request< CloudState >( '/backup/cloud', { method: 'DELETE' } ),
	cloudCopy: ( on: boolean ) =>
		request< CloudState >( '/backup/cloud/copy', {
			method: 'POST',
			data: { on },
		} ),
	 
	cloudPhrase: ( password: string ) =>
		request< { phrase: string } >( '/backup/cloud/phrase', {
			method: 'POST',
			data: { password },
		} ),
	 
	cloudDeny: ( requestId: string ) =>
		request< CloudState >( '/backup/cloud/deny', {
			method: 'POST',
			data: { request: requestId },
		} ),
	 
	cloudSites: () =>
		request< CloudKeys & { sites: CloudSite[] } >( '/backup/cloud/sites' ),
	 
	cloudSiteSets: ( install: string ) =>
		request< { sets: RemoteSet[] } >(
			`/backup/cloud/sites/${ enc( install ) }`
		),
	 
	cloudSiteFetch: ( install: string, set: string, phrase = '' ) =>
		request< BackupJob >( `/backup/cloud/sites/${ enc( install ) }/fetch`, {
			method: 'POST',
			data: { set, phrase: phrase || undefined },
		} ),
	 
	cloudKeys: () => request< CloudKeys >( '/backup/cloud/keys' ),
	 
	cloudKeyAsk: ( other: string, keyId: string, site: string ) =>
		request< CloudKeys >( '/backup/cloud/keys', {
			method: 'POST',
			data: { other, keyId, site },
		} ),
	 
	cloudKeyConfirm: ( requestId: string, code: string ) =>
		request< CloudKeys >( '/backup/cloud/keys/confirm', {
			method: 'POST',
			data: { request: requestId, code },
		} ),
	 
	cloudKeyCollect: ( requestId: string ) =>
		request< CloudKeys & { phrase: string } >(
			'/backup/cloud/keys/collect',
			{ method: 'POST', data: { request: requestId } }
		),
	 
	cloudKeyDrop: ( requestId: string ) =>
		request< CloudKeys >(
			`/backup/cloud/keys?request=${ enc( requestId ) }`,
			{ method: 'DELETE' }
		),
	sets: () => request< { sets: BackupSet[] } >( '/backup/sets' ),
	 
	estimate: ( parts: Part[] ) =>
		request< Estimate >( '/backup/estimate', {
			method: 'POST',
			data: { parts },
		} ),
	 
	create: ( data: {
		parts: Part[];
		destinations: string[];
		onlyRemote?: boolean;
		label?: string;
		phrase?: string;
		 
		incremental?: boolean;
	} ) =>
		request< BackupJob >( '/backup/jobs', {
			method: 'POST',
			data: { type: 'backup', ...data },
		} ),
	jobs: () => request< { jobs: BackupJob[] } >( '/backup/jobs' ),
	job: ( id: string ) =>
		request< BackupJob >( `/backup/jobs/${ enc( id ) }` ),
	 
	run: ( id: string ) =>
		request< BackupJob >( `/backup/jobs/${ enc( id ) }/run`, {
			method: 'POST',
		} ),
	stop: ( id: string ) =>
		request< BackupJob >( `/backup/jobs/${ enc( id ) }/stop`, {
			method: 'POST',
		} ),
	resume: ( id: string ) =>
		request< BackupJob >( `/backup/jobs/${ enc( id ) }/resume`, {
			method: 'POST',
		} ),
	log: ( id: string ) =>
		request< { lines: string[] } >( `/backup/jobs/${ enc( id ) }/log` ),
	lock: ( id: string, locked: boolean ) =>
		request< BackupSet >( `/backup/sets/${ enc( id ) }/lock`, {
			method: 'POST',
			data: { locked },
		} ),
	 
	browse: ( id: string, part: Part | '', dir: string ) =>
		request< BrowseListing >(
			`/backup/sets/${ enc( id ) }/browse?part=${ enc( part ) }&dir=${ enc(
				dir
			) }`
		),
	 
	pick: (
		id: string,
		data: {
			part: Part;
			paths: string[];
			mode: 'restore' | 'download';
			 
			phrase?: string;
		}
	) =>
		request< BackupJob >( `/backup/sets/${ enc( id ) }/pick`, {
			method: 'POST',
			data,
		} ),
	 
	send: ( id: string, archive: string ) =>
		request< BackupJob >( `/backup/sets/${ enc( id ) }/send`, {
			method: 'POST',
			data: { archive },
		} ),
	



	remove: ( id: string, remote: boolean, cascade = false ) =>
		request< { deleted: boolean; dependents?: string[] } >(
			`/backup/sets/${ enc( id ) }?remote=${ remote ? 1 : 0 }${
				cascade ? '&cascade=1' : ''
			}`,
			{ method: 'DELETE' }
		),
	settings: () => request< BackupSettings >( '/backup/settings' ),
	 
	notifyTest: () =>
		request< {
			email: boolean;
			telegram: number;
			 
			webhook: boolean | null;
			webhookError: string;
			to: string;
		} >( '/backup/notify/test', { method: 'POST' } ),
	 
	verify: ( id: string ) =>
		request< BackupJob >( `/backup/sets/${ enc( id ) }/verify`, {
			method: 'POST',
		} ),
	



	 
	activity: ( days: number ) =>
		request< ActivityTimeline >( `/backup/activity?days=${ days }` ),
	 
	 
	realtime: () => request< RealtimeState >( '/backup/realtime' ),
	realtimeSave: ( data: {
		on: boolean;
		archive: string;
		tables: string[];
		ignored: string[];
	} ) =>
		request< RealtimeState >( '/backup/realtime', {
			method: 'POST',
			data,
		} ),
	realtimeSend: () =>
		request< RealtimeState >( '/backup/realtime/send', { method: 'POST' } ),
	realtimeOrder: ( order: number ) =>
		request< BackupJob >( '/backup/realtime/order', {
			method: 'POST',
			data: { order },
		} ),
	updateChecks: () =>
		request< { checks: UpdateCheck[] } >( '/backup/updates/checks' ),
	 
	realtimeData: () =>
		request< { saved: boolean } >( '/backup/realtime/data' ),
	realtimeForget: () =>
		request< { saved: boolean } >( '/backup/realtime/data', {
			method: 'DELETE',
		} ),
	 
	remoteRestore: () =>
		request< RemoteRestoreState >( '/backup/remote-restore' ),
	remoteRestoreTest: ( data: RemoteAccessInput ) =>
		request< RemoteAccessResult >( '/backup/remote-restore/test', {
			method: 'POST',
			data,
		} ),
	remoteRestoreSave: ( data: RemoteAccessInput ) =>
		request< RemoteAccessResult | ( RemoteRestoreState & { ok: true } ) >(
			'/backup/remote-restore',
			{ method: 'POST', data }
		),
	remoteRestoreForget: () =>
		request< RemoteRestoreState >( '/backup/remote-restore', {
			method: 'DELETE',
		} ),
	 
	report: () => request< SiteReportState >( '/backup/report' ),
	saveReport: ( changes: { enabled: boolean; to: string[] } ) =>
		request< SiteReportState & { warnings: string[] } >( '/backup/report', {
			method: 'POST',
			data: changes,
		} ),
	reportPreview: () =>
		request< { ok: boolean; message: string } >( '/backup/report/preview', {
			method: 'POST',
		} ),
	saveSettings: (
		settings: BackupSettings,
		phrase?: string,
		webhookUrl?: string
	) =>
		request< { settings: BackupSettings; warnings: string[] } >(
			'/backup/settings',
			{ method: 'POST', data: { settings, phrase, webhookUrl } }
		),
	 
	remote: ( archive: string ) =>
		request< { sets: RemoteSet[] } >(
			`/backup/remote/${ enc( archive ) }`
		),
	 
	fetch: ( archive: string, set: string, phrase = '' ) =>
		request< BackupJob >( `/backup/remote/${ enc( archive ) }/fetch`, {
			method: 'POST',
			data: { set, phrase: phrase || undefined },
		} ),
	



	check: (
		set: string,
		parts: Part[] = [],
		phrase = '',
		tables: string[] = [],
		site = 0
	) =>
		request< RestoreCheck >( '/backup/restore/check', {
			method: 'POST',
			data: { set, parts, phrase, tables, site: site || undefined },
		} ),
	 
	setTables: ( id: string ) =>
		request< SetTables >( `/backup/sets/${ enc( id ) }/tables` ),
	 
	restore: ( data: {
		set: string;
		parts: Part[];
		confirm: string;
		restorePoint: boolean;
		phrase?: string;
		 
		tables?: string[];
		 
		site?: number;
		 
		replay?: boolean;
	} ) =>
		request< BackupJob >( '/backup/restore', {
			method: 'POST',
			data,
		} ),
	 
	progress: restoreProgress,
	 
	undo: () =>
		request< { ok: boolean; message: string } >( '/backup/restore/undo', {
			method: 'POST',
		} ),
	 
	imports: () => request< { files: ImportFile[] } >( '/backup/import' ),
	 
	importFile: ( name: string ) =>
		request< BackupJob >( '/backup/import', {
			method: 'POST',
			data: { name },
		} ),
	 
	removeImport: ( name: string ) =>
		request< { deleted: boolean } >(
			`/backup/import?name=${ enc( name ) }`,
			{ method: 'DELETE' }
		),
	 
	upload: ( body: FormData, signal?: AbortSignal ) =>
		request< { received: number; done: boolean; name: string } >(
			'/backup/upload',
			{ method: 'POST', body, signal }
		),
	 
	migrationKey: () =>
		request< MigrationKey >( '/backup/migration/key', { method: 'POST' } ),
	revokeMigrationKey: () =>
		request< { ok: boolean } >( '/backup/migration/key', {
			method: 'DELETE',
		} ),
	 
	replaceInfo: () => request< ReplaceInfo >( '/backup/replace' ),
	 
	replacePreview: ( data: ReplaceRequest, cursor?: ReplaceCursor ) =>
		request< ReplacePreview >( '/backup/replace/preview', {
			method: 'POST',
			data: { ...data, cursor },
		} ),
	 
	replace: (
		data: ReplaceRequest & { confirm: string; restorePoint: boolean }
	) =>
		request< BackupJob >( '/backup/replace', {
			method: 'POST',
			data,
		} ),
	



	recoverStart: ( id: string, phrase = '', refresh = false ) =>
		request< { ready: boolean; job: BackupJob | null } >(
			`/backup/sets/${ enc( id ) }/recover`,
			{ method: 'POST', data: { phrase: phrase || undefined, refresh } }
		),
	 
	pages: ( id: string, search = '' ) =>
		request< BackupPages >(
			`/backup/sets/${ enc( id ) }/pages?search=${ enc( search ) }`
		),
	 
	pagePreview: (
		id: string,
		post: number,
		which: 'published' | 'draft' = 'published'
	) =>
		request< BackupPagePreview >(
			`/backup/sets/${ enc( id ) }/pages/${ post }?which=${ which }`
		),
	



	recoverPage: (
		id: string,
		post: number,
		data: {
			as: RecoverMode;
			which: 'published' | 'draft';
			withTerms?: boolean;
		}
	) =>
		request< RecoverResult >(
			`/backup/sets/${ enc( id ) }/pages/${ post }/recover`,
			{ method: 'POST', data }
		),
	 
	diff: ( from: string, to: string ) =>
		request< BackupDiff >(
			`/backup/diff?from=${ enc( from ) }&to=${ enc( to ) }`
		),
	 
	push: ( key: string, set: string ) =>
		request< BackupJob >( '/backup/migration/push', {
			method: 'POST',
			data: { key, set },
		} ),
};

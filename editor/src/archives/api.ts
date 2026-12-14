




import { request } from '../api/client';
import type {
	ArchiveDraft,
	ArchiveFrom,
	ArchiveLock,
	ArchiveRow,
	ArchiveTest,
	ArchivesState,
} from './types';

 
export const LOCK_DAYS = 30;
export const LOCK_DAYS_MAX = 3650;






export const lockOf = ( value: string | undefined ): ArchiveLock =>
	value === 'governance' || value === 'compliance' ? value : 'off';









export function lockSupported( provider: string, endpoint: string ): boolean {
	if ( provider === 'aws' ) {
		return true;
	}
	if ( provider !== 'other' ) {
		return false;
	}
	try {
		return ! new URL( endpoint.trim() ).hostname
			.toLowerCase()
			.endsWith( '.r2.cloudflarestorage.com' );
	} catch {
		
		return true;
	}
}

export const archivesApi = {
	list: () => request< ArchivesState >( '/transfer/archives' ),
	save: ( archive: Record< string, string > ) =>
		request< { id: string; warnings: string[]; archives: ArchiveRow[] } >(
			'/transfer/archives/save',
			{ method: 'POST', data: { archive } }
		),
	test: ( id: string ) =>
		request< ArchiveTest >( `/transfer/archives/${ id }/test`, {
			method: 'POST',
		} ),
	trust: ( id: string, fingerprint: string, keyType: string ) =>
		request< ArchiveTest & { archives: ArchiveRow[] } >(
			`/transfer/archives/${ id }/trust`,
			{ method: 'POST', data: { fingerprint, keyType } }
		),
	connect: ( id: string, from: ArchiveFrom ) =>
		request< { url: string } >( `/transfer/archives/${ id }/connect`, {
			method: 'POST',
			data: { from },
		} ),
	remove: ( id: string ) =>
		request< { archives: ArchiveRow[] } >( `/transfer/archives/${ id }`, {
			method: 'DELETE',
		} ),
};

 
export const errorText = ( error: unknown, fallback: string ): string =>
	( error as { message?: string } )?.message || fallback;

 
export const defaultFolder = (): string =>
	`blubiq/${ window.location.hostname
		.toLowerCase()
		.replace( /[^a-z0-9]+/g, '-' )
		.replace( /^-+|-+$/g, '' ) }`;







export function draftOf(
	row: ArchiveRow | null,
	provider = 'r2'
): ArchiveDraft {
	return {
		id: row?.id ?? '',
		name: row?.name ?? '',
		provider: row?.provider ?? provider,
		folder: row ? row.folder : defaultFolder(),
		account: row?.account ?? '',
		endpoint: row?.endpoint ?? '',
		region: row?.region ?? '',
		bucket: row?.bucket ?? '',
		accessKey: row?.accessKey ?? '',
		secret: '',
		host: row?.host ?? '',
		port: row?.port ?? '',
		user: row?.user ?? '',
		password: '',
		tls: row ? row.tls !== '0' : true,
		passive: row ? row.passive !== '0' : true,
		auth: row?.auth === 'key' ? 'key' : 'password',
		privateKey: '',
		passphrase: '',
		lock: lockOf( row?.lock ),
		lockDays: row?.lockDays || String( LOCK_DAYS ),
	};
}







export function payloadOf( draft: ArchiveDraft ): Record< string, string > {
	const out: Record< string, string > = {
		id: draft.id,
		name: draft.name,
		provider: draft.provider,
		folder: draft.folder,
	};
	const kind = providerKind( draft.provider );
	if ( kind === 's3' ) {
		Object.assign( out, {
			account: draft.account,
			endpoint: draft.endpoint,
			region: draft.region,
			bucket: draft.bucket,
			accessKey: draft.accessKey,
		} );
		if ( draft.secret ) {
			out.secret = draft.secret;
		}
		
		const lock =
			draft.lock !== 'off' &&
			lockSupported( draft.provider, draft.endpoint );
		out.lock = lock ? draft.lock : '';
		out.lockDays = lock ? draft.lockDays.trim() : '';
	}
	if ( kind === 'ftp' || kind === 'sftp' ) {
		Object.assign( out, {
			host: draft.host,
			port: draft.port,
			user: draft.user,
		} );
		if ( draft.password ) {
			out.password = draft.password;
		}
	}
	
	if ( kind === 'webdav' ) {
		Object.assign( out, {
			endpoint: draft.endpoint,
			user: draft.user,
		} );
		if ( draft.password ) {
			out.password = draft.password;
		}
	}
	if ( kind === 'ftp' ) {
		out.tls = draft.tls ? '1' : '0';
		out.passive = draft.passive ? '1' : '0';
	}
	if ( kind === 'sftp' ) {
		out.auth = draft.auth;
		if ( draft.privateKey ) {
			out.privateKey = draft.privateKey;
		}
		if ( draft.privateKey || draft.passphrase ) {
			out.passphrase = draft.passphrase;
		}
	}
	return out;
}






export function providerKind(
	provider: string
): 's3' | 'oauth' | 'ftp' | 'sftp' | 'webdav' {
	if ( provider === 'ftp' || provider === 'sftp' || provider === 'webdav' ) {
		return provider;
	}
	return [ 'drive', 'dropbox', 'onedrive', 'pcloud' ].includes( provider )
		? 'oauth'
		: 's3';
}

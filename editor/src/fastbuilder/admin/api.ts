


import apiFetch from '@wordpress/api-fetch';
import { __ } from '../../i18n';
import type { FastBuilderConfig, Job, ProposalChanges } from './types';

const BASE = '/blubiq/v1/fast-builder';

export const fastBuilderApi = {
	 
	ready: () =>
		apiFetch< { ok: boolean; message: string; connectUrl: string } >( {
			path: `${ BASE }/ready`,
		} ),
	list: () =>
		apiFetch< { jobs: Job[] } >( { path: `${ BASE }/jobs` } ).then(
			( r ) => r.jobs
		),
	get: ( id: string ) =>
		apiFetch< Job >( {
			path: `${ BASE }/jobs/${ encodeURIComponent( id ) }`,
		} ),
	create: ( body: FormData ) =>
		apiFetch< Job >( { path: `${ BASE }/jobs`, method: 'POST', body } ),
	answer: (
		id: string,
		choice: 'apply' | 'skip',
		changes: ProposalChanges = {}
	) =>
		apiFetch< Job >( {
			path: `${ BASE }/jobs/${ encodeURIComponent( id ) }/answer`,
			method: 'POST',
			data: { choice, changes },
		} ),
	extra: (
		id: string,
		mode: 'upload' | 'skip',
		names: Record< number, string > = {}
	) =>
		apiFetch< Job >( {
			path: `${ BASE }/jobs/${ encodeURIComponent( id ) }/extra`,
			method: 'POST',
			data: { mode, names },
		} ),
	 
	review: ( id: string, n: number, upload: number ) =>
		apiFetch< Job >( {
			path: `${ BASE }/jobs/${ encodeURIComponent( id ) }/review/${ n }`,
			method: 'POST',
			data: { upload },
		} ),
	 
	link: ( id: string, tavola: number, post: number ) =>
		apiFetch< Job >( {
			path: `${ BASE }/jobs/${ encodeURIComponent( id ) }/links`,
			method: 'POST',
			data: { tavola, post },
		} ),
	pause: ( id: string ) =>
		apiFetch< Job >( {
			path: `${ BASE }/jobs/${ encodeURIComponent( id ) }/pause`,
			method: 'POST',
		} ),
	resume: ( id: string ) =>
		apiFetch< Job >( {
			path: `${ BASE }/jobs/${ encodeURIComponent( id ) }/resume`,
			method: 'POST',
		} ),
	cancel: ( id: string ) =>
		apiFetch< Job >( {
			path: `${ BASE }/jobs/${ encodeURIComponent( id ) }/cancel`,
			method: 'POST',
		} ),
	remove: ( id: string ) =>
		apiFetch( {
			path: `${ BASE }/jobs/${ encodeURIComponent( id ) }`,
			method: 'DELETE',
		} ),
};











export function uploadJob(
	config: Pick< FastBuilderConfig, 'restRoot' | 'nonce' >,
	body: FormData,
	onProgress: ( loaded: number, total: number ) => void,
	onSent: () => void
): Promise< Job > {
	return send< Job >( config, 'jobs', body, onProgress, onSent );
}









export function uploadBatch(
	config: Pick< FastBuilderConfig, 'restRoot' | 'nonce' >,
	body: FormData,
	onProgress: ( loaded: number, total: number ) => void
): Promise< { batch: string; count: number; max: number } > {
	return send( config, 'uploads', body, onProgress, () => undefined );
}










export function batches( files: File[], limit: number ): File[][] {
	const max = Math.max( 1, Math.floor( limit * 0.85 ) );
	const out: File[][] = [];
	let current: File[] = [];
	let size = 0;
	for ( const file of files ) {
		if (
			current.length &&
			( size + file.size > max || current.length >= 40 )
		) {
			out.push( current );
			current = [];
			size = 0;
		}
		current.push( file );
		size += file.size;
	}
	if ( current.length ) {
		out.push( current );
	}
	return out;
}










function send< T >(
	config: Pick< FastBuilderConfig, 'restRoot' | 'nonce' >,
	route: string,
	body: FormData,
	onProgress: ( loaded: number, total: number ) => void,
	onSent: () => void
): Promise< T > {
	return new Promise( ( resolve, reject ) => {
		const request = new XMLHttpRequest();
		request.open(
			'POST',
			`${ config.restRoot }blubiq/v1/fast-builder/${ route }`
		);
		request.setRequestHeader( 'X-WP-Nonce', config.nonce );
		request.setRequestHeader( 'Accept', 'application/json' );
		request.upload.onprogress = ( event ) => {
			if ( event.lengthComputable ) {
				onProgress( event.loaded, event.total );
			}
		};
		request.upload.onload = () => onSent();
		request.onload = () => {
			let data: unknown = null;
			try {
				data = JSON.parse( request.responseText );
			} catch {
				data = null;
			}
			if ( request.status >= 200 && request.status < 300 && data ) {
				resolve( data as T );
				return;
			}
			const error = ( data ?? {} ) as { message?: string; code?: string };
			reject( {
				code: error.code ?? 'blubiq_fb_upload',
				message:
					error.message ||
					__(
						'The site didn’t respond properly after the files were sent: try again shortly.',
						'blubiq'
					),
			} );
		};
		request.onerror = () =>
			reject( {
				code: 'blubiq_fb_network',
				message: __(
					'The connection dropped while the files were being sent: try again.',
					'blubiq'
				),
			} );
		request.send( body );
	} );
}










export function pdfUrl(
	restRoot: string,
	nonce: string,
	id: string,
	page: number
): string {
	const sep = restRoot.includes( '?' ) ? '&' : '?';
	return `${ restRoot }blubiq/v1/fast-builder/jobs/${ encodeURIComponent(
		id
	) }/pdf${ sep }_wpnonce=${ encodeURIComponent(
		nonce
	) }#page=${ page }&view=FitH`;
}









export function uploadUrl(
	restRoot: string,
	nonce: string,
	id: string,
	n: number
): string {
	const sep = restRoot.includes( '?' ) ? '&' : '?';
	return `${ restRoot }blubiq/v1/fast-builder/jobs/${ encodeURIComponent(
		id
	) }/uploads/${ n }${ sep }_wpnonce=${ encodeURIComponent( nonce ) }`;
}









export function identityUrl(
	restRoot: string,
	nonce: string,
	id: string,
	what: 'logo' | 'favicon'
): string {
	const sep = restRoot.includes( '?' ) ? '&' : '?';
	return `${ restRoot }blubiq/v1/fast-builder/jobs/${ encodeURIComponent(
		id
	) }/identity/${ what }${ sep }_wpnonce=${ encodeURIComponent( nonce ) }`;
}









export function reviewUrl(
	restRoot: string,
	nonce: string,
	id: string,
	n: number
): string {
	const sep = restRoot.includes( '?' ) ? '&' : '?';
	return `${ restRoot }blubiq/v1/fast-builder/jobs/${ encodeURIComponent(
		id
	) }/review/${ n }/preview${ sep }_wpnonce=${ encodeURIComponent( nonce ) }`;
}









export function extraUrl(
	restRoot: string,
	nonce: string,
	id: string,
	n: number
): string {
	const sep = restRoot.includes( '?' ) ? '&' : '?';
	return `${ restRoot }blubiq/v1/fast-builder/jobs/${ encodeURIComponent(
		id
	) }/extra/${ n }${ sep }_wpnonce=${ encodeURIComponent( nonce ) }`;
}






export function fileSize( bytes: number ): string {
	if ( bytes >= 1048576 ) {
		const mb = bytes / 1048576;
		return `${ Number.isInteger( mb ) ? mb : mb.toFixed( 1 ) } MB`;
	}
	return `${ Math.max( 1, Math.round( bytes / 1024 ) ) } KB`;
}

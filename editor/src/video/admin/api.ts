


import apiFetch from '@wordpress/api-fetch';
import type {
	CorsResult,
	DeleteResult,
	DownloadReply,
	PlayerSettings,
	PlayerSettingsResponse,
	PurgeState,
	SaveRequest,
	ServiceState,
	ExportPage,
	AdoptPage,
	AdoptSummary,
	SettingsResponse,
	SubtitleCheck,
	SubtitleSave,
	SubtitleText,
	TestRequest,
	TestResult,
	Video,
	VideosResponse,
} from './types';

const BASE = '/bqvideo/v1';

export const videoApi = {
	settings: () =>
		apiFetch< SettingsResponse >( { path: `${ BASE }/settings` } ),
	save: ( data: SaveRequest ) =>
		apiFetch< SettingsResponse >( {
			path: `${ BASE }/settings`,
			method: 'POST',
			data,
		} ),
	test: ( data: TestRequest ) =>
		apiFetch< TestResult >( {
			path: `${ BASE }/settings/test`,
			method: 'POST',
			data,
		} ),
	cors: () =>
		apiFetch< CorsResult >( {
			path: `${ BASE }/settings/cors`,
			method: 'POST',
		} ),
	





	setupAction: ( path: string ) =>
		path.startsWith( `${ BASE }/` )
			? apiFetch< TestResult >( { path, method: 'POST' } )
			: Promise.reject( new Error( 'bqvideo: rotta non valida' ) ),
	 
	player: () =>
		apiFetch< PlayerSettingsResponse >( { path: `${ BASE }/player` } ),
	savePlayer: ( data: PlayerSettings ) =>
		apiFetch< PlayerSettingsResponse >( {
			path: `${ BASE }/player`,
			method: 'POST',
			data,
		} ),
	 
	transcode: ( id: number ) =>
		apiFetch< Video >( {
			path: `${ BASE }/videos/${ id }/transcode`,
			method: 'POST',
		} ),
	 
	remove: ( id: number ) =>
		apiFetch< DeleteResult >( {
			path: `${ BASE }/videos/${ id }`,
			method: 'DELETE',
		} ),
	




	update: (
		id: number,
		data: { title: string; chapters: string } & Record< string, unknown >
	) =>
		apiFetch< Video >( {
			path: `${ BASE }/videos/${ id }`,
			method: 'POST',
			data,
		} ),
	 
	subtitle: ( id: number, track: string ) =>
		apiFetch< SubtitleText >( {
			path: `${ BASE }/videos/${ id }/subtitles/${ encodeURIComponent(
				track
			) }`,
		} ),
	 
	saveSubtitle: ( id: number, data: SubtitleSave ) =>
		apiFetch< Video >( {
			path: `${ BASE }/videos/${ id }/subtitles`,
			method: 'POST',
			data,
		} ),
	 
	checkSubtitle: ( id: number, text: string ) =>
		apiFetch< SubtitleCheck >( {
			path: `${ BASE }/videos/${ id }/subtitles/check`,
			method: 'POST',
			data: { text },
		} ),
	removeSubtitle: ( id: number, track: string ) =>
		apiFetch< Video >( {
			path: `${ BASE }/videos/${ id }/subtitles/${ encodeURIComponent(
				track
			) }`,
			method: 'DELETE',
		} ),
	 
	defaultSubtitle: ( id: number, track: string ) =>
		apiFetch< Video >( {
			path: `${ BASE }/videos/${ id }/subtitles/default`,
			method: 'POST',
			data: { track },
		} ),
	 
	download: ( id: number ) =>
		apiFetch< DownloadReply >( {
			path: `${ BASE }/videos/${ id }/download`,
		} ),
	 
	purge: () =>
		apiFetch< PurgeState >( {
			path: `${ BASE }/purge`,
			method: 'POST',
		} ),
	videos: ( {
		page,
		perPage,
		search,
		status = '',
		counts = false,
	}: {
		page: number;
		perPage: number;
		search: string;
		 
		status?: string;
		 
		counts?: boolean;
	} ) => {
		const query = new URLSearchParams( {
			page: String( page ),
			per_page: String( perPage ),
		} );
		if ( search ) {
			query.set( 'search', search );
		}
		if ( status ) {
			query.set( 'status', status );
		}
		if ( counts ) {
			query.set( 'counts', '1' );
		}
		return apiFetch< VideosResponse >( {
			path: `${ BASE }/videos?${ query.toString() }`,
		} );
	},
	 
	service: () => apiFetch< ServiceState >( { path: `${ BASE }/service` } ),
	




	serviceSite: ( choice: 'same' | 'copy' ) =>
		apiFetch< ServiceState >( {
			path: `${ BASE }/service/site`,
			method: 'POST',
			data: { choice },
		} ),
	 
	adoptable: () =>
		apiFetch< AdoptSummary >( { path: `${ BASE }/service/adopt` } ),
	




	adopt: ( start: boolean ) =>
		apiFetch< AdoptPage >( {
			path: `${ BASE }/service/adopt`,
			method: 'POST',
			data: { start },
		} ),
	




	serviceExport: ( cursor: string ) =>
		apiFetch< ExportPage >( {
			path: `${ BASE }/service/export`,
			method: 'POST',
			data: { cursor },
		} ),
};







export const errorText = ( error: unknown, fallback: string ): string =>
	( error as { message?: string } )?.message || fallback;

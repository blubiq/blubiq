


import { request } from '../../api/client';
import type {
	ListsState,
	LogFilters,
	LogRow,
	MonitorSummary,
	SecurityState,
	SettingsState,
} from './types';

 
const query = ( params: Record< string, string | number > ): string => {
	const search = new URLSearchParams();
	for ( const [ key, value ] of Object.entries( params ) ) {
		if ( value !== '' ) {
			search.set( key, String( value ) );
		}
	}
	const text = search.toString();
	return text ? `?${ text }` : '';
};

export const securityApi = {
	state: () => request< SecurityState >( '/security/state' ),
	 
	monitor: () =>
		request< MonitorSummary >( '/security/monitor', { method: 'POST' } ),
	 
	reportPreview: () =>
		request< { ok: boolean; message: string } >(
			'/security/report/preview',
			{ method: 'POST' }
		),
	settings: () => request< SettingsState >( '/security/settings' ),
	 
	save: ( changes: Record< string, unknown > ) =>
		request< { state: SettingsState; warnings: string[] } >(
			'/security/settings',
			{ method: 'POST', data: { changes } }
		),
	log: ( filters: LogFilters, page: number, per = 50 ) =>
		request< {
			rows: LogRow[];
			total: number;
			page: number;
			pages: number;
		} >( `/security/log${ query( { ...filters, page, per } ) }` ),
	 
	csv: ( filters: LogFilters, ids: number[] = [] ) =>
		request< { filename: string; csv: string } >(
			`/security/log.csv${ query( {
				...filters,
				ids: ids.join( ',' ),
			} ) }`
		),
	 
	deleteLog: ( filters: LogFilters, ids: number[], all: boolean ) =>
		request< { deleted: number } >(
			`/security/log${ query( {
				...filters,
				ids: ids.join( ',' ),
				all: all ? 1 : '',
			} ) }`,
			{ method: 'DELETE' }
		),
	lists: () => request< ListsState >( '/security/lockouts' ),
	unlock: ( id: number ) =>
		request< ListsState >( `/security/lockouts/${ id }`, {
			method: 'DELETE',
		} ),
	allow: ( value: string, note: string ) =>
		request< ListsState >( '/security/allowlist', {
			method: 'POST',
			data: { value, note },
		} ),
	disallow: ( value: string ) =>
		request< ListsState >( `/security/allowlist${ query( { value } ) }`, {
			method: 'DELETE',
		} ),
	block: ( value: string, note: string, hours: number, scope: string ) =>
		request< ListsState >( '/security/blocklist', {
			method: 'POST',
			data: { value, note, hours, scope },
		} ),
	unblock: ( value: string ) =>
		request< ListsState >( `/security/blocklist${ query( { value } ) }`, {
			method: 'DELETE',
		} ),
	testEmail: ( to: string[] ) =>
		request< { ok: boolean; message: string } >( '/security/test-email', {
			method: 'POST',
			data: { to },
		} ),
};

 
export const errorText = ( error: unknown, fallback: string ): string =>
	( error as { message?: string } )?.message || fallback;







export function download( filename: string, text: string ): void {
	
	const blob = new Blob( [ '﻿', text ], {
		type: 'text/csv;charset=utf-8',
	} );
	const link = document.createElement( 'a' );
	link.href = URL.createObjectURL( blob );
	link.download = filename;
	document.body.appendChild( link );
	link.click();
	link.remove();
	window.setTimeout( () => URL.revokeObjectURL( link.href ), 1000 );
}







import { useEffect, useState } from 'react';
import { __ } from '../i18n';
import type { Api, PageMeta, PageMetaFields } from '../api/types';
import { getEditorStore, useEditorStore } from '../store';
import { method } from '../api/current';

interface Entry {
	meta: PageMeta | null;
	error: boolean;
	loading: Promise< void > | null;
	listeners: Set< () => void >;
}

const entries = new Map< string, Entry >();

const entryOf = ( restPath: string ): Entry => {
	let entry = entries.get( restPath );
	if ( ! entry ) {
		entry = {
			meta: null,
			error: false,
			loading: null,
			listeners: new Set(),
		};
		entries.set( restPath, entry );
	}
	return entry;
};

const notify = ( entry: Entry ) =>
	entry.listeners.forEach( ( listener ) => listener() );

 
function load( api: Api, restPath: string ): void {
	const entry = entryOf( restPath );
	if ( entry.meta || entry.loading ) {
		return;
	}
	entry.error = false;
	entry.loading = method(
		api,
		'getPageMeta'
	)( restPath )
		.then( ( meta ) => {
			entry.meta = meta;
		} )
		.catch( () => {
			entry.error = true;
		} )
		.finally( () => {
			entry.loading = null;
			notify( entry );
		} );
}

 
export function resetPageMeta(): void {
	entries.clear();
}

 
export const messageOf = ( error: unknown ): string =>
	( error as { message?: string } )?.message ||
	__( 'Network error: try again.', 'blubiq' );






export function usePageMeta( restPath: string ) {
	const api = useEditorStore( ( s ) => s.api );
	const entry = entryOf( restPath );
	const [ , setTick ] = useState( 0 );

	useEffect( () => {
		const listener = () => setTick( ( tick ) => tick + 1 );
		entry.listeners.add( listener );
		load( api, restPath );
		return () => {
			entry.listeners.delete( listener );
		};
	}, [ api, restPath, entry ] );

	 
	const save = async ( fields: PageMetaFields ): Promise< PageMeta > => {
		
		const untrack = getEditorStore()
			.getState()
			.trackEdit( () => {} );
		let meta: PageMeta;
		try {
			meta = await method( api, 'savePageMeta' )( restPath, fields );
		} finally {
			untrack();
		}
		entry.meta = meta;
		notify( entry );
		return meta;
	};
	return { meta: entry.meta, loadError: entry.error, save };
}





import type {
	PlayerSettings,
	Provider,
	SaveRequest,
	View,
	VideoSettings,
} from './types';

 
export type Draft = SaveRequest;






export function draftFrom( settings: VideoSettings ): Draft {
	const values: Draft[ 'values' ] = {};
	Object.entries( settings.values ).forEach( ( [ id, fields ] ) => {
		values[ id ] = { ...fields };
	} );
	return {
		provider: settings.provider,
		keepOriginal: settings.keepOriginal,
		values,
		clear: {},
	};
}







export function isDirty( draft: Draft, settings: VideoSettings ): boolean {
	return JSON.stringify( draft ) !== JSON.stringify( draftFrom( settings ) );
}









export function withValue(
	draft: Draft,
	id: string,
	key: string,
	value: string
): Draft {
	return {
		...draft,
		values: {
			...draft.values,
			[ id ]: { ...draft.values[ id ], [ key ]: value },
		},
	};
}









export function withClear(
	draft: Draft,
	id: string,
	key: string,
	wipe: boolean
): Draft {
	const list = ( draft.clear[ id ] ?? [] ).filter( ( item ) => item !== key );
	if ( wipe ) {
		list.push( key );
	}
	const clear = { ...draft.clear };
	
	if ( list.length ) {
		clear[ id ] = list;
	} else {
		delete clear[ id ];
	}
	return { ...draft, clear };
}







export function missingFields(
	provider: Provider,
	settings: VideoSettings
): string[] {
	return provider.fields
		.filter( ( field ) => {
			if ( ! field.required ) {
				return false;
			}
			if ( 'secret' === field.type ) {
				return ! settings.saved[ provider.id ]?.[ field.key ];
			}
			const value = settings.values[ provider.id ]?.[ field.key ] ?? '';
			return '' === value.trim() && ! field.default;
		} )
		.map( ( field ) => field.label );
}








export function viewFromHash(
	hash: string,
	extra: readonly string[] = []
): View | null {
	const view = hash.replace( /^#/, '' ).split( '/' )[ 0 ];
	return 'library' === view ||
		'player' === view ||
		'connection' === view ||
		( '' !== view && extra.includes( view ) )
		? view
		: null;
}







export function isPlayerDirty(
	draft: PlayerSettings,
	saved: PlayerSettings
): boolean {
	return JSON.stringify( draft ) !== JSON.stringify( saved );
}

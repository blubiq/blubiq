












import type { StoreApi } from 'zustand/vanilla';
import type { EditorState } from './store';
import type { DocumentId } from './api/types';

 
export const channelName = ( postId: DocumentId ): string =>
	`blubiq-doc-${ postId }`;







export function newerVersion( data: unknown, current: number ): number | null {
	const version = Number( ( data as { version?: unknown } | null )?.version );
	return Number.isInteger( version ) && version > current ? version : null;
}









export function watchTabs(
	store: StoreApi< EditorState >,
	postId: DocumentId,
	refresh?: () => void
): () => void {
	const channel =
		typeof BroadcastChannel !== 'undefined'
			? new BroadcastChannel( channelName( postId ) )
			: null;
	let announced = store.getState().documentVersion;
	const unsubscribe = store.subscribe( ( state ) => {
		if (
			state.saveState === 'saved' &&
			state.documentVersion > announced
		) {
			announced = state.documentVersion;
			channel?.postMessage( { version: announced } );
		}
	} );
	if ( channel ) {
		channel.onmessage = ( event: MessageEvent ) => {
			const state = store.getState();
			const version = newerVersion( event.data, state.documentVersion );
			if ( null === version ) {
				return;
			}
			announced = Math.max( announced, version );
			void state.setPresence( {
				editors: state.presence?.editors ?? [],
				ai: state.presence?.ai ?? null,
				lockedBy: state.presence?.lockedBy ?? null,
				version,
			} );
		};
	}
	const onVisible = () => {
		if ( document.visibilityState !== 'visible' ) {
			return;
		}
		refresh?.();
	};
	document.addEventListener( 'visibilitychange', onVisible );
	return () => {
		unsubscribe();
		channel?.close();
		document.removeEventListener( 'visibilitychange', onVisible );
	};
}

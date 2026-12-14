




import type { PageMeta } from './types';

type Listener = ( restPath: string, meta: PageMeta ) => void;

const listeners = new Set< Listener >();

 
export function onPageMetaSaved( listener: Listener ): () => void {
	listeners.add( listener );
	return () => {
		listeners.delete( listener );
	};
}

 
export function pageMetaSaved( restPath: string, meta: PageMeta ): void {
	listeners.forEach( ( listener ) => {
		try {
			listener( restPath, meta );
		} catch {
			
		}
	} );
}


















import { confirmDiscard, setLeaveSaver } from './confirm';

 
interface Source {
	dirty: () => boolean;
	save?: () => unknown;
	 
	reset?: () => void;
	 
	within?: () => Element | null;
}

 
export interface LeaveSourceOptions {
	reset?: () => void;
	within?: () => Element | null;
}

interface Registry {
	sources: Set< Source >;
	listeners: Set< () => void >;
	installed: boolean;
	leaving: boolean;
}

const KEY = '__zzLeaveGuard';

 
function registry(): Registry {
	const host = ( typeof window !== 'undefined'
		? window
		: globalThis ) as unknown as Record< string, Registry | undefined >;
	host[ KEY ] ??= {
		sources: new Set(),
		listeners: new Set(),
		installed: false,
		leaving: false,
	};
	return host[ KEY ];
}

const sources = registry().sources;
const listeners = registry().listeners;
 
let saverSet = false;





export function notifyUnsaved(): void {
	listeners.forEach( ( listener ) => listener() );
}







export function subscribeUnsaved( listener: () => void ): () => void {
	listeners.add( listener );
	return () => {
		listeners.delete( listener );
	};
}

 
export const hasUnsavedChanges = (): boolean => {
	for ( const source of sources ) {
		if ( source.dirty() ) {
			return true;
		}
	}
	return false;
};

 
export const canSaveAll = (): boolean =>
	Array.from( sources ).some( ( source ) => source.dirty() && source.save );





export async function saveAll(): Promise< boolean > {
	const list = Array.from( sources ).filter(
		( source ) => source.dirty() && source.save
	);
	if ( ! list.length ) {
		return false;
	}
	for ( const source of list ) {
		try {
			if ( false === ( await source.save?.() ) ) {
				return false;
			}
		} catch {
			return false;
		}
	}
	const start = Date.now();
	while ( hasUnsavedChanges() ) {
		if ( Date.now() - start > 20000 ) {
			return false;
		}
		await new Promise( ( done ) => window.setTimeout( done, 150 ) );
	}
	return true;
}









export function leaveTarget(
	event: MouseEvent,
	current: string = window.location.href
): string | null {
	if (
		event.defaultPrevented ||
		event.button !== 0 ||
		event.metaKey ||
		event.ctrlKey ||
		event.shiftKey ||
		event.altKey
	) {
		return null;
	}
	const target = event.target;
	if ( ! ( target instanceof Element ) ) {
		return null;
	}
	const link = target.closest( 'a[href]' );
	if ( ! link ) {
		return null;
	}
	const attr = link.getAttribute( 'href' ) ?? '';
	if ( '' === attr.trim() || attr.trim().startsWith( '#' ) ) {
		return null;
	}
	const frame = ( link.getAttribute( 'target' ) ?? '' ).toLowerCase();
	if (
		( '' !== frame && '_self' !== frame ) ||
		link.hasAttribute( 'download' )
	) {
		return null;
	}
	let url: URL;
	let here: URL;
	try {
		here = new URL( current );
		url = new URL( attr, here );
	} catch {
		return null;
	}
	if ( ! /^https?:$/.test( url.protocol ) ) {
		return null;
	}
	
	if (
		url.origin === here.origin &&
		url.pathname === here.pathname &&
		url.search === here.search
	) {
		return null;
	}
	return url.href;
}

const onBeforeUnload = ( event: BeforeUnloadEvent ) => {
	if ( ! registry().leaving && hasUnsavedChanges() ) {
		event.preventDefault();
		event.returnValue = '';
	}
};

const onClick = ( event: MouseEvent ) => {
	if ( registry().leaving || ! hasUnsavedChanges() ) {
		return;
	}
	const href = leaveTarget( event );
	if ( ! href ) {
		return;
	}
	event.preventDefault();
	event.stopPropagation();
	void confirmDiscard( 'page' ).then( ( ok ) => {
		if ( ! ok ) {
			return;
		}
		registry().leaving = true;
		window.location.assign( href );
		
		window.setTimeout( () => {
			registry().leaving = false;
		}, 2000 );
	} );
};

const install = () => {
	if ( typeof window === 'undefined' ) {
		return;
	}
	
	if ( ! saverSet ) {
		saverSet = true;
		setLeaveSaver( { canSave: canSaveAll, save: saveAll } );
	}
	const shared = registry();
	if ( shared.installed ) {
		return;
	}
	shared.installed = true;
	window.addEventListener( 'beforeunload', onBeforeUnload );
	document.addEventListener( 'click', onClick, true );
};










export function registerLeaveSource(
	isDirty: () => boolean,
	save?: () => unknown,
	options: LeaveSourceOptions = {}
): () => void {
	install();
	const source: Source = { dirty: isDirty, save, ...options };
	sources.add( source );
	notifyUnsaved();
	return () => {
		sources.delete( source );
		notifyUnsaved();
	};
}






function dirtyWithin( root: Element ): Source[] {
	return Array.from( sources ).filter( ( source ) => {
		const at = source.within?.();
		return !! at && root.contains( at ) && source.dirty();
	} );
}






export function unsavedWithin( root: Element ): boolean {
	return dirtyWithin( root ).length > 0;
}







export function resetWithin( root: Element ): void {
	dirtyWithin( root ).forEach( ( source ) => source.reset?.() );
}






const PREFIX = 'bqvideo-upload:';






export const resumeKey = ( file: File ): string =>
	`${ PREFIX }${ file.name }:${ file.size }:${ file.lastModified }`;






export function recall( file: File ): number {
	try {
		const id = Number( window.localStorage.getItem( resumeKey( file ) ) );
		return Number.isInteger( id ) && id > 0 ? id : 0;
	} catch {
		return 0;
	}
}







export function remember( file: File, id: number ): void {
	try {
		window.localStorage.setItem( resumeKey( file ), String( id ) );
	} catch {}
}






export function forget( file: File ): void {
	try {
		window.localStorage.removeItem( resumeKey( file ) );
	} catch {}
}






export function forgetVideo( id: number ): void {
	try {
		const storage = window.localStorage;
		const keys: string[] = [];
		for ( let i = 0; i < storage.length; i++ ) {
			const key = storage.key( i );
			if (
				key?.startsWith( PREFIX ) &&
				storage.getItem( key ) === String( id )
			) {
				keys.push( key );
			}
		}
		keys.forEach( ( key ) => storage.removeItem( key ) );
	} catch {}
	forgetLocation( id );
}

 

 
const TUS_PREFIX = 'bqvideo-tus:';






export function recallLocation( id: number ): string {
	try {
		return window.localStorage.getItem( `${ TUS_PREFIX }${ id }` ) ?? '';
	} catch {
		return '';
	}
}







export function rememberLocation( id: number, location: string ): void {
	try {
		window.localStorage.setItem( `${ TUS_PREFIX }${ id }`, location );
	} catch {}
}






export function forgetLocation( id: number ): void {
	try {
		window.localStorage.removeItem( `${ TUS_PREFIX }${ id }` );
	} catch {}
}

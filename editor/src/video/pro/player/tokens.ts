





import type { ViewerToken } from './types';

const tokens = new Map< number, ViewerToken >();







export function rememberToken( id: number, token: ViewerToken | null ): void {
	if ( id > 0 && token?.token ) {
		tokens.set( id, token );
	}
}







export function tokenFor( id: number, now: number = Date.now() ): string {
	const known = tokens.get( id );
	if ( ! known || ( known.expires > 0 && known.expires <= now ) ) {
		return '';
	}
	return known.token;
}

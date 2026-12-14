









export function parseDuration( text: string ): number | null {
	const clean = text.trim().replace( /[.,]/g, ':' );
	if ( clean === '' ) {
		return null;
	}
	if ( ! /^\d+(?::\d{1,2}){0,2}$/.test( clean ) ) {
		return null;
	}
	const parts = clean.split( ':' ).map( Number );
	if ( parts.slice( 1 ).some( ( part ) => part > 59 ) ) {
		return null;
	}
	return parts.reduce( ( total, part ) => total * 60 + part, 0 );
}






export function formatDuration( seconds: number ): string {
	const total = Math.max( 0, Math.round( seconds ) );
	const h = Math.floor( total / 3600 );
	const m = Math.floor( ( total % 3600 ) / 60 );
	const s = String( total % 60 ).padStart( 2, '0' );
	return h > 0
		? `${ h }:${ String( m ).padStart( 2, '0' ) }:${ s }`
		: `${ m }:${ s }`;
}

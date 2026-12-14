








export function parseTime( text: string ): number {
	const value = text.trim();
	const match = /^(?:(\d+):)?(\d+):([0-5]\d)$/.exec( value );
	if ( match ) {
		return (
			Number( match[ 1 ] ?? 0 ) * 3600 +
			Number( match[ 2 ] ) * 60 +
			Number( match[ 3 ] )
		);
	}
	return /^\d+(\.\d+)?$/.test( value ) ? Math.floor( Number( value ) ) : 0;
}






export function formatTime( seconds: number ): string {
	const total = Math.max( 0, Math.floor( seconds ) );
	const hours = Math.floor( total / 3600 );
	const minutes = Math.floor( ( total % 3600 ) / 60 );
	const rest = String( total % 60 ).padStart( 2, '0' );
	return hours > 0
		? `${ hours }:${ String( minutes ).padStart( 2, '0' ) }:${ rest }`
		: `${ minutes }:${ rest }`;
}

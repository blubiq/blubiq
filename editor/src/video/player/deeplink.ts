















export function deepLinkTime(
	search: string,
	id: number,
	duration: number
): number | null {
	if ( id <= 0 ) {
		return null;
	}
	const params = new URLSearchParams( search );
	if ( params.get( 'bqvideo' ) !== String( id ) ) {
		return null;
	}
	const raw = ( params.get( 't' ) ?? '' ).trim();
	if ( ! /^\d+(\.\d+)?$/.test( raw ) ) {
		return null;
	}
	const time = Number( raw );
	return duration > 0 ? Math.min( time, duration ) : time;
}






import { __, _x } from '../../i18n';
import type { FilterItem } from '../../ui/FilterBar';

 
export const ALL = 'all';

 
const ORDER = [ 'ready', 'transcoding', 'queued', 'uploading', 'error' ];

 
const plural = (): Record< string, string > => ( {
	ready: _x( 'Ready', 'masculine plural, filter', 'blubiq' ),
	transcoding: __( 'Transcoding', 'blubiq' ),
	queued: __( 'Queued', 'blubiq' ),
	uploading: __( 'Uploading', 'blubiq' ),
	error: __( 'With errors', 'blubiq' ),
} );









export function statusFilters(
	statuses: Record< string, string >,
	counts: Record< string, number > | undefined,
	active: string
): FilterItem[] {
	const names = plural();
	const keys = [
		...ORDER.filter( ( key ) => key in statuses ),
		...Object.keys( statuses ).filter( ( key ) => ! ORDER.includes( key ) ),
	];
	const items: FilterItem[] = [
		{ key: ALL, label: __( 'All', 'blubiq' ), count: counts?.[ ALL ] },
	];
	for ( const key of keys ) {
		const count = counts?.[ key ];
		if ( counts && ! count && key !== active ) {
			continue;
		}
		items.push( {
			key,
			label: names[ key ] ?? statuses[ key ],
			count,
		} );
	}
	return items;
}







export function withoutOne(
	counts: Record< string, number > | undefined,
	status: string
): Record< string, number > | undefined {
	if ( ! counts ) {
		return counts;
	}
	const next = { ...counts };
	next[ ALL ] = Math.max( 0, ( next[ ALL ] ?? 0 ) - 1 );
	if ( status in next ) {
		next[ status ] = Math.max( 0, next[ status ] - 1 );
	}
	return next;
}

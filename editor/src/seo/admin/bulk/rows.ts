



import { __, _n, sprintf } from '../../../i18n';
import type { BulkField, BulkFields, BulkResult, BulkRow } from './api';

 
export type BulkEdits = Record< number, Partial< BulkFields > >;









export function applyEdit< K extends BulkField >(
	edits: BulkEdits,
	row: BulkRow,
	field: K,
	value: BulkFields[ K ]
): BulkEdits {
	const current = { ...( edits[ row.id ] ?? {} ) };
	if ( value === row.fields[ field ] ) {
		delete current[ field ];
	} else {
		current[ field ] = value;
	}
	const next = { ...edits };
	if ( Object.keys( current ).length ) {
		next[ row.id ] = current;
	} else {
		delete next[ row.id ];
	}
	return next;
}








export function valueOf< K extends BulkField >(
	edits: BulkEdits,
	row: BulkRow,
	field: K
): BulkFields[ K ] {
	const edit = edits[ row.id ];
	return edit && field in edit
		? ( edit[ field ] as BulkFields[ K ] )
		: row.fields[ field ];
}






export const editItems = (
	edits: BulkEdits
): { id: number; fields: Partial< BulkFields > }[] =>
	Object.entries( edits ).map( ( [ id, fields ] ) => ( {
		id: Number( id ),
		fields,
	} ) );

 
const RANGES: Record< 'title' | 'description', [ number, number, number ] > = {
	
	title: [ 30, 60, 70 ],
	description: [ 120, 158, 170 ],
};







export function lengthTone(
	field: 'title' | 'description',
	text: string
): 'good' | 'ok' | 'bad' {
	const length = [ ...text.trim() ].length;
	const [ min, max, limit ] = RANGES[ field ];
	if ( length >= min && length <= max ) {
		return 'good';
	}
	if ( length === 0 || length > limit ) {
		return 'bad';
	}
	return 'ok';
}






export function savedMessages( results: BulkResult[] ): string[] {
	const live = results.filter( ( item ) => item.status === 'live' ).length;
	const draft = results.filter( ( item ) => item.status === 'draft' ).length;
	const out: string[] = [];
	if ( live ) {
		out.push(
			sprintf(
				/* translators: %d: Number of items. */
				_n(
					'%d item updated: it already applies on Google.',
					'%d items updated: they already apply on Google.',
					live,
					'blubiq'
				),
				live
			)
		);
	}
	if ( draft ) {
		out.push(
			sprintf(
				/* translators: %d: Number of items. */
				_n(
					'%d page saved in the draft: it applies when you publish (it has other unpublished changes or is not yet published).',
					'%d pages saved in the draft: they apply when you publish (they have other unpublished changes or are not yet published).',
					draft,
					'blubiq'
				),
				draft
			)
		);
	}
	for ( const item of results ) {
		if ( item.status === 'error' ) {
			out.push(
				sprintf(
					/* translators: 1: Content ID, 2: Error. */
					__( 'Content %1$d: %2$s', 'blubiq' ),
					item.id,
					item.message
				)
			);
		}
	}
	return out;
}

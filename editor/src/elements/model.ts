




import { __, _n, sprintf } from '../i18n';
import type { ComponentSummary } from '../api/types';
import {
	componentWidgets,
	elementKey,
	groupTintIndex,
	groupWidgets,
	nativeWidgets,
} from '../library/widgets';
import type {
	ElementAccess,
	ElementRole,
	ElementsDraft,
	Person,
	ServerElement,
} from './api';
import { uiLocale } from '../ui/locale';

 
export interface ElementRow extends ServerElement {
	 
	title: string;
	 
	icon: string;
	 
	groupLabel: string;
	 
	tintIndex: number;
	 
	order: number;
}

export interface Filters {
	query: string;
	 
	group: string;
	 
	plugin: string;
	 
	status: '' | 'used' | 'unused' | 'off' | 'limited';
}

export type Sort = 'panel' | 'name' | 'uses-desc' | 'uses-asc';

export const NO_FILTERS: Filters = {
	query: '',
	group: '',
	plugin: '',
	status: '',
};







export function buildRows( elements: ServerElement[] ): ElementRow[] {
	const summaries: ComponentSummary[] = elements
		.filter( ( element ) => element.kind === 'component' )
		.map( ( element ) => ( {
			name: element.name ?? '',
			version: element.version ?? 1,
			title: element.label,
			description: element.description,
			category: element.category ?? '',
			icon: element.icon ?? '',
			tags: element.tags ?? [],
			props: {},
			source: element.source === 'blubiq' ? 'library' : element.source,
			preview: null,
		} ) );
	const widgets = [
		...nativeWidgets( { html: true } ),
		...componentWidgets( summaries ),
	];
	const groups = groupWidgets( widgets );
	const labels = new Map(
		groups.map( ( group ) => [ group.key, group.label ] )
	);
	const order = new Map(
		groups
			.flatMap( ( group ) => group.widgets )
			.map( ( widget, index ) => [ elementKey( widget.key ), index ] )
	);
	const byKey = new Map(
		widgets.map( ( widget ) => [ elementKey( widget.key ), widget ] )
	);
	return elements.map( ( element ) => {
		const widget = byKey.get( element.key );
		const group = widget?.group ?? element.group;
		return {
			...element,
			group,
			title: widget?.label ?? element.label,
			icon: widget?.icon ?? element.icon ?? 'puzzle',
			groupLabel:
				labels.get( group ) ?? group.replace( /^component:/, '' ),
			tintIndex: groupTintIndex( group ),
			order: order.get( element.key ) ?? Number.MAX_SAFE_INTEGER,
		};
	} );
}






export const pluginKey = ( row: Pick< ServerElement, 'source' | 'plugin' > ) =>
	row.source === 'plugin' ? `plugin:${ row.plugin }` : row.source;

 
export const ALL_ACCESS: ElementAccess = { mode: 'all', roles: [], users: [] };







export const accessOf = ( draft: ElementsDraft, key: string ): ElementAccess =>
	draft.access[ key ] ?? ALL_ACCESS;







export const isEnabled = ( draft: ElementsDraft, key: string ): boolean =>
	! draft.disabled.includes( key );








export function filterRows(
	rows: ElementRow[],
	filters: Filters,
	draft: ElementsDraft
): ElementRow[] {
	const q = filters.query.trim().toLowerCase();
	return rows.filter( ( row ) => {
		if ( filters.group && row.group !== filters.group ) {
			return false;
		}
		if ( filters.plugin && pluginKey( row ) !== filters.plugin ) {
			return false;
		}
		if ( filters.status === 'used' && row.uses <= 0 ) {
			return false;
		}
		if ( filters.status === 'unused' && row.uses > 0 ) {
			return false;
		}
		if ( filters.status === 'off' && isEnabled( draft, row.key ) ) {
			return false;
		}
		if (
			filters.status === 'limited' &&
			accessOf( draft, row.key ).mode === 'all'
		) {
			return false;
		}
		return (
			! q ||
			[
				row.title,
				row.label,
				row.groupLabel,
				row.plugin,
				row.key,
				row.description,
				...( row.tags ?? [] ),
			].some( ( text ) => text.toLowerCase().includes( q ) )
		);
	} );
}







export function sortRows( rows: ElementRow[], sort: Sort ): ElementRow[] {
	const byName = ( a: ElementRow, b: ElementRow ) =>
		a.title.localeCompare( b.title, uiLocale(), { sensitivity: 'base' } );
	return [ ...rows ].sort( ( a, b ) => {
		if ( sort === 'name' ) {
			return byName( a, b );
		}
		if ( sort === 'uses-desc' ) {
			return b.uses - a.uses || byName( a, b );
		}
		if ( sort === 'uses-asc' ) {
			return a.uses - b.uses || byName( a, b );
		}
		return a.order - b.order || byName( a, b );
	} );
}






export function normalizeAccess( access: ElementAccess ): ElementAccess {
	return {
		mode: access.mode,
		roles:
			access.mode === 'roles'
				? [ ...new Set( access.roles ) ].sort()
				: [],
		users:
			access.mode === 'users'
				? [ ...new Set( access.users ) ].sort( ( a, b ) => a - b )
				: [],
	};
}






export function draftOf( elements: ServerElement[] ): ElementsDraft {
	const access: Record< string, ElementAccess > = {};
	elements.forEach( ( element ) => {
		if ( element.access.mode !== 'all' ) {
			access[ element.key ] = normalizeAccess( element.access );
		}
	} );
	return {
		disabled: elements
			.filter( ( element ) => ! element.enabled )
			.map( ( element ) => element.key )
			.sort(),
		access,
	};
}







export function sameDraft( a: ElementsDraft, b: ElementsDraft ): boolean {
	const text = ( draft: ElementsDraft ) =>
		JSON.stringify( [
			[ ...draft.disabled ].sort(),
			Object.keys( draft.access )
				.sort()
				.map( ( key ) => [
					key,
					normalizeAccess( draft.access[ key ] ),
				] ),
		] );
	return text( a ) === text( b );
}








export function withEnabled(
	draft: ElementsDraft,
	key: string,
	on: boolean
): ElementsDraft {
	const disabled = draft.disabled.filter( ( item ) => item !== key );
	return { ...draft, disabled: on ? disabled : [ ...disabled, key ].sort() };
}








export function withAccess(
	draft: ElementsDraft,
	key: string,
	access: ElementAccess
): ElementsDraft {
	const next = { ...draft.access };
	if ( access.mode === 'all' ) {
		delete next[ key ];
	} else {
		next[ key ] = normalizeAccess( access );
	}
	return { ...draft, access: next };
}






function shortList( names: string[] ): string {
	if ( names.length <= 3 ) {
		return names.join( ', ' );
	}
	return sprintf(
		/* translators: 1: First names, comma-separated, 2: How many others. */
		__( '%1$s and %2$d others', 'blubiq' ),
		names.slice( 0, 3 ).join( ', ' ),
		names.length - 3
	);
}








export function accessSummary(
	access: ElementAccess,
	roles: ElementRole[],
	people: Map< number, Person >
): string {
	if ( access.mode === 'all' ) {
		return __( 'Everyone who uses the editor', 'blubiq' );
	}
	if ( access.mode === 'roles' ) {
		const names = access.roles.map(
			( key ) => roles.find( ( role ) => role.key === key )?.name ?? key
		);
		return names.length
			? sprintf(
					/* translators: %s: Role names. */
					__( 'Only: %s', 'blubiq' ),
					shortList( names )
				)
			: __( 'Administrators only', 'blubiq' );
	}
	if ( ! access.users.length ) {
		return __( 'Administrators only', 'blubiq' );
	}
	const known = access.users
		.map( ( id ) => people.get( id )?.name )
		.filter( ( name ): name is string => !! name );
	return known.length === access.users.length
		? sprintf(
				/* translators: %s: People's names. */
				__( 'Only: %s', 'blubiq' ),
				shortList( known )
			)
		: sprintf(
				/* translators: %d: Number of people. */
				_n(
					'Only %d person',
					'Only %d people',
					access.users.length,
					'blubiq'
				),
				access.users.length
			);
}








import type { DocNode, Operation } from '../api/types';
import {
	type Breakpoints,
	type DeviceKey,
	valueFor,
} from '../document/responsive';
import { isPerDevice } from '../../../schema/breakpoints';

export type GridKey =
	| 'columns'
	| 'rows'
	| 'autoRows'
	| 'autoColumns'
	| 'columnGap'
	| 'rowGap'
	| 'flow'
	| 'justifyItems'
	| 'alignItems'
	| 'justifyContent'
	| 'alignContent'
	| 'areas'
	| 'masonry'
	| 'equalRows'
	| 'ratio'
	| 'query';

export type ItemKey =
	'column' | 'row' | 'area' | 'justifySelf' | 'alignSelf' | 'subgrid';

 
const SHARED: string[] = [
	'masonry',
	'equalRows',
	'ratio',
	'query',
	'subgrid',
];

 
export const DEFAULT_COLUMNS = 2;

type Rec = Record< string, unknown >;

 
export const gridStyle = ( node: DocNode | null | undefined ): Rec | null => {
	const grid = node?.style?.grid;
	return grid && typeof grid === 'object' && ! Array.isArray( grid )
		? ( grid as Rec )
		: null;
};

 
export const itemStyle = ( node: DocNode | null | undefined ): Rec | null => {
	const item = node?.style?.gridItem;
	return item && typeof item === 'object' && ! Array.isArray( item )
		? ( item as Rec )
		: null;
};

 
export function isGridNode( node: DocNode | null | undefined ): boolean {
	if ( node?.type === 'container' ) {
		return node.props?.layout === 'grid';
	}
	return node?.type === 'section' && gridStyle( node ) !== null;
}









export function withDevice(
	current: unknown,
	device: DeviceKey,
	next: unknown
): unknown {
	if ( isPerDevice( current ) ) {
		const copy: Rec = { ...( current as Rec ) };
		if ( next === undefined ) {
			delete copy[ device ];
		} else {
			copy[ device ] = next;
		}
		const keys = Object.keys( copy );
		if ( ! keys.length ) {
			return undefined;
		}
		return keys.length === 1 && keys[ 0 ] === 'desktop'
			? copy.desktop
			: copy;
	}
	if ( device === 'desktop' ) {
		return next;
	}
	if ( next === undefined ) {
		return current;
	}
	return current === undefined
		? { [ device ]: next }
		: { desktop: current, [ device ]: next };
}






export function mergedColumns( node: DocNode ): unknown {
	const own = gridStyle( node )?.columns;
	const before = node.type === 'container' ? node.props?.columns : undefined;
	if ( before === undefined ) {
		return own;
	}
	if ( own === undefined ) {
		return before;
	}
	const all = {
		...( isPerDevice( before ) ? ( before as Rec ) : { desktop: before } ),
		...( isPerDevice( own ) ? ( own as Rec ) : { desktop: own } ),
	};
	const keys = Object.keys( all );
	return keys.length === 1 && keys[ 0 ] === 'desktop' ? all.desktop : all;
}

 
export function columnsAt(
	node: DocNode,
	device: DeviceKey,
	bp: Breakpoints
): unknown {
	return (
		valueFor( mergedColumns( node ), device, bp ).value ?? DEFAULT_COLUMNS
	);
}

 
export function gridValue(
	node: DocNode,
	key: GridKey,
	device: DeviceKey,
	bp: Breakpoints
): unknown {
	if ( key === 'columns' ) {
		return columnsAt( node, device, bp );
	}
	const value = gridStyle( node )?.[ key ];
	return SHARED.includes( key ) ? value : valueFor( value, device, bp ).value;
}

 
export function itemValue(
	node: DocNode,
	key: ItemKey,
	device: DeviceKey,
	bp: Breakpoints
): unknown {
	const value = itemStyle( node )?.[ key ];
	return SHARED.includes( key ) ? value : valueFor( value, device, bp ).value;
}

 
export function ownOn( value: unknown, device: DeviceKey ): boolean {
	return isPerDevice( value )
		? ( value as Rec )[ device ] !== undefined
		: device === 'desktop' && value !== undefined;
}








export function gridOperation(
	node: DocNode,
	changes: Partial< Record< GridKey, unknown > >,
	device: DeviceKey
): Operation | null {
	const set: Rec = {};
	const unset: string[] = [];
	const grid = gridStyle( node ) ?? {};
	for ( const [ key, next ] of Object.entries( changes ) ) {
		const current = key === 'columns' ? mergedColumns( node ) : grid[ key ];
		const value = SHARED.includes( key )
			? next
			: withDevice( current, device, next );
		if ( value === undefined || value === false ) {
			if ( grid[ key ] !== undefined ) {
				unset.push( `style.grid.${ key }` );
			}
		} else {
			set[ `style.grid.${ key }` ] = value;
		}
		
		if (
			key === 'columns' &&
			node.type === 'container' &&
			node.props?.columns !== undefined
		) {
			unset.push( 'props.columns' );
		}
	}
	return Object.keys( set ).length || unset.length
		? {
				op: 'update',
				nodeId: node.id,
				...( Object.keys( set ).length ? { set } : {} ),
				...( unset.length ? { unset } : {} ),
			}
		: null;
}








export function itemOperation(
	node: DocNode,
	changes: Partial< Record< ItemKey, unknown > >,
	device: DeviceKey
): Operation | null {
	const set: Rec = {};
	const unset: string[] = [];
	const item = itemStyle( node ) ?? {};
	for ( const [ key, next ] of Object.entries( changes ) ) {
		const value = SHARED.includes( key )
			? next
			: withDevice( item[ key ], device, next );
		if ( value === undefined ) {
			if ( item[ key ] !== undefined ) {
				unset.push( `style.gridItem.${ key }` );
			}
		} else {
			set[ `style.gridItem.${ key }` ] = value;
		}
	}
	return Object.keys( set ).length || unset.length
		? {
				op: 'update',
				nodeId: node.id,
				...( Object.keys( set ).length ? { set } : {} ),
				...( unset.length ? { unset } : {} ),
			}
		: null;
}














export function itemAreaAfter(
	value: unknown,
	device: DeviceKey,
	bp: Breakpoints,
	from: string,
	to: string | undefined,
	valid: string[]
): unknown {
	let next = value;
	if ( valueFor( value, device, bp ).value === from ) {
		next = withDevice( value, device, to );
	}
	if ( isPerDevice( next ) ) {
		const kept = Object.entries( next as Rec ).filter( ( [ , name ] ) =>
			valid.includes( String( name ) )
		);
		if ( ! kept.length ) {
			return undefined;
		}
		return kept.length === 1 && kept[ 0 ][ 0 ] === 'desktop'
			? kept[ 0 ][ 1 ]
			: Object.fromEntries( kept );
	}
	return typeof next === 'string' && ! valid.includes( next )
		? undefined
		: next;
}









export function itemRawOperation(
	node: DocNode,
	key: ItemKey,
	value: unknown
): Operation | null {
	const before = itemStyle( node )?.[ key ];
	if ( JSON.stringify( before ) === JSON.stringify( value ) ) {
		return null;
	}
	return value === undefined
		? {
				op: 'update',
				nodeId: node.id,
				unset: [ `style.gridItem.${ key }` ],
			}
		: {
				op: 'update',
				nodeId: node.id,
				set: { [ `style.gridItem.${ key }` ]: value },
			};
}

 
export function parentAreaNames(
	parent: DocNode | null | undefined
): string[] {
	const areas = gridStyle( parent )?.areas;
	const lists = isPerDevice( areas )
		? Object.values( areas as Rec )
		: [ areas ];
	const names: string[] = [];
	for ( const rows of lists ) {
		if ( ! Array.isArray( rows ) ) {
			continue;
		}
		for ( const row of rows ) {
			for ( const cell of String( row ).trim().split( /\s+/ ) ) {
				if ( /^[a-z]/.test( cell ) && ! names.includes( cell ) ) {
					names.push( cell );
				}
			}
		}
	}
	return names;
}

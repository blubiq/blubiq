







import type { DocNode, Operation, ZzDocument } from '../api/types';

interface Entry {
	node: DocNode;
	parentId: string | null;
}

function index( document: ZzDocument ): Map< string, Entry > {
	const map = new Map< string, Entry >();
	const walk = ( node: DocNode, parentId: string | null ) => {
		map.set( node.id, { node, parentId } );
		( node.children ?? [] ).forEach( ( child ) => walk( child, node.id ) );
	};
	walk( document.root, null );
	return map;
}






const FIELDS = [
	'props',
	'style',
	'locks',
	'label',
	'classes',
	'dynamic',
	'conditions',
] as const;

const own = ( n: DocNode ) =>
	JSON.stringify( [
		n.type,
		n.component,
		...FIELDS.map( ( key ) => n[ key ] ),
	] );
const childIds = ( n: DocNode ) =>
	( n.children ?? [] ).map( ( c ) => c.id ).join( ',' );
const same = ( a: DocNode, b: DocNode ) =>
	JSON.stringify( a ) === JSON.stringify( b );
const clone = < T >( value: T ): T => JSON.parse( JSON.stringify( value ) );

export function restoreOperations(
	current: ZzDocument,
	target: ZzDocument
): Operation[] {
	const now = index( current );
	const then = index( target );

	
	const dirty: string[] = [];
	for ( const [ id, entry ] of now ) {
		const old = then.get( id );
		if ( ! old ) {
			if ( entry.parentId ) {
				dirty.push( entry.parentId );
			}
		} else if (
			own( old.node ) !== own( entry.node ) ||
			childIds( old.node ) !== childIds( entry.node )
		) {
			dirty.push( id );
		}
	}
	for ( const [ id, entry ] of then ) {
		if ( ! now.has( id ) ) {
			let parent = entry.parentId;
			while ( parent && ! now.has( parent ) ) {
				parent = then.get( parent )?.parentId ?? null;
			}
			if ( parent ) {
				dirty.push( parent );
			}
		}
	}
	if ( ! dirty.length ) {
		return [];
	}

	
	const path = ( id: string ) => {
		const out: string[] = [];
		for (
			let x: string | null = id;
			x;
			x = now.get( x )?.parentId ?? null
		) {
			out.unshift( x );
		}
		return out;
	};
	let common = path( dirty[ 0 ] );
	for ( const id of dirty.slice( 1 ) ) {
		const other = path( id );
		let i = 0;
		while (
			i < common.length &&
			i < other.length &&
			common[ i ] === other[ i ]
		) {
			i++;
		}
		common = common.slice( 0, i );
	}
	while ( common.length && ! then.has( common[ common.length - 1 ] ) ) {
		common.pop();
	}
	const lowest = common[ common.length - 1 ];

	if ( lowest && lowest !== current.root.id ) {
		return [
			{
				op: 'replace',
				nodeId: lowest,
				node: clone( then.get( lowest )!.node ),
			},
		];
	}
	return restoreRoot( current, target );
}

 
function restoreRoot( current: ZzDocument, target: ZzDocument ): Operation[] {
	const rootId = current.root.id;
	const ops: Operation[] = [];
	const wanted = target.root.children ?? [];
	const wantedIds = new Set( wanted.map( ( s ) => s.id ) );
	const existing = new Map(
		( current.root.children ?? [] ).map( ( s ) => [ s.id, s ] )
	);

	const order = ( current.root.children ?? [] )
		.map( ( s ) => s.id )
		.filter( ( id ) => {
			if ( ! wantedIds.has( id ) ) {
				ops.push( { op: 'delete', nodeId: id } );
				return false;
			}
			return true;
		} );

	wanted.forEach( ( section, i ) => {
		const before = existing.get( section.id );
		if ( ! before ) {
			ops.push( {
				op: 'insert',
				parentId: rootId,
				index: i,
				node: clone( section ),
			} );
			order.splice( i, 0, section.id );
			return;
		}
		if ( order[ i ] !== section.id ) {
			ops.push( {
				op: 'move',
				nodeId: section.id,
				parentId: rootId,
				index: i,
			} );
			order.splice( order.indexOf( section.id ), 1 );
			order.splice( i, 0, section.id );
		}
		if ( ! same( before, section ) ) {
			ops.push( {
				op: 'replace',
				nodeId: section.id,
				node: clone( section ),
			} );
		}
	} );

	if ( own( current.root ) !== own( target.root ) ) {
		const set: Record< string, unknown > = {};
		const unset: string[] = [];
		for ( const key of FIELDS ) {
			const value = target.root[ key ];
			if ( value === undefined ) {
				if ( current.root[ key ] !== undefined ) {
					unset.push( key );
				}
			} else if (
				JSON.stringify( value ) !==
				JSON.stringify( current.root[ key ] )
			) {
				set[ key ] = clone( value );
			}
		}
		ops.push( {
			op: 'update',
			nodeId: rootId,
			...( Object.keys( set ).length ? { set } : {} ),
			...( unset.length ? { unset } : {} ),
		} );
	}
	return ops;
}









import type { DocNode, Operation, ZzDocument } from '../api/types';
import { canContain, type DropPosition, moveOperation } from '../document/move';
import { locate } from '../document/tree';
import type { Rect } from './useNodeRect';

export interface NodeDrop {
	targetId: string;
	position: DropPosition;
	operation: Operation;
	 
	indicator: { kind: 'row' | 'column' | 'box'; rect: Rect };
}

type RectOf = ( id: string ) => Rect | null;

const visible = ( rect: Rect | null ): rect is Rect =>
	!! rect && ( rect.width > 0 || rect.height > 0 );

 
const sameRow = ( a: Rect, b: Rect ) =>
	a.top < b.top + b.height - 1 && b.top < a.top + a.height - 1;

 
const distance = ( rect: Rect, x: number, y: number ) => {
	const dx = Math.max( rect.left - x, 0, x - ( rect.left + rect.width ) );
	const dy = Math.max( rect.top - y, 0, y - ( rect.top + rect.height ) );
	return Math.hypot( dx, dy );
};

 
export const holds = ( rect: Rect | null, x: number, y: number ): boolean =>
	visible( rect ) &&
	x >= rect.left &&
	x <= rect.left + rect.width &&
	y >= rect.top &&
	y <= rect.top + rect.height;

 
const EDGE = 60;
 
const EDGE_SPEED = 18;











export function edgeScroll( y: number, height: number, scale = 1 ): number {
	const edge = EDGE / ( scale || 1 );
	const max = EDGE_SPEED / ( scale || 1 );
	if ( y < edge ) {
		return -Math.min( ( edge - y ) / 3, max );
	}
	if ( y > height - edge ) {
		return Math.min( ( y - ( height - edge ) ) / 3, max );
	}
	return 0;
}















function innermost(
	node: DocNode,
	type: string,
	x: number,
	y: number,
	rectOf: RectOf,
	skipId: string | null
): DocNode {
	let current = node;
	for ( let depth = 0; depth < 32; depth++ ) {
		const children = ( current.children ?? [] )
			.map( ( child ) => ( { child, rect: rectOf( child.id ) } ) )
			.filter( ( item ): item is { child: DocNode; rect: Rect } =>
				visible( item.rect )
			);
		const next = children.find(
			( { child, rect } ) =>
				child.id !== skipId &&
				canContain( child.type, type ) &&
				x >= rect.left &&
				x <= rect.left + rect.width &&
				( ( y >= rect.top && y <= rect.top + rect.height ) ||
					children.some(
						( other ) =>
							other.child !== child && sameRow( other.rect, rect )
					) )
		);
		if ( ! next ) {
			return current;
		}
		current = next.child;
	}
	return current;
}

 
function beside(
	siblings: DocNode[],
	index: number,
	rectOf: RectOf,
	x: number,
	y: number
): Pick< NodeDrop, 'position' | 'indicator' > | null {
	const rect = rectOf( siblings[ index ].id );
	if ( ! visible( rect ) ) {
		return null;
	}
	const others = siblings
		.filter( ( _, i ) => i !== index )
		.map( ( s ) => rectOf( s.id ) )
		.filter( visible );
	const horizontal = others.some( ( other ) => sameRow( other, rect ) );
	const before = horizontal
		? x < rect.left + rect.width / 2
		: y < rect.top + rect.height / 2;
	const neighbour = rectOf(
		siblings[ index + ( before ? -1 : 1 ) ]?.id ?? ''
	);
	const near =
		visible( neighbour ) &&
		( horizontal
			? sameRow( neighbour, rect )
			: ! sameRow( neighbour, rect ) )
			? neighbour
			: null;

	if ( horizontal ) {
		const edge = before ? rect.left : rect.left + rect.width;
		const gapEdge = near && ( before ? near.left + near.width : near.left );
		return {
			position: before ? 'before' : 'after',
			indicator: {
				kind: 'column',
				rect: {
					top: rect.top,
					left: near ? ( edge + ( gapEdge as number ) ) / 2 : edge,
					width: 0,
					height: rect.height,
				},
			},
		};
	}
	const edge = before ? rect.top : rect.top + rect.height;
	const gapEdge = near && ( before ? near.top + near.height : near.top );
	return {
		position: before ? 'before' : 'after',
		indicator: {
			kind: 'row',
			rect: {
				top: near ? ( edge + ( gapEdge as number ) ) / 2 : edge,
				left: rect.left,
				width: rect.width,
				height: 0,
			},
		},
	};
}

 
export interface Spot {
	targetId: string;
	position: DropPosition;
	indicator: NodeDrop[ 'indicator' ];
}








export function dropSpot(
	document: ZzDocument,
	type: string,
	underId: string,
	point: { x: number; y: number },
	rectOf: RectOf,
	skipId: string | null
): Spot | null {
	
	const chain: { node: DocNode; parent: DocNode | null; index: number }[] =
		[];
	let current = locate( document, underId );
	while ( current ) {
		chain.push( current );
		if ( current.node.id === skipId ) {
			
			return null;
		}
		current = current.parent ? locate( document, current.parent.id ) : null;
	}
	if ( ! chain.length ) {
		return null;
	}
	const spot = (
		targetId: string,
		found: Pick< NodeDrop, 'position' | 'indicator' > | null
	): Spot | null => ( found ? { targetId, ...found } : null );

	
	
	if ( canContain( chain[ 0 ].node.type, type ) ) {
		const under = innermost(
			chain[ 0 ].node,
			type,
			point.x,
			point.y,
			rectOf,
			skipId
		);
		const children = ( under.children ?? [] ).filter( ( child ) =>
			visible( rectOf( child.id ) )
		);
		if ( ! children.length ) {
			const rect = rectOf( under.id );
			return rect
				? spot( under.id, {
						position: 'inside',
						indicator: { kind: 'box', rect },
					} )
				: null;
		}
		const nearest = children.reduce( ( best, child ) =>
			distance( rectOf( child.id )!, point.x, point.y ) <
			distance( rectOf( best.id )!, point.x, point.y )
				? child
				: best
		);
		const siblings = under.children ?? [];
		return spot(
			nearest.id,
			beside(
				siblings,
				siblings.indexOf( nearest ),
				rectOf,
				point.x,
				point.y
			)
		);
	}

	
	for ( const link of chain ) {
		if ( link.parent && canContain( link.parent.type, type ) ) {
			return spot(
				link.node.id,
				beside(
					link.parent.children ?? [],
					link.index,
					rectOf,
					point.x,
					point.y
				)
			);
		}
	}
	return null;
}





export function nodeDrop(
	document: ZzDocument | null,
	dragId: string,
	underId: string,
	point: { x: number; y: number },
	rectOf: RectOf
): NodeDrop | null {
	const drag = document && locate( document, dragId );
	if ( ! document || ! drag?.parent ) {
		return null;
	}
	const found = dropSpot(
		document,
		drag.node.type,
		underId,
		point,
		rectOf,
		dragId
	);
	const operation =
		found &&
		moveOperation( document, dragId, found.targetId, found.position );
	return found && operation ? { ...found, operation } : null;
}

 
export interface NewNodeDrop {
	parentId: string;
	index: number;
	indicator: NodeDrop[ 'indicator' ];
}





export function newNodeDrop(
	document: ZzDocument | null,
	type: string,
	underId: string,
	point: { x: number; y: number },
	rectOf: RectOf
): NewNodeDrop | null {
	const found =
		document && dropSpot( document, type, underId, point, rectOf, null );
	const place = document && found ? spotPlace( document, found ) : null;
	return place && found ? { ...place, indicator: found.indicator } : null;
}








export function spotPlace(
	document: ZzDocument,
	spot: Pick< Spot, 'targetId' | 'position' >
): { parentId: string; index: number } | null {
	const target = locate( document, spot.targetId );
	if ( ! target ) {
		return null;
	}
	if ( spot.position === 'inside' ) {
		return {
			parentId: target.node.id,
			index: target.node.children?.length ?? 0,
		};
	}
	return target.parent
		? {
				parentId: target.parent.id,
				index: target.index + ( spot.position === 'after' ? 1 : 0 ),
			}
		: null;
}

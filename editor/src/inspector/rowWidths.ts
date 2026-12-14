






import type { DocNode, Operation } from '../api/types';
import type { Breakpoints, DeviceKey } from '../document/responsive';
import { valueFor } from '../document/responsive';
import { getPath, styleUpdate } from './styleFields';
import { parseNumber } from './units';

 
export const MIN_PERCENT = 5;

const round = ( value: number ) => Math.round( value * 10 ) / 10;

export interface Row {
	 
	ids: string[];
	 
	index: number;
	 
	widths: Array< number | undefined >;
}









export function fitRow(
	value: number,
	row: Row,
	side: 'left' | 'right' = 'right'
): { value: number; widths: Array< number | undefined > } {
	const widths = [ ...row.widths ];
	const others = widths.reduce< number >(
		( sum, width, i ) =>
			i === row.index || width === undefined ? sum : sum + width,
		0
	);
	let excess = round( Math.min( value, 100 ) + others - 100 );
	if ( excess <= 0 ) {
		return { value: round( Math.min( value, 100 ) ), widths };
	}
	const after = widths.map( ( _, i ) => i ).filter( ( i ) => i > row.index );
	const before = widths
		.map( ( _, i ) => i )
		.filter( ( i ) => i < row.index )
		.reverse();
	for ( const i of side === 'right'
		? [ ...after, ...before ]
		: [ ...before, ...after ] ) {
		const width = widths[ i ];
		if ( width === undefined || excess <= 0 ) {
			continue;
		}
		const cut = Math.min( excess, Math.max( 0, width - MIN_PERCENT ) );
		widths[ i ] = round( width - cut );
		excess = round( excess - cut );
	}
	return { value: round( Math.min( value, 100 ) - excess ), widths };
}










export function rowOf(
	parent: DocNode,
	index: number,
	device: DeviceKey,
	bp?: Breakpoints
): Row {
	const children = parent.children ?? [];
	return {
		ids: children.map( ( child ) => child.id ),
		index,
		widths: children.map( ( child ) => {
			const width = parseNumber(
				valueFor( getPath( child.style, 'width' ), device, bp ).value
			);
			return width?.unit === '%' ? width.amount : undefined;
		} ),
	};
}









export function rowOperations(
	parent: DocNode,
	row: Row,
	widths: Array< number | undefined >,
	device: DeviceKey
): Operation[] {
	return ( parent.children ?? [] ).flatMap( ( child, i ) => {
		if ( i === row.index || widths[ i ] === row.widths[ i ] ) {
			return [];
		}
		const update = styleUpdate(
			child.style,
			'width',
			true,
			device,
			`${ widths[ i ] }%`
		);
		return update.set || update.unset
			? [ { op: 'update' as const, nodeId: child.id, ...update } ]
			: [];
	} );
}







export function inRow( el: HTMLElement ): boolean {
	const parent = el.parentElement;
	const view = el.ownerDocument.defaultView;
	if ( ! parent || ! view ) {
		return false;
	}
	const css = view.getComputedStyle( parent );
	return (
		css.display.endsWith( 'flex' ) &&
		css.flexDirection.startsWith( 'row' ) &&
		css.flexWrap === 'nowrap'
	);
}






import { __ } from '../i18n';
import type { DocNode, Operation } from '../api/types';
import type { DeviceKey } from '../document/responsive';
import { gridOperation, gridStyle, itemStyle } from './model';

export interface GridPreset {
	id: string;
	label: string;
	 
	columns?: number | string;
	 
	bento?: {
		columns: Record< string, number | string >;
		autoRows: string;
		areas: Record< string, string[] >;
	};
	 
	thumb: { columns: string; cells: number; areas?: string[] };
}

const stack = ( areas: string[] ) =>
	Array.from(
		new Set(
			areas
				.join( ' ' )
				.split( /\s+/ )
				.filter( ( c ) => c !== '.' )
		)
	);

 
const BENTO_ROWS = 'minmax(160px, auto)';

const bento = ( columns: number, areas: string[] ): GridPreset[ 'bento' ] => ( {
	columns: { desktop: columns, mobile: 1 },
	autoRows: BENTO_ROWS,
	areas: { desktop: areas, mobile: stack( areas ) },
} );

export function gridPresets(): GridPreset[] {
	return [
		{
			id: 'equal-2',
			label: __( 'Two equal columns', 'blubiq' ),
			columns: 2,
			thumb: { columns: '1fr 1fr', cells: 4 },
		},
		{
			id: 'equal-3',
			label: __( 'Three equal columns', 'blubiq' ),
			columns: 3,
			thumb: { columns: 'repeat(3, 1fr)', cells: 6 },
		},
		{
			id: 'equal-4',
			label: __( 'Four equal columns', 'blubiq' ),
			columns: 4,
			thumb: { columns: 'repeat(4, 1fr)', cells: 8 },
		},
		{
			id: 'two-one',
			label: __( 'Two thirds and one third (2:1)', 'blubiq' ),
			columns: '2fr 1fr',
			thumb: { columns: '2fr 1fr', cells: 4 },
		},
		{
			id: 'one-two',
			label: __( 'One third and two thirds (1:2)', 'blubiq' ),
			columns: '1fr 2fr',
			thumb: { columns: '1fr 2fr', cells: 4 },
		},
		{
			id: 'one-two-one',
			label: __( 'Wide center (1:2:1)', 'blubiq' ),
			columns: '1fr 2fr 1fr',
			thumb: { columns: '1fr 2fr 1fr', cells: 6 },
		},
		{
			id: 'sidebar-left',
			label: __( 'Sidebar on the left (300 px)', 'blubiq' ),
			columns: '300px 1fr',
			thumb: { columns: '1fr 3fr', cells: 4 },
		},
		{
			id: 'sidebar-right',
			label: __( 'Sidebar on the right (300 px)', 'blubiq' ),
			columns: '1fr 300px',
			thumb: { columns: '3fr 1fr', cells: 4 },
		},
		{
			id: 'cards',
			label: __(
				'Cards: they wrap on their own (at least 240 px)',
				'blubiq'
			),
			columns: 'repeat(auto-fit, minmax(240px, 1fr))',
			thumb: { columns: 'repeat(5, 1fr)', cells: 8 },
		},
		{
			id: 'bento-hero',
			label: __( 'Bento: one large and four small', 'blubiq' ),
			bento: bento( 4, [ 'a a b c', 'a a d e' ] ),
			thumb: {
				columns: 'repeat(4, 1fr)',
				cells: 5,
				areas: [ 'a a b c', 'a a d e' ],
			},
		},
		{
			id: 'bento-strip',
			label: __( 'Bento: alternating wide and narrow', 'blubiq' ),
			bento: bento( 3, [ 'a a b', 'c d d' ] ),
			thumb: {
				columns: 'repeat(3, 1fr)',
				cells: 4,
				areas: [ 'a a b', 'c d d' ],
			},
		},
		{
			id: 'bento-tall',
			label: __( 'Bento: one tall on the left', 'blubiq' ),
			bento: bento( 3, [ 'a b b', 'a c d' ] ),
			thumb: {
				columns: 'repeat(3, 1fr)',
				cells: 4,
				areas: [ 'a b b', 'a c d' ],
			},
		},
		{
			id: 'bento-magazine',
			label: __( 'Bento: magazine', 'blubiq' ),
			bento: bento( 3, [ 'a a b', 'a a c', 'd e f' ] ),
			thumb: {
				columns: 'repeat(3, 1fr)',
				cells: 6,
				areas: [ 'a a b', 'a a c', 'd e f' ],
			},
		},
	];
}










export function presetOperations(
	node: DocNode,
	preset: GridPreset,
	device: DeviceKey
): Operation[] {
	const ops: Operation[] = [];
	const layout: Operation | null =
		node.type === 'container' && node.props?.layout !== 'grid'
			? { op: 'update', nodeId: node.id, set: { 'props.layout': 'grid' } }
			: null;
	if ( preset.bento ) {
		const set: Record< string, unknown > = {
			'style.grid.columns': preset.bento.columns,
			'style.grid.autoRows': preset.bento.autoRows,
			'style.grid.areas': preset.bento.areas,
		};
		if ( layout?.op === 'update' ) {
			Object.assign( set, layout.set );
		}
		ops.push( {
			op: 'update',
			nodeId: node.id,
			set,
			...( node.type === 'container' && node.props?.columns !== undefined
				? { unset: [ 'props.columns' ] }
				: {} ),
		} );
		const names = stack( preset.bento.areas.desktop );
		( node.children ?? [] )
			.slice( 0, names.length )
			.forEach( ( child, i ) => {
				const item = child.style?.gridItem as
					Record< string, unknown > | undefined;
				ops.push( {
					op: 'update',
					nodeId: child.id,
					set: { 'style.gridItem.area': names[ i ] },
					...( item?.column !== undefined || item?.row !== undefined
						? {
								unset: [
									...( item?.column !== undefined
										? [ 'style.gridItem.column' ]
										: [] ),
									...( item?.row !== undefined
										? [ 'style.gridItem.row' ]
										: [] ),
								],
							}
						: {} ),
				} );
			} );
		return ops;
	}
	if ( layout ) {
		ops.push( layout );
	}
	
	const style = gridStyle( node );
	if ( style?.areas !== undefined ) {
		ops.push( ...clearAreasOperations( node ) );
		if ( style.autoRows === BENTO_ROWS ) {
			ops.push( {
				op: 'update',
				nodeId: node.id,
				unset: [ 'style.grid.autoRows' ],
			} );
		}
	}
	const op = gridOperation( node, { columns: preset.columns }, device );
	if ( op ) {
		ops.push( op );
	}
	return ops;
}

 
export function currentPreset(
	presets: GridPreset[],
	node: DocNode,
	columns: unknown
): string | undefined {
	const areas = gridStyle( node )?.areas;
	return presets.find( ( preset ) =>
		preset.bento
			? JSON.stringify( preset.bento.areas ) === JSON.stringify( areas )
			: ! areas && preset.columns === columns
	)?.id;
}

 
export function clearAreasOperations( node: DocNode ): Operation[] {
	const ops: Operation[] = [];
	if ( gridStyle( node )?.areas !== undefined ) {
		ops.push( {
			op: 'update',
			nodeId: node.id,
			unset: [ 'style.grid.areas' ],
		} );
	}
	for ( const child of node.children ?? [] ) {
		if ( itemStyle( child )?.area !== undefined ) {
			ops.push( {
				op: 'update',
				nodeId: child.id,
				unset: [ 'style.gridItem.area' ],
			} );
		}
	}
	return ops;
}








import { __ } from '../i18n';
import type { DocNode } from '../api/types';

export interface Structure {
	key: string;
	label: string;
	 
	widths?: number[];
	 
	rows?: number[];
}

export const structures = (): Structure[] => [
	{
		key: '100',
		label: __( 'Section', 'blubiq' ),
		widths: [ 100 ],
	},
	{
		key: '50-50',
		label: __( 'Two columns', 'blubiq' ),
		widths: [ 50, 50 ],
	},
	{
		key: '33-33-33',
		label: __( 'Three columns', 'blubiq' ),
		widths: [ 33.33, 33.33, 33.33 ],
	},
	{
		key: '25-25-25-25',
		label: __( 'Four columns', 'blubiq' ),
		widths: [ 25, 25, 25, 25 ],
	},
	{
		key: '33-66',
		label: __( 'One third and two thirds', 'blubiq' ),
		widths: [ 33.33, 66.67 ],
	},
	{
		key: '66-33',
		label: __( 'Two thirds and one third', 'blubiq' ),
		widths: [ 66.67, 33.33 ],
	},
	{
		key: '25-75',
		label: __( 'One quarter and three quarters', 'blubiq' ),
		widths: [ 25, 75 ],
	},
	{
		key: '75-25',
		label: __( 'Three quarters and one quarter', 'blubiq' ),
		widths: [ 75, 25 ],
	},
	{
		key: '25-50-25',
		label: __( 'Wide column in the center', 'blubiq' ),
		widths: [ 25, 50, 25 ],
	},
	{
		key: '20x5',
		label: __( 'Five columns', 'blubiq' ),
		widths: [ 20, 20, 20, 20, 20 ],
	},
	{
		key: 'rows-1-2',
		label: __( 'One on top and two below', 'blubiq' ),
		rows: [ 1, 2 ],
	},
	{
		key: 'rows-2-1',
		label: __( 'Two on top and one below', 'blubiq' ),
		rows: [ 2, 1 ],
	},
	{
		key: 'rows-2-2',
		label: __( 'Two on top and two below', 'blubiq' ),
		rows: [ 2, 2 ],
	},
	{
		key: 'rows-3-3',
		label: __( 'Three on top and three below', 'blubiq' ),
		rows: [ 3, 3 ],
	},
];

 
export const ROW_STYLE = {
	wrap: false,
	align: 'stretch',
	direction: { mobile: 'column' },
};

 
export const columnWidth = ( width: number ) => ( {
	desktop: `${ Number( width.toFixed( 2 ) ) }%`,
	mobile: '100%',
} );

const column = ( id: string, width?: number ): DocNode => ( {
	id,
	type: 'container',
	props: {},
	...( width && width < 100
		? { style: { width: columnWidth( width ) } }
		: {} ),
	children: [],
} );

 
export function structureNode( structure: Structure ): DocNode {
	let body: DocNode;
	if ( structure.rows ) {
		
		body = {
			id: 'n_struct_rows',
			type: 'container',
			props: { layout: 'stack' },
			children: structure.rows.map( ( count, r ) =>
				count < 2
					? column( `n_struct_${ r }_0` )
					: {
							id: `n_struct_${ r }`,
							type: 'container',
							props: { layout: 'row' },
							style: { ...ROW_STYLE },
							children: Array.from( { length: count }, ( _, i ) =>
								column( `n_struct_${ r }_${ i }`, 100 / count )
							),
						}
			),
		};
	} else if ( ( structure.widths ?? [] ).length < 2 ) {
		body = column( 'n_struct_0' );
	} else {
		
		body = {
			id: 'n_struct_row',
			type: 'container',
			props: { layout: 'row' },
			style: { ...ROW_STYLE },
			children: ( structure.widths ?? [] ).map( ( width, i ) =>
				column( `n_struct_${ i }`, width )
			),
		};
	}
	return {
		id: 'n_struct',
		type: 'section',
		label: structure.label,
		props: {},
		children: [ body ],
	};
}

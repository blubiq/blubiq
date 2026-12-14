






import { __, sprintf, _x } from '../i18n';
import type { DocNode, Operation } from '../api/types';
import type { DeviceKey } from '../document/responsive';
import { styleAccess } from '../document/permissions';
import { useBreakpoints } from '../document/useBreakpoints';
import { ResponsiveField } from '../components/DeviceMark';
import { Field } from '../inspector/Field';
import { Details } from '../ui/Collapse';
import { GroupGuide } from '../components/GroupGuide';
import { useEditorStore } from '../store';
import type { Placement } from './geometry';
import { placementText } from './geometry';
import {
	isGridNode,
	type ItemKey,
	itemOperation,
	itemValue,
	parentAreaNames,
} from './model';
import './grid.css';

type Run = ( operations: Operation[], label: string ) => void;

const ITEMS = () => [
	{ value: 'start', label: __( 'Start', 'blubiq' ) },
	{ value: 'center', label: _x( 'Center', 'noun, grid position', 'blubiq' ) },
	{ value: 'end', label: __( 'Finish', 'blubiq' ) },
	{ value: 'stretch', label: __( 'Span', 'blubiq' ) },
];

 
export function withPlacement(
	current: Placement | undefined,
	patch: Partial< Record< keyof Placement, number | undefined > >
): Placement | undefined {
	const next: Placement = { ...( current ?? {} ) };
	for ( const [ key, value ] of Object.entries( patch ) as [
		keyof Placement,
		number | undefined,
	][] ) {
		if ( value === undefined || value === 0 ) {
			delete next[ key ];
		} else {
			next[ key ] = value;
		}
	}
	for ( const key of Object.keys( next ) as ( keyof Placement )[] ) {
		if ( next[ key ] === undefined ) {
			delete next[ key ];
		}
	}
	
	if ( next.start !== undefined && next.end !== undefined ) {
		delete next.span;
	}
	return Object.keys( next ).length ? next : undefined;
}

export function GridItemPanel( {
	node,
	parent,
	device,
	run,
}: {
	node: DocNode;
	parent: DocNode | null;
	device: DeviceKey;
	run: Run;
} ) {
	const level = useEditorStore( ( s ) => s.level );
	const bp = useBreakpoints();
	if ( ! parent || ! isGridNode( parent ) ) {
		return null;
	}
	const access = styleAccess( level, node, 'gridItem', 'design' );
	if ( access === 'hidden' ) {
		return null;
	}
	const locked = access === 'locked';
	const value = ( key: ItemKey ) => itemValue( node, key, device, bp );
	const change = (
		changes: Partial< Record< ItemKey, unknown > >,
		label: string
	) => {
		const op = itemOperation( node, changes, device );
		if ( op ) {
			run(
				[ op ],
				sprintf(
					/* translators: %s: Field name. */
					__( 'In the grid: %s', 'blubiq' ),
					label
				)
			);
		}
	};
	const column = value( 'column' ) as Placement | undefined;
	const row = value( 'row' ) as Placement | undefined;
	const full = column?.start === 1 && column?.end === -1;
	const names = parentAreaNames( parent );
	const area = value( 'area' );

	const lineFields = (
		key: 'column' | 'row',
		current: Placement | undefined
	) => {
		const columns = key === 'column';
		return (
			<>
				<ResponsiveField active>
					<Field
						name={ `grid-${ key }-start` }
						def={ {
							type: 'number',
							label: columns
								? __( 'Start column', 'blubiq' )
								: __( 'Start row', 'blubiq' ),
							help: __(
								'The number of the line it starts from (you see them in the canvas); 0 or empty: wherever, after the others.',
								'blubiq'
							),
							min: 0,
							max: 12,
						} }
						value={ current?.start ?? 0 }
						onChange={ ( next ) =>
							change(
								{
									[ key ]: withPlacement( current, {
										start:
											typeof next === 'number'
												? Math.round( next )
												: undefined,
									} ),
								},
								columns
									? __( 'Start column', 'blubiq' )
									: __( 'Start row', 'blubiq' )
							)
						}
					/>
				</ResponsiveField>
				<ResponsiveField active>
					<Field
						name={ `grid-${ key }-span` }
						def={ {
							type: 'number',
							label: columns
								? __( 'Columns spanned', 'blubiq' )
								: __( 'Rows spanned', 'blubiq' ),
							min: 1,
							max: 12,
						} }
						value={ current?.span ?? 1 }
						onChange={ ( next ) =>
							change(
								{
									[ key ]: withPlacement(
										{ ...current, end: undefined },
										{
											span:
												typeof next === 'number' &&
												next > 1
													? Math.round( next )
													: undefined,
										}
									),
								},
								columns
									? __( 'Columns spanned', 'blubiq' )
									: __( 'Rows spanned', 'blubiq' )
							)
						}
					/>
				</ResponsiveField>
			</>
		);
	};

	return (
		<Details
			className="zz-style__group zz-grid-panel"
			summaryClassName="zz-style__title"
			summary={ __( 'In the grid', 'blubiq' ) }
			aside={ <GroupGuide title={ __( 'In the grid', 'blubiq' ) } /> }
			
			defaultOpen={ false }
		>
			<fieldset
				className={ `zz-style__fields${ locked ? ' zz-field-locked' : '' }` }
				disabled={ locked }
			>
				{ ( column || row ) && (
					<p className="zz-grid-panel__note">
						{ sprintf(
							/* translators: 1: Columns, 2: Rows (as in CSS, e.g. 1 / span 2). */
							__( 'Columns: %1$s · Rows: %2$s', 'blubiq' ),
							placementText( column ) ||
								__( 'wherever', 'blubiq' ),
							placementText( row ) || __( 'wherever', 'blubiq' )
						) }
					</p>
				) }
				<ResponsiveField active>
					<Field
						name="grid-full"
						def={ {
							type: 'toggle',
							label: __( 'The full width of the grid', 'blubiq' ),
							help: __(
								'From the first to the last column, for example a heading above the cards.',
								'blubiq'
							),
						} }
						value={ full }
						onChange={ ( next ) =>
							change(
								{
									column: next
										? { start: 1, end: -1 }
										: undefined,
								},
								__( 'Full width', 'blubiq' )
							)
						}
					/>
				</ResponsiveField>
				{ ! full && lineFields( 'column', column ) }
				{ lineFields( 'row', row ) }
				{ names.length > 0 && (
					<ResponsiveField active>
						<Field
							name="grid-area"
							def={ {
								type: 'select',
								label: __( 'Area', 'blubiq' ),
								help: __(
									'A named area of the grid: the element fills all of it, in place of columns and rows.',
									'blubiq'
								),
								options: [
									{
										value: '',
										label: _x(
											'None',
											'feminine',
											'blubiq'
										),
									},
									...names.map( ( name ) => ( {
										value: name,
										label: name,
									} ) ),
								],
							} }
							value={ area ?? '' }
							onChange={ ( next ) =>
								change(
									{ area: next || undefined },
									__( 'Area', 'blubiq' )
								)
							}
						/>
					</ResponsiveField>
				) }
				<ResponsiveField active>
					<Field
						name="justifySelf"
						def={ {
							type: 'select',
							label: __( 'In its cell, horizontally', 'blubiq' ),
							options: ITEMS(),
						} }
						value={ value( 'justifySelf' ) }
						onChange={ ( next ) =>
							change(
								{ justifySelf: next },
								__( 'Horizontally', 'blubiq' )
							)
						}
					/>
				</ResponsiveField>
				<ResponsiveField active>
					<Field
						name="alignSelf"
						def={ {
							type: 'select',
							label: __( 'In its cell, vertically', 'blubiq' ),
							options: ITEMS(),
						} }
						value={ value( 'alignSelf' ) }
						onChange={ ( next ) =>
							change(
								{ alignSelf: next },
								__( 'Vertically', 'blubiq' )
							)
						}
					/>
				</ResponsiveField>
				{ node.type === 'container' && (
					<Field
						name="grid-subgrid"
						def={ {
							type: 'select',
							label: __( 'Subgrid', 'blubiq' ),
							help: __(
								'This container’s elements align to the columns or rows of the surrounding grid: for example headings and prices of neighboring cards at the same height.',
								'blubiq'
							),
							options: [
								{ value: '', label: __( 'No', 'blubiq' ) },
								{
									value: 'columns',
									label: __( 'Columns', 'blubiq' ),
								},
								{
									value: 'rows',
									label: __( 'Rows', 'blubiq' ),
								},
								{
									value: 'both',
									label: __( 'Both', 'blubiq' ),
								},
							],
						} }
						value={ value( 'subgrid' ) ?? '' }
						onChange={ ( next ) =>
							change(
								{ subgrid: next || undefined },
								__( 'Subgrid', 'blubiq' )
							)
						}
					/>
				) }
			</fieldset>
		</Details>
	);
}

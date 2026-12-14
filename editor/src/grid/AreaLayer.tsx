








import { useEffect, useMemo, useRef, useState } from 'react';
import { __, sprintf, _x } from '../i18n';
import type { DocNode, Operation } from '../api/types';
import type { Breakpoints, DeviceKey } from '../document/responsive';
import { typeLabel } from '../canvas/nodes';
import { Icon } from '../ui/Icon';
import { Select } from '../ui/Select';
import { Tooltip } from '../ui/Tooltip';
import {
	type AreaMatrix,
	type AreaProblem,
	areaBoxes,
	areaProblem,
	fitAreas,
	hasAreas,
	nextAreaName,
	paintArea,
	removeArea,
	renameArea,
	serializeAreas,
} from './areas';
import { type Band, type Cell, cellsBox, trackAt } from './geometry';
import {
	gridOperation,
	gridStyle,
	itemAreaAfter,
	itemOperation,
	itemRawOperation,
	itemStyle,
	parentAreaNames,
	withDevice,
} from './model';

 
export function problemText( problem: AreaProblem ): string {
	switch ( problem.code ) {
		case 'name':
			return __(
				'Invalid name: use lowercase letters, digits and hyphens, starting with a letter.',
				'blubiq'
			);
		case 'taken':
			return sprintf(
				/* translators: %s: Area name. */
				__(
					'There’s already an area “%s”: choose another name.',
					'blubiq'
				),
				problem.name
			);
		case 'overlap':
			return sprintf(
				/* translators: %s: Name of the area that already exists. */
				__(
					'These cells already belong to the area “%s”: areas can’t overlap. Draw on free cells or remove that area first.',
					'blubiq'
				),
				problem.name
			);
		default:
			return __( 'The area must fit inside the grid cells.', 'blubiq' );
	}
}

 
const childName = ( node: DocNode, index: number ) =>
	`${ index + 1 }. ${ node.label || typeLabel( node.type ) }`;

interface Naming {
	from: Cell;
	to: Cell;
	name: string;
	 
	keep: string;
	error: string;
}

export function AreaLayer( {
	grid,
	columns,
	rows,
	matrix,
	device,
	bp,
	scale,
	docs: frames,
	apply,
	onExit,
}: {
	grid: DocNode;
	columns: Band[];
	rows: Band[];
	 
	matrix: AreaMatrix | null;
	device: DeviceKey;
	bp: Breakpoints;
	scale: number;
	 
	docs: Document[];
	apply: ( ops: Operation[], label: string ) => void;
	onExit: () => void;
} ) {
	const [ draft, setDraft ] = useState< { from: Cell; to: Cell } | null >(
		null
	);
	const [ naming, setNaming ] = useState< Naming | null >( null );
	const [ message, setMessage ] = useState( '' );
	
	const docs = useMemo(
		() => Array.from( new Set( [ document, ...frames ] ) ),
		[ frames ]
	);
	const busy = useRef( false );
	busy.current = !! draft || !! naming;

	
	useEffect( () => {
		const onKey = ( event: KeyboardEvent ) => {
			if ( event.key === 'Escape' && ! busy.current ) {
				onExit();
			}
		};
		docs.forEach( ( d ) => d.addEventListener( 'keydown', onKey ) );
		return () =>
			docs.forEach( ( d ) => d.removeEventListener( 'keydown', onKey ) );
	}, [ docs, onExit ] );

	const cells = fitAreas( matrix, rows.length, columns.length );
	const children = grid.children ?? [];

	 
	const write = (
		next: AreaMatrix,
		label: string,
		renamed?: { from: string; to: string | undefined }
	) => {
		const rowsValue = hasAreas( next ) ? serializeAreas( next ) : undefined;
		const ops: Operation[] = [];
		const op = gridOperation( grid, { areas: rowsValue }, device );
		if ( op ) {
			ops.push( op );
		}
		if ( renamed ) {
			const own = gridStyle( grid ) ?? {};
			const valid = parentAreaNames( {
				...grid,
				style: {
					...grid.style,
					grid: {
						...own,
						areas: withDevice( own.areas, device, rowsValue ),
					},
				},
			} );
			for ( const child of children ) {
				const before = itemStyle( child )?.area;
				if ( before === undefined ) {
					continue;
				}
				const fix = itemRawOperation(
					child,
					'area',
					itemAreaAfter(
						before,
						device,
						bp,
						renamed.from,
						renamed.to,
						valid
					)
				);
				if ( fix ) {
					ops.push( fix );
				}
			}
		}
		if ( ops.length ) {
			apply( ops, label );
		}
	};

	 
	const cellOf = (
		event: { clientX: number; clientY: number },
		layer: HTMLElement
	): Cell => {
		const rect = layer.getBoundingClientRect();
		const ratio = scale || 1;
		return {
			column: trackAt( columns, ( event.clientX - rect.left ) / ratio ),
			row: trackAt( rows, ( event.clientY - rect.top ) / ratio ),
		};
	};

	const onPointerDown = ( event: React.PointerEvent< HTMLElement > ) => {
		if ( event.button !== 0 || naming ) {
			return;
		}
		event.preventDefault();
		event.stopPropagation();
		const layer = event.currentTarget;
		const from = cellOf( event, layer );
		let to = from;
		setDraft( { from, to } );
		setMessage( '' );
		try {
			layer.setPointerCapture( event.pointerId );
		} catch {
			
		}
		const onMove = ( e: PointerEvent ) => {
			to = cellOf( e, layer );
			setDraft( { from, to } );
		};
		const onKey = ( e: KeyboardEvent ) => {
			if ( e.key === 'Escape' ) {
				e.stopPropagation();
				stop( false );
			}
		};
		const stop = ( save: boolean ) => {
			layer.removeEventListener( 'pointermove', onMove );
			layer.removeEventListener( 'pointerup', onUp );
			layer.removeEventListener( 'pointercancel', onCancel );
			docs.forEach( ( d ) =>
				d.removeEventListener( 'keydown', onKey, true )
			);
			if ( layer.hasPointerCapture?.( event.pointerId ) ) {
				layer.releasePointerCapture( event.pointerId );
			}
			setDraft( null );
			if ( ! save ) {
				return;
			}
			const name = nextAreaName( cells );
			const problem = areaProblem( cells, from, to, name );
			if ( problem ) {
				setMessage( problemText( problem ) );
				return;
			}
			setNaming( { from, to, name, keep: '', error: '' } );
		};
		const onUp = () => stop( true );
		const onCancel = () => stop( false );
		layer.addEventListener( 'pointermove', onMove );
		layer.addEventListener( 'pointerup', onUp );
		layer.addEventListener( 'pointercancel', onCancel );
		docs.forEach( ( d ) => d.addEventListener( 'keydown', onKey, true ) );
	};

	const save = () => {
		if ( ! naming ) {
			return;
		}
		const name = naming.name.trim();
		if ( naming.keep && name === naming.keep ) {
			setNaming( null );
			return;
		}
		const problem = areaProblem(
			cells,
			naming.from,
			naming.to,
			name,
			naming.keep
		);
		if ( problem ) {
			setNaming( { ...naming, error: problemText( problem ) } );
			return;
		}
		if ( naming.keep ) {
			write(
				renameArea( cells, naming.keep, name ),
				__( 'Grid: area renamed', 'blubiq' ),
				{ from: naming.keep, to: name }
			);
		} else {
			write(
				paintArea( cells, naming.from, naming.to, name ),
				__( 'Grid: area drawn', 'blubiq' )
			);
		}
		setNaming( null );
	};

	const remove = ( name: string ) =>
		write(
			removeArea( cells, name ),
			__( 'Grid: area removed', 'blubiq' ),
			{ from: name, to: undefined }
		);

	const assign = ( name: string, id: string ) => {
		const child = children.find( ( c ) => c.id === id );
		const op = child
			? itemOperation(
					child,
					{ area: name, column: undefined, row: undefined },
					device
				)
			: null;
		if ( op ) {
			apply( [ op ], __( 'Grid: element placed in the area', 'blubiq' ) );
		}
	};

	const draftBox = draft
		? cellsBox( columns, rows, draft.from, draft.to )
		: null;
	const draftProblem = draft
		? areaProblem( cells, draft.from, draft.to, nextAreaName( cells ) )
		: null;
	const namingBox = naming
		? cellsBox( columns, rows, naming.from, naming.to )
		: null;
	const boxes = areaBoxes( cells ).flatMap( ( area ) => {
		const box = cellsBox(
			columns,
			rows,
			{ row: area.row, column: area.column },
			{
				row: area.row + area.rows - 1,
				column: area.column + area.columns - 1,
			}
		);
		return box ? [ { area, box } ] : [];
	} );
	const options = [
		{
			value: '',
			label: __( 'Put an element here', 'blubiq' ),
			hidden: true,
		},
		...children.map( ( child, i ) => ( {
			value: child.id,
			label: childName( child, i ),
		} ) ),
	];

	return (
		<>
			{   }
			<div
				className="zz-grid-draw"
				role="presentation"
				onPointerDown={ onPointerDown }
			/>
			{ boxes.map( ( { area, box } ) => (
				<div
					key={ area.name }
					className="zz-grid-draw__area"
					style={ {
						left: box.left,
						top: box.top,
						width: box.width,
						height: box.height,
					} }
				>
					<div className="zz-grid-overlay__ui zz-grid-draw__chip">
						<span className="zz-grid-draw__name">
							{ area.name }
						</span>
						<Tooltip
							text={ _x(
								'Rename',
								'area layer, two-word verb',
								'blubiq'
							) }
						>
							<button
								type="button"
								className="zz-grid-draw__btn"
								aria-label={ sprintf(
									/* translators: %s: Area name. */
									__( 'Rename the area %s', 'blubiq' ),
									area.name
								) }
								onClick={ () =>
									setNaming( {
										from: {
											row: area.row,
											column: area.column,
										},
										to: {
											row: area.row + area.rows - 1,
											column:
												area.column + area.columns - 1,
										},
										name: area.name,
										keep: area.name,
										error: '',
									} )
								}
							>
								<Icon name="pencil" size={ 14 } />
							</button>
						</Tooltip>
						{ children.length > 0 && (
							<Tooltip
								text={ __( 'Put an element here', 'blubiq' ) }
							>
								<Select
									compact
									aria-label={ sprintf(
										/* translators: %s: Area name. */
										__(
											'Put an element in the area %s',
											'blubiq'
										),
										area.name
									) }
									icon={ <Icon name="plus" size={ 14 } /> }
									value=""
									options={ options }
									onChange={ ( id ) =>
										id && assign( area.name, id )
									}
								/>
							</Tooltip>
						) }
						<Tooltip text={ __( 'Remove the area', 'blubiq' ) }>
							<button
								type="button"
								className="zz-grid-draw__btn is-danger"
								aria-label={ sprintf(
									/* translators: %s: Area name. */
									__( 'Remove the area %s', 'blubiq' ),
									area.name
								) }
								onClick={ () => remove( area.name ) }
							>
								<Icon name="trash" size={ 14 } />
							</button>
						</Tooltip>
					</div>
				</div>
			) ) }
			{ draftBox && (
				<div
					className={ `zz-grid-draw__draft${
						draftProblem ? ' is-wrong' : ''
					}` }
					style={ {
						left: draftBox.left,
						top: draftBox.top,
						width: draftBox.width,
						height: draftBox.height,
					} }
				/>
			) }
			{ naming && namingBox && (
				<div
					className="zz-grid-draw__draft is-naming"
					style={ {
						left: namingBox.left,
						top: namingBox.top,
						width: namingBox.width,
						height: namingBox.height,
					} }
				>
					<form
						className="zz-grid-overlay__ui zz-grid-draw__form"
						onSubmit={ ( event ) => {
							event.preventDefault();
							save();
						} }
					>
						<input
							
							// eslint-disable-next-line jsx-a11y/no-autofocus
							autoFocus
							className="zz-grid-draw__input"
							value={ naming.name }
							aria-label={
								naming.keep
									? __( 'New area name', 'blubiq' )
									: __( 'Name of the new area', 'blubiq' )
							}
							aria-invalid={ naming.error ? true : undefined }
							spellCheck={ false }
							onChange={ ( event ) =>
								setNaming( {
									...naming,
									name: event.target.value.toLowerCase(),
									error: '',
								} )
							}
							onKeyDown={ ( event ) => {
								if ( event.key === 'Escape' ) {
									event.preventDefault();
									event.stopPropagation();
									setNaming( null );
								}
							} }
						/>
						<Tooltip text={ __( 'Save', 'blubiq' ) }>
							<button
								type="submit"
								className="zz-grid-draw__btn is-main"
								aria-label={ __( 'Save the area', 'blubiq' ) }
							>
								<Icon name="check" size={ 14 } />
							</button>
						</Tooltip>
						<Tooltip text={ __( 'Cancel', 'blubiq' ) }>
							<button
								type="button"
								className="zz-grid-draw__btn"
								aria-label={ __( 'Cancel', 'blubiq' ) }
								onClick={ () => setNaming( null ) }
							>
								<Icon name="x" size={ 14 } />
							</button>
						</Tooltip>
						{ naming.error && (
							<p className="zz-grid-draw__error" role="alert">
								{ naming.error }
							</p>
						) }
					</form>
				</div>
			) }
			<div className="zz-grid-overlay__ui zz-grid-draw__bar">
				<p className="zz-grid-draw__hint">
					{ __(
						'Drag across the cells to draw a rectangular area. Esc to exit.',
						'blubiq'
					) }
				</p>
				{ message && (
					<p className="zz-grid-draw__error" role="alert">
						{ message }
					</p>
				) }
			</div>
		</>
	);
}



















import { useEffect, useMemo, useRef, useState } from 'react';
import { __, sprintf } from '../i18n';
import type { DocNode, Operation } from '../api/types';
import { styleAccess } from '../document/permissions';
import { locate } from '../document/tree';
import { useBreakpoints } from '../document/useBreakpoints';
import { findNodeById } from '../canvas/nodes';
import { getEditorStore, useEditorStore } from '../store';
import { Icon } from '../ui/Icon';
import { Tooltip } from '../ui/Tooltip';
import { AreaLayer } from './AreaLayer';
import { areaAt, areaBoxes, parseAreas } from './areas';
import {
	type Band,
	type Box,
	cellsBox,
	distributionOf,
	draggedLines,
	gridLines,
	movedStart,
	nearestLine,
	type Placement,
	placementAfterDrag,
	placementText,
	trackAt,
	trackBands,
} from './geometry';
import { arrowDirection, keyEdge, keyMove, trackKeyDelta } from './keys';
import {
	columnsAt,
	gridOperation,
	gridValue,
	isGridNode,
	itemOperation,
	itemValue,
} from './model';
import {
	computedSizes,
	expandTracks,
	MAX_TRACKS,
	parseTracks,
	resizeTracks,
	serializeTracks,
	type Track,
	tracksCss,
	tracksOf,
	tracksValue,
} from './tracks';
import './grid.css';

interface Geometry {
	 
	top: number;
	left: number;
	width: number;
	height: number;
	columns: Band[];
	rows: Band[];
	columnSizes: number[];
	rowSizes: number[];
	 
	item: { top: number; left: number; width: number; height: number } | null;
}

 
interface Pending {
	id: string;
	step: ( key: string, shift: boolean ) => void;
	save: () => void;
	undo: () => void;
}

 
export function gridElement( el: HTMLElement ): HTMLElement {
	return (
		el.querySelector< HTMLElement >( ':scope > .zz-section__inner' ) ?? el
	);
}

 
function measure(
	grid: HTMLElement,
	item: HTMLElement | null
): Geometry | null {
	const view = grid.ownerDocument.defaultView;
	if ( ! view ) {
		return null;
	}
	const css = view.getComputedStyle( grid );
	if ( ! /grid/.test( css.display ) ) {
		return null;
	}
	const rect = grid.getBoundingClientRect();
	const px = ( value: string ) => parseFloat( value ) || 0;
	const left = rect.left + px( css.borderLeftWidth ) + px( css.paddingLeft );
	const top = rect.top + px( css.borderTopWidth ) + px( css.paddingTop );
	const width =
		grid.clientWidth - px( css.paddingLeft ) - px( css.paddingRight );
	const height =
		grid.clientHeight - px( css.paddingTop ) - px( css.paddingBottom );
	const columnSizes = computedSizes( css.gridTemplateColumns );
	const rowSizes = computedSizes( css.gridTemplateRows );
	const box = item?.getBoundingClientRect();
	return {
		top,
		left,
		width,
		height,
		columns: trackBands(
			columnSizes,
			px( css.columnGap ),
			width,
			distributionOf( css.justifyContent )
		),
		rows: trackBands(
			rowSizes,
			px( css.rowGap ),
			height,
			distributionOf( css.alignContent )
		),
		columnSizes,
		rowSizes,
		item: box
			? {
					top: box.top,
					left: box.left,
					width: box.width,
					height: box.height,
				}
			: null,
	};
}

const sameGeometry = ( a: Geometry | null, b: Geometry | null ) =>
	JSON.stringify( a ) === JSON.stringify( b );

 
function useGeometry(
	doc: Document | null,
	gridId: string | null,
	itemId: string | null
): Geometry | null {
	const [ geometry, setGeometry ] = useState< Geometry | null >( null );
	useEffect( () => {
		if ( ! doc || ! gridId ) {
			setGeometry( null );
			return;
		}
		let frame = 0;
		let last: Geometry | null = null;
		const tick = () => {
			const el = findNodeById( doc, gridId );
			const item = itemId ? findNodeById( doc, itemId ) : null;
			const next = el ? measure( gridElement( el ), item ) : null;
			if ( ! sameGeometry( last, next ) ) {
				last = next;
				setGeometry( next );
			}
			frame = requestAnimationFrame( tick );
		};
		tick();
		return () => cancelAnimationFrame( frame );
	}, [ doc, gridId, itemId ] );
	return geometry;
}












function track(
	event: React.PointerEvent< HTMLElement >,
	scale: number,
	move: ( dx: number, dy: number, e: PointerEvent ) => void,
	end: ( save: boolean ) => void,
	docs: Document[] = []
) {
	event.preventDefault();
	event.stopPropagation();
	const handle = event.currentTarget;
	const { clientX, clientY, pointerId } = event;
	const listen = Array.from( new Set( [ handle.ownerDocument, ...docs ] ) );
	let done = false;
	const onMove = ( e: PointerEvent ) =>
		move(
			( e.clientX - clientX ) / ( scale || 1 ),
			( e.clientY - clientY ) / ( scale || 1 ),
			e
		);
	const finish = ( save: boolean ) => {
		if ( done ) {
			return;
		}
		done = true;
		handle.removeEventListener( 'pointermove', onMove );
		handle.removeEventListener( 'pointerup', onUp );
		handle.removeEventListener( 'pointercancel', onCancel );
		listen.forEach( ( d ) =>
			d.removeEventListener( 'keydown', onKey, true )
		);
		if ( handle.hasPointerCapture?.( pointerId ) ) {
			handle.releasePointerCapture( pointerId );
		}
		end( save );
	};
	const onUp = () => finish( true );
	const onCancel = () => finish( false );
	const onKey = ( e: KeyboardEvent ) => {
		if ( e.key === 'Escape' ) {
			e.preventDefault();
			e.stopPropagation();
			finish( false );
		}
	};
	try {
		handle.setPointerCapture( pointerId );
	} catch {
		
	}
	handle.addEventListener( 'pointermove', onMove );
	handle.addEventListener( 'pointerup', onUp );
	handle.addEventListener( 'pointercancel', onCancel );
	listen.forEach( ( d ) => d.addEventListener( 'keydown', onKey, true ) );
}

 
const clearLater = ( el: HTMLElement, ...properties: string[] ) =>
	setTimeout(
		() => properties.forEach( ( p ) => el.style.removeProperty( p ) ),
		400
	);

const clearNow = ( el: HTMLElement, ...properties: string[] ) =>
	properties.forEach( ( p ) => el.style.removeProperty( p ) );

 
const MOVE_PROPS = [ 'grid-area', 'grid-column', 'grid-row' ];

export function GridOverlay( {
	doc,
	scale,
}: {
	doc: Document | null;
	scale: number;
} ) {
	const selectedId = useEditorStore( ( s ) => s.selectedId );
	const document = useEditorStore( ( s ) => s.document );
	const device = useEditorStore( ( s ) => s.device );
	const level = useEditorStore( ( s ) => s.level );
	const bp = useBreakpoints();
	const [ label, setLabel ] = useState< {
		text: string;
		x: number;
		y: number;
	} | null >( null );
	const [ ghost, setGhost ] = useState< ( Box & { area?: string } ) | null >(
		null
	);
	const [ areasMode, setAreasMode ] = useState( false );
	const pending = useRef< Pending | null >( null );
	const docs = useMemo( () => ( doc ? [ doc ] : [] ), [ doc ] );

	const located = locate( document, selectedId );
	const selected = located?.node ?? null;
	const parent = located?.parent ?? null;
	let gridNode: DocNode | null = null;
	let itemNode: DocNode | null = null;
	if ( selected && isGridNode( selected ) ) {
		gridNode = selected;
	} else if ( selected && parent && isGridNode( parent ) ) {
		gridNode = parent;
		itemNode = selected;
	}
	const geometry = useGeometry(
		doc,
		gridNode?.id ?? null,
		itemNode?.id ?? null
	);
	const gridId = gridNode?.id ?? null;
	const itemId = itemNode?.id ?? null;
	
	useEffect( () => {
		setAreasMode( false );
	}, [ gridId ] );
	useEffect(
		() => () => {
			pending.current?.undo();
			pending.current = null;
		},
		[ gridId, itemId, device ]
	);
	if (
		! gridNode ||
		! geometry ||
		styleAccess( level, gridNode, 'grid', 'design' ) === 'hidden'
	) {
		return null;
	}
	const grid = gridNode;
	const editGrid =
		! itemNode && styleAccess( level, grid, 'grid', 'design' ) === 'edit';
	const editItem =
		!! itemNode &&
		styleAccess( level, itemNode, 'gridItem', 'design' ) === 'edit';
	const ui = 1 / ( scale || 1 );

	const applyOps = ( ops: Operation[], text: string ) => {
		if ( ops.length ) {
			void getEditorStore()
				.getState()
				.apply( ops, text )
				.catch( () => {} );
		}
	};
	const apply = ( op: Operation | null, text: string ) =>
		applyOps( op ? [ op ] : [], text );
	const gridEl = () => {
		const el = doc ? findNodeById( doc, grid.id ) : null;
		return el ? gridElement( el ) : null;
	};

	 
	const settle = ( save: boolean ) => {
		const current = pending.current;
		pending.current = null;
		setLabel( null );
		setGhost( null );
		if ( current ) {
			if ( save ) {
				current.save();
			} else {
				current.undo();
			}
		}
	};

	







	const keys =
		(
			id: string,
			accepts: ( key: string ) => boolean,
			start: () => Pending | null
		) =>
		( event: React.KeyboardEvent< HTMLElement > ) => {
			if ( event.key === 'Enter' || event.key === 'Escape' ) {
				if ( pending.current?.id === id ) {
					event.preventDefault();
					event.stopPropagation();
					settle( event.key === 'Enter' );
				}
				return;
			}
			if ( ! accepts( event.key ) ) {
				return;
			}
			event.preventDefault();
			event.stopPropagation();
			if ( pending.current?.id !== id ) {
				settle( true );
				pending.current = start();
			}
			pending.current?.step( event.key, event.shiftKey );
		};
	const onHandleBlur = ( id: string ) => () => {
		if ( pending.current?.id === id ) {
			settle( true );
		}
	};

	
	const columnTracks = expandTracks(
		tracksOf( columnsAt( grid, device, bp ) ) ?? []
	);
	const rowsValue = gridValue( grid, 'rows', device, bp );
	const rowTracks =
		rowsValue === undefined
			? null
			: expandTracks( tracksOf( rowsValue ) ?? [] );

	const columnLines = gridLines( geometry.columns );
	const rowLines = gridLines( geometry.rows );

	const trackLabelAt = (
		axis: 'columns' | 'rows',
		index: number,
		tracks: Track[],
		shift: number
	) => {
		const at =
			( axis === 'columns' ? columnLines : rowLines )[ index + 1 ] +
			shift;
		setLabel( {
			text: [ tracks[ index ], tracks[ index + 1 ] ]
				.map( ( t ) => serializeTracks( [ t ] ) )
				.join( ' · ' ),
			x: axis === 'columns' ? at : 0,
			y: axis === 'columns' ? 0 : at,
		} );
	};
	const saveTracks = ( axis: 'columns' | 'rows', last: Track[] ) =>
		apply(
			gridOperation( grid, { [ axis ]: tracksValue( last ) }, device ),
			axis === 'columns'
				? __( 'Grid: columns dragged', 'blubiq' )
				: __( 'Grid: rows dragged', 'blubiq' )
		);

	 
	const trackContext = ( axis: 'columns' | 'rows' ) => {
		const tracks = axis === 'columns' ? columnTracks : rowTracks;
		const sizes =
			axis === 'columns' ? geometry.columnSizes : geometry.rowSizes;
		const el = gridEl();
		if ( ! tracks || ! el || tracks.length !== sizes.length ) {
			return null;
		}
		const property =
			axis === 'columns' ? 'grid-template-columns' : 'grid-template-rows';
		return { tracks, sizes, el, property };
	};

	const startTrackDrag = (
		axis: 'columns' | 'rows',
		index: number,
		event: React.PointerEvent< HTMLElement >
	) => {
		const context = trackContext( axis );
		if ( ! context ) {
			return;
		}
		settle( true );
		const { tracks, sizes, el, property } = context;
		let last: Track[] | null = null;
		track(
			event,
			scale,
			( dx, dy ) => {
				const delta = axis === 'columns' ? dx : dy;
				last = resizeTracks( tracks, sizes, index, delta );
				el.style.setProperty(
					property,
					tracksCss( serializeTracks( last ), axis )
				);
				trackLabelAt( axis, index, last, delta );
			},
			( save ) => {
				setLabel( null );
				if ( save && last ) {
					saveTracks( axis, last );
					clearLater( el, property );
				} else {
					clearNow( el, property );
				}
			},
			docs
		);
	};

	 
	const trackKeys = ( axis: 'columns' | 'rows', index: number ) => {
		const direction = axis === 'columns' ? 'column' : 'row';
		return keys(
			`track-${ axis }-${ index }`,
			( key ) => arrowDirection( key, direction ) !== 0,
			() => {
				const context = trackContext( axis );
				if ( ! context ) {
					return null;
				}
				const { tracks, sizes, el, property } = context;
				const state: { delta: number; last: Track[] | null } = {
					delta: 0,
					last: null,
				};
				return {
					id: `track-${ axis }-${ index }`,
					step: ( key, shift ) => {
						const pa = sizes[ index ] ?? 0;
						const pb = sizes[ index + 1 ] ?? 0;
						state.delta = Math.max(
							24 - pa,
							Math.min(
								pb - 24,
								state.delta +
									trackKeyDelta( key, shift, direction )
							)
						);
						state.last = resizeTracks(
							tracks,
							sizes,
							index,
							state.delta
						);
						el.style.setProperty(
							property,
							tracksCss( serializeTracks( state.last ), axis )
						);
						trackLabelAt( axis, index, state.last, state.delta );
					},
					save: () => {
						if ( state.last && state.delta !== 0 ) {
							saveTracks( axis, state.last );
							clearLater( el, property );
						} else {
							clearNow( el, property );
						}
					},
					undo: () => clearNow( el, property ),
				};
			}
		);
	};

	const addColumn = () => {
		if ( columnTracks && columnTracks.length < MAX_TRACKS ) {
			apply(
				gridOperation(
					grid,
					{
						columns: tracksValue( [
							...columnTracks,
							{ type: 'size', size: '1fr' },
						] ),
					},
					device
				),
				__( 'Grid: column added', 'blubiq' )
			);
		}
	};
	const removeColumn = ( index: number ) => {
		if ( columnTracks && columnTracks.length > 1 ) {
			apply(
				gridOperation(
					grid,
					{
						columns: tracksValue(
							columnTracks.filter( ( _, i ) => i !== index )
						),
					},
					device
				),
				__( 'Grid: column removed', 'blubiq' )
			);
		}
	};
	const addRow = () => {
		
		const current: Track[] =
			rowTracks ??
			geometry.rowSizes.map( () => ( { type: 'size', size: 'auto' } ) );
		if ( current.length < MAX_TRACKS ) {
			apply(
				gridOperation(
					grid,
					{
						rows: serializeTracks( [
							...current,
							parseTracks( 'minmax(100px, auto)' )![ 0 ],
						] ),
					},
					device
				),
				__( 'Grid: row added', 'blubiq' )
			);
		}
	};

	
	const removeRow = ( index: number ) => {
		const current: Track[] =
			rowTracks ??
			geometry.rowSizes.map( () => ( { type: 'size', size: 'auto' } ) );
		if ( current.length > 1 ) {
			apply(
				gridOperation(
					grid,
					{
						rows: serializeTracks(
							current.filter( ( _, i ) => i !== index )
						),
					},
					device
				),
				__( 'Grid: row removed', 'blubiq' )
			);
		}
	};

	
	const matrix = parseAreas( gridValue( grid, 'areas', device, bp ) );
	const areas =
		matrix && geometry.columns.length && geometry.rows.length
			? areaBoxes( matrix ).flatMap( ( box ) => {
					const first = geometry.columns[ box.column ];
					const last =
						geometry.columns[ box.column + box.columns - 1 ];
					const top = geometry.rows[ box.row ];
					const bottom = geometry.rows[ box.row + box.rows - 1 ];
					return first && last && top && bottom
						? [
								{
									name: box.name,
									left: first.start,
									width: last.end - first.start,
									top: top.start,
									height: bottom.end - top.start,
								},
							]
						: [];
				} )
			: [];
	const canDrawAreas =
		editGrid &&
		!! columnTracks &&
		geometry.columns.length > 0 &&
		geometry.rows.length > 0;
	const drawing = areasMode && canDrawAreas;

	
	const item = geometry.item;
	const itemArea = itemNode
		? itemValue( itemNode, 'area', device, bp )
		: null;
	const itemHandles =
		itemNode && item && editItem && ! itemArea && columnLines.length > 1;
	const canMove =
		!! itemNode &&
		!! item &&
		editItem &&
		columnLines.length > 1 &&
		rowLines.length > 1;

	 
	const itemPlace = () => {
		if ( ! itemNode || ! item || ! doc ) {
			return null;
		}
		const el = findNodeById( doc, itemNode.id );
		if ( ! el ) {
			return null;
		}
		const columns = columnLines.map( ( line ) => line + geometry.left );
		const rows = rowLines.map( ( line ) => line + geometry.top );
		const lines = ( list: number[], from: number, to: number ) => {
			const start = nearestLine( list, from );
			return {
				start,
				end: Math.max( start + 1, nearestLine( list, to ) ),
			};
		};
		return {
			el,
			child: itemNode,
			lines: { column: columns, row: rows },
			column: lines( columns, item.left, item.left + item.width ),
			row: rows.length
				? lines( rows, item.top, item.top + item.height )
				: { start: 1, end: 2 },
		};
	};

	const edgeLabel = (
		axis: 'column' | 'row',
		placement: Placement,
		lines: number[],
		end: number
	) => {
		if ( ! item ) {
			return;
		}
		setLabel( {
			text: sprintf(
				/* translators: 1: Columns or Rows, 2: Placement as in CSS (e.g. 1 / span 2). */
				__( '%1$s: %2$s', 'blubiq' ),
				axis === 'column'
					? __( 'Columns', 'blubiq' )
					: __( 'Rows', 'blubiq' ),
				placementText( placement )
			),
			x:
				( axis === 'column'
					? lines[ end - 1 ]
					: item.left + item.width ) - geometry.left,
			y: ( axis === 'row' ? lines[ end - 1 ] : item.top ) - geometry.top,
		} );
	};
	const saveEdge = (
		child: DocNode,
		axis: 'column' | 'row',
		placement: Placement
	) =>
		apply(
			itemOperation( child, { [ axis ]: placement }, device ),
			__( 'Grid: element cells changed', 'blubiq' )
		);

	const startItemDrag = (
		axis: 'column' | 'row',
		edge: 'start' | 'end',
		event: React.PointerEvent< HTMLElement >
	) => {
		const place = itemPlace();
		if ( ! place || ! item ) {
			return;
		}
		settle( true );
		const { el, child } = place;
		const lines = place.lines[ axis ];
		const { start, end } = place[ axis ];
		const from = axis === 'column' ? item.left : item.top;
		const to =
			axis === 'column' ? item.left + item.width : item.top + item.height;
		const property = axis === 'column' ? 'grid-column' : 'grid-row';
		const before = itemValue( child, axis, device, bp ) as
			Placement | undefined;
		let result: { start: number; end: number } | null = null;
		track(
			event,
			scale,
			( dx, dy ) => {
				const delta = axis === 'column' ? dx : dy;
				result = draggedLines(
					lines,
					start,
					end,
					edge,
					( edge === 'start' ? from : to ) + delta
				);
				el.style.setProperty(
					property,
					`${ result.start } / ${ result.end }`
				);
				edgeLabel(
					axis,
					placementAfterDrag( before, result, edge ),
					lines,
					result.end
				);
			},
			( save ) => {
				setLabel( null );
				const done = result;
				if (
					save &&
					done &&
					( done.start !== start || done.end !== end )
				) {
					saveEdge(
						child,
						axis,
						placementAfterDrag( before, done, edge )
					);
					clearLater( el, property );
				} else {
					clearNow( el, property );
				}
			},
			docs
		);
	};

	 
	const edgeKeys = ( axis: 'column' | 'row', edge: 'start' | 'end' ) =>
		keys(
			`edge-${ axis }-${ edge }`,
			( key ) => arrowDirection( key, axis ) !== 0,
			() => {
				const place = itemPlace();
				if ( ! place ) {
					return null;
				}
				const { el, child } = place;
				const lines = place.lines[ axis ];
				const first = place[ axis ];
				const property = axis === 'column' ? 'grid-column' : 'grid-row';
				const before = itemValue( child, axis, device, bp ) as
					Placement | undefined;
				let now = first;
				return {
					id: `edge-${ axis }-${ edge }`,
					step: ( key, shift ) => {
						now = keyEdge(
							now,
							edge,
							arrowDirection( key, axis ),
							shift,
							lines.length
						);
						el.style.setProperty(
							property,
							`${ now.start } / ${ now.end }`
						);
						edgeLabel(
							axis,
							placementAfterDrag( before, now, edge ),
							lines,
							now.end
						);
					},
					save: () => {
						if (
							now.start !== first.start ||
							now.end !== first.end
						) {
							saveEdge(
								child,
								axis,
								placementAfterDrag( before, now, edge )
							);
							clearLater( el, property );
						} else {
							clearNow( el, property );
						}
					},
					undo: () => clearNow( el, property ),
				};
			}
		);

	 
	const showMove = (
		target: { area: string } | { column: number; row: number },
		spans: { column: number; row: number }
	) => {
		let box: Box | null = null;
		let text = '';
		if ( 'area' in target ) {
			const area = areas.find( ( a ) => a.name === target.area );
			box = area ?? null;
			text = sprintf(
				/* translators: %s: Area name. */
				__( 'Area “%s”', 'blubiq' ),
				target.area
			);
		} else {
			box = cellsBox(
				geometry.columns,
				geometry.rows,
				{ row: target.row - 1, column: target.column - 1 },
				{
					row: target.row + spans.row - 2,
					column: target.column + spans.column - 2,
				}
			);
			text = sprintf(
				/* translators: 1: Column number, 2: Row number. */
				__( 'Column %1$d, row %2$d', 'blubiq' ),
				target.column,
				target.row
			);
		}
		setGhost(
			box
				? {
						...box,
						area: 'area' in target ? target.area : undefined,
					}
				: null
		);
		setLabel(
			box ? { text, x: box.left + box.width / 2, y: box.top } : null
		);
	};
	const previewMove = (
		el: HTMLElement,
		target: { area: string } | { column: number; row: number },
		spans: { column: number; row: number }
	) => {
		clearNow( el, ...MOVE_PROPS );
		if ( 'area' in target ) {
			el.style.setProperty( 'grid-area', target.area );
		} else {
			el.style.setProperty(
				'grid-column',
				`${ target.column } / span ${ spans.column }`
			);
			el.style.setProperty(
				'grid-row',
				`${ target.row } / span ${ spans.row }`
			);
		}
		showMove( target, spans );
	};
	const saveMove = (
		child: DocNode,
		target: { area: string } | { column: number; row: number },
		spans: { column: number; row: number }
	) =>
		apply(
			itemOperation(
				child,
				'area' in target
					? { area: target.area, column: undefined, row: undefined }
					: {
							column: {
								start: target.column,
								span: spans.column,
							},
							row: { start: target.row, span: spans.row },
							area: undefined,
						},
				device
			),
			'area' in target
				? __( 'Grid: element placed in the area', 'blubiq' )
				: __( 'Grid: element moved', 'blubiq' )
		);
	const sameTarget = (
		a: { area: string } | { column: number; row: number },
		b: { area: string } | { column: number; row: number }
	) => JSON.stringify( a ) === JSON.stringify( b );

	 
	const placeTarget = (
		place: NonNullable< ReturnType< typeof itemPlace > >
	): { area: string } | { column: number; row: number } =>
		typeof itemArea === 'string' && itemArea
			? { area: itemArea }
			: { column: place.column.start, row: place.row.start };

	 
	const startMove = ( event: React.PointerEvent< HTMLElement > ) => {
		const place = itemPlace();
		if ( ! place ) {
			return;
		}
		settle( true );
		const { el, child } = place;
		const spans = {
			column: place.column.end - place.column.start,
			row: place.row.end - place.row.start,
		};
		const first = {
			column: geometry.columns[ place.column.start - 1 ],
			row: geometry.rows[ place.row.start - 1 ],
		};
		if ( ! first.column || ! first.row ) {
			return;
		}
		const cx = ( first.column.start + first.column.end ) / 2;
		const cy = ( first.row.start + first.row.end ) / 2;
		const origin = placeTarget( place );
		let target = origin;
		track(
			event,
			scale,
			( dx, dy, e ) => {
				const column = trackAt( geometry.columns, cx + dx );
				const row = trackAt( geometry.rows, cy + dy );
				const name = e.altKey ? null : areaAt( matrix, row, column );
				target = name
					? { area: name }
					: {
							column: movedStart(
								column,
								spans.column,
								geometry.columns.length
							),
							row: movedStart(
								row,
								spans.row,
								geometry.rows.length
							),
						};
				previewMove( el, target, spans );
			},
			( save ) => {
				setLabel( null );
				setGhost( null );
				if ( save && ! sameTarget( target, origin ) ) {
					saveMove( child, target, spans );
					clearLater( el, ...MOVE_PROPS );
				} else {
					clearNow( el, ...MOVE_PROPS );
				}
			},
			docs
		);
	};

	 
	const moveKeys = keys(
		'move',
		( key ) =>
			arrowDirection( key, 'column' ) !== 0 ||
			arrowDirection( key, 'row' ) !== 0,
		() => {
			const place = itemPlace();
			if ( ! place ) {
				return null;
			}
			const { el, child } = place;
			const spans = {
				column: place.column.end - place.column.start,
				row: place.row.end - place.row.start,
			};
			const origin = placeTarget( place );
			let now = { column: place.column.start, row: place.row.start };
			return {
				id: 'move',
				step: ( key, shift ) => {
					now = {
						column: keyMove(
							now.column,
							spans.column,
							arrowDirection( key, 'column' ),
							shift,
							geometry.columns.length
						),
						row: keyMove(
							now.row,
							spans.row,
							arrowDirection( key, 'row' ),
							shift,
							geometry.rows.length
						),
					};
					previewMove( el, now, spans );
				},
				save: () => {
					if ( ! sameTarget( now, origin ) ) {
						saveMove( child, now, spans );
						clearLater( el, ...MOVE_PROPS );
					} else {
						clearNow( el, ...MOVE_PROPS );
					}
				},
				undo: () => clearNow( el, ...MOVE_PROPS ),
			};
		}
	);

	const knobLabel = ( axis: 'column' | 'row', edge: 'start' | 'end' ) => {
		if ( axis === 'column' ) {
			return edge === 'start'
				? __(
						'Element’s left edge: arrows to span more or fewer columns, Shift to go all the way, Enter to save, Esc to cancel',
						'blubiq'
					)
				: __(
						'Element’s right edge: arrows to span more or fewer columns, Shift to go all the way, Enter to save, Esc to cancel',
						'blubiq'
					);
		}
		return edge === 'start'
			? __(
					'Element’s top edge: arrows to span more or fewer rows, Shift to go all the way, Enter to save, Esc to cancel',
					'blubiq'
				)
			: __(
					'Element’s bottom edge: arrows to span more or fewer rows, Shift to go all the way, Enter to save, Esc to cancel',
					'blubiq'
				);
	};
	const place = itemHandles ? itemPlace() : null;

	return (
		<div
			className="zz-grid-overlay"
			style={ { '--zz-grid-ui': String( ui ) } as React.CSSProperties }
		>
			<div
				className={ `zz-grid-overlay__box${
					itemNode ? ' is-parent' : ''
				}${ drawing ? ' is-drawing' : '' }` }
				style={ {
					top: geometry.top,
					left: geometry.left,
					width: geometry.width,
					height: geometry.height,
				} }
			>
				{ geometry.columns.map( ( band, i ) => (
					<div
						key={ `c${ i }` }
						className="zz-grid-overlay__col"
						style={ {
							left: band.start,
							width: band.end - band.start,
						} }
					/>
				) ) }
				{ geometry.rows.map( ( band, i ) => (
					<div
						key={ `r${ i }` }
						className="zz-grid-overlay__row"
						style={ {
							top: band.start,
							height: band.end - band.start,
						} }
					/>
				) ) }
				{   }
				{ geometry.columns.slice( 1 ).map( ( band, i ) => (
					<div
						key={ `cg${ i }` }
						className="zz-grid-overlay__gap zz-grid-overlay__gap--col"
						style={ {
							left: geometry.columns[ i ].end,
							width: band.start - geometry.columns[ i ].end,
						} }
					/>
				) ) }
				{ geometry.rows.slice( 1 ).map( ( band, i ) => (
					<div
						key={ `rg${ i }` }
						className="zz-grid-overlay__gap zz-grid-overlay__gap--row"
						style={ {
							top: geometry.rows[ i ].end,
							height: band.start - geometry.rows[ i ].end,
						} }
					/>
				) ) }
				{ ! drawing &&
					areas.map( ( area ) => (
						<div
							key={ area.name }
							className={ `zz-grid-overlay__area${
								ghost?.area === area.name ? ' is-target' : ''
							}` }
							style={ {
								left: area.left,
								top: area.top,
								width: area.width,
								height: area.height,
							} }
						>
							<span>{ area.name }</span>
						</div>
					) ) }
				{ columnLines.map( ( x, i ) => (
					<Tooltip
						key={ `cn${ i }` }
						text={ sprintf(
							/* translators: %d: Vertical line number. */
							__(
								'Column line %d: elements snap to the lines (from 1 to 3 they span two columns)',
								'blubiq'
							),
							i + 1
						) }
						wrap
						contents
					>
						<span
							className="zz-grid-overlay__num zz-grid-overlay__num--col"
							style={ { left: x } }
						>
							{ i + 1 }
						</span>
					</Tooltip>
				) ) }
				{ rowLines.map( ( y, i ) => (
					<Tooltip
						key={ `rn${ i }` }
						text={ sprintf(
							/* translators: %d: Horizontal line number. */
							__(
								'Row line %d: elements snap to the lines (from 1 to 3 they span two rows)',
								'blubiq'
							),
							i + 1
						) }
						wrap
						contents
					>
						<span
							className="zz-grid-overlay__num zz-grid-overlay__num--row"
							style={ { top: y } }
						>
							{ i + 1 }
						</span>
					</Tooltip>
				) ) }
				{ editGrid &&
					! drawing &&
					columnTracks &&
					columnTracks.length === geometry.columns.length &&
					geometry.columns.slice( 0, -1 ).map( ( band, i ) => {
						const a = geometry.columnSizes[ i ] ?? 0;
						const b = geometry.columnSizes[ i + 1 ] ?? 0;
						return (
							
							<Tooltip
								key={ `cd${ i }` }
								text={ __(
									'Drag to change the column width',
									'blubiq'
								) }
								contents
							>
								{ /* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */ }
								<span
									className="zz-grid-overlay__divider zz-grid-overlay__divider--col"
									style={ {
										left:
											( band.end +
												geometry.columns[ i + 1 ]
													.start ) /
											2,
									} }
									role="separator"
									tabIndex={ 0 }
									aria-orientation="vertical"
									aria-valuemin={ 0 }
									aria-valuemax={ 100 }
									aria-valuenow={
										a + b > 0
											? Math.round(
													( 100 * a ) / ( a + b )
												)
											: 50
									}
									aria-valuetext={ [
										columnTracks[ i ],
										columnTracks[ i + 1 ],
									]
										.map( ( t ) =>
											serializeTracks( [ t ] )
										)
										.join( ' · ' ) }
									aria-label={ sprintf(
										/* translators: 1: Column number, 2: Next column number. */
										__(
											'Divider between column %1$d and %2$d: arrows to change the width, Shift for a big step, Enter to save, Esc to cancel',
											'blubiq'
										),
										i + 1,
										i + 2
									) }
									onPointerDown={ ( event ) =>
										startTrackDrag( 'columns', i, event )
									}
									onKeyDown={ trackKeys( 'columns', i ) }
									onBlur={ onHandleBlur(
										`track-columns-${ i }`
									) }
								/>
							</Tooltip>
						);
					} ) }
				{ editGrid &&
					! drawing &&
					rowTracks &&
					rowTracks.length === geometry.rows.length &&
					geometry.rows.slice( 0, -1 ).map( ( band, i ) => {
						const a = geometry.rowSizes[ i ] ?? 0;
						const b = geometry.rowSizes[ i + 1 ] ?? 0;
						return (
							
							<Tooltip
								key={ `rd${ i }` }
								text={ __(
									'Drag to change the row height',
									'blubiq'
								) }
								contents
							>
								{ /* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */ }
								<span
									className="zz-grid-overlay__divider zz-grid-overlay__divider--row"
									style={ {
										top:
											( band.end +
												geometry.rows[ i + 1 ].start ) /
											2,
									} }
									role="separator"
									tabIndex={ 0 }
									aria-orientation="horizontal"
									aria-valuemin={ 0 }
									aria-valuemax={ 100 }
									aria-valuenow={
										a + b > 0
											? Math.round(
													( 100 * a ) / ( a + b )
												)
											: 50
									}
									aria-valuetext={ [
										rowTracks[ i ],
										rowTracks[ i + 1 ],
									]
										.map( ( t ) =>
											serializeTracks( [ t ] )
										)
										.join( ' · ' ) }
									aria-label={ sprintf(
										/* translators: 1: Row number, 2: Next row number. */
										__(
											'Divider between row %1$d and %2$d: arrows to change the height, Shift for a big step, Enter to save, Esc to cancel',
											'blubiq'
										),
										i + 1,
										i + 2
									) }
									onPointerDown={ ( event ) =>
										startTrackDrag( 'rows', i, event )
									}
									onKeyDown={ trackKeys( 'rows', i ) }
									onBlur={ onHandleBlur(
										`track-rows-${ i }`
									) }
								/>
							</Tooltip>
						);
					} ) }
				{ editGrid &&
					! drawing &&
					columnTracks &&
					columnTracks.length > 1 &&
					columnTracks.length === geometry.columns.length &&
					geometry.columns.map( ( band, i ) => (
						<Tooltip
							key={ `cx${ i }` }
							text={ sprintf(
								/* translators: %d: Column number. */
								__( 'Remove column %d', 'blubiq' ),
								i + 1
							) }
							contents
						>
							<button
								type="button"
								tabIndex={ -1 }
								className="zz-grid-overlay__remove"
								style={ {
									left: ( band.start + band.end ) / 2,
								} }
								onClick={ () => removeColumn( i ) }
							>
								<Icon name="x" size={ 12 } />
							</button>
						</Tooltip>
					) ) }
				{ editGrid &&
					! drawing &&
					geometry.rows.length > 1 &&
					( ! rowTracks ||
						rowTracks.length === geometry.rows.length ) &&
					geometry.rows.map( ( band, i ) => (
						<Tooltip
							key={ `rx${ i }` }
							text={ sprintf(
								/* translators: %d: Row number. */
								__( 'Remove row %d', 'blubiq' ),
								i + 1
							) }
							contents
						>
							<button
								type="button"
								tabIndex={ -1 }
								className="zz-grid-overlay__remove zz-grid-overlay__remove--row"
								style={ {
									top: ( band.start + band.end ) / 2,
								} }
								onClick={ () => removeRow( i ) }
							>
								<Icon name="x" size={ 12 } />
							</button>
						</Tooltip>
					) ) }
				{ editGrid && ! drawing && columnTracks && (
					<Tooltip text={ __( 'Add a column', 'blubiq' ) } contents>
						<button
							type="button"
							tabIndex={ -1 }
							className="zz-grid-overlay__add zz-grid-overlay__add--col"
							onClick={ addColumn }
						>
							<Icon name="plus" size={ 14 } />
						</button>
					</Tooltip>
				) }
				{ editGrid && ! drawing && (
					<Tooltip text={ __( 'Add a row', 'blubiq' ) } contents>
						<button
							type="button"
							tabIndex={ -1 }
							className="zz-grid-overlay__add zz-grid-overlay__add--row"
							onClick={ addRow }
						>
							<Icon name="plus" size={ 14 } />
						</button>
					</Tooltip>
				) }
				{ canDrawAreas && (
					<div className="zz-grid-overlay__ui zz-grid-overlay__tools">
						<Tooltip
							text={
								drawing
									? __( 'Exit areas (Esc)', 'blubiq' )
									: __(
											'Draw named areas over the cells',
											'blubiq'
										)
							}
						>
							<button
								type="button"
								className={ `zz-grid-overlay__mode${
									drawing ? ' is-on' : ''
								}` }
								aria-pressed={ drawing }
								onClick={ () => {
									settle( false );
									setAreasMode( ! drawing );
								} }
							>
								<Icon name="layout-template" size={ 14 } />
								{ __( 'Areas', 'blubiq' ) }
							</button>
						</Tooltip>
					</div>
				) }
				{ drawing && (
					<AreaLayer
						grid={ grid }
						columns={ geometry.columns }
						rows={ geometry.rows }
						matrix={ matrix }
						device={ device }
						bp={ bp }
						scale={ scale }
						docs={ docs }
						apply={ applyOps }
						onExit={ () => setAreasMode( false ) }
					/>
				) }
				{ ghost && (
					<div
						className={ `zz-grid-overlay__ghost${
							ghost.area ? ' is-area' : ''
						}` }
						style={ {
							left: ghost.left,
							top: ghost.top,
							width: ghost.width,
							height: ghost.height,
						} }
					/>
				) }
				{ label && (
					<span
						className="zz-grid-overlay__label"
						style={ { left: label.x, top: label.y } }
					>
						{ label.text }
					</span>
				) }
				<span className="screen-reader-text" aria-live="polite">
					{ label?.text ?? '' }
				</span>
			</div>
			{ ( itemHandles || canMove ) && item && (
				<div
					className="zz-grid-overlay__item"
					style={ {
						top: item.top,
						left: item.left,
						width: item.width,
						height: item.height,
					} }
				>
					{ canMove && (
						<Tooltip
							text={ __(
								'Drag to move the element to another cell or to an area (Alt: cells only)',
								'blubiq'
							) }
							contents
						>
							<button
								type="button"
								className="zz-grid-overlay__move"
								aria-label={ __(
									'Move the element to another cell: arrows to move it one cell, Shift to the edge, Enter to save, Esc to cancel',
									'blubiq'
								) }
								onPointerDown={ startMove }
								onKeyDown={ moveKeys }
								onBlur={ onHandleBlur( 'move' ) }
							>
								<Icon name="grip" size={ 14 } />
							</button>
						</Tooltip>
					) }
					{ itemHandles &&
						(
							[
								[ 'column', 'start' ],
								[ 'column', 'end' ],
								[ 'row', 'start' ],
								[ 'row', 'end' ],
							] as const
						 ).map( ( [ axis, edge ] ) =>
							axis === 'row' && rowLines.length < 2 ? null : (
								<Tooltip
									key={ `${ axis }-${ edge }` }
									text={
										axis === 'column'
											? __(
													'Drag to span more or fewer columns',
													'blubiq'
												)
											: __(
													'Drag to span more or fewer rows',
													'blubiq'
												)
									}
									contents
								>
									<span
										className={ `zz-grid-overlay__knob zz-grid-overlay__knob--${ axis }-${ edge }` }
										role="slider"
										tabIndex={ 0 }
										aria-orientation={
											axis === 'column'
												? 'horizontal'
												: 'vertical'
										}
										aria-valuemin={ 1 }
										aria-valuemax={
											axis === 'column'
												? columnLines.length
												: rowLines.length
										}
										aria-valuenow={
											place
												? place[ axis ][ edge ]
												: undefined
										}
										aria-label={ knobLabel( axis, edge ) }
										onPointerDown={ ( event ) =>
											startItemDrag( axis, edge, event )
										}
										onKeyDown={ edgeKeys( axis, edge ) }
										onBlur={ onHandleBlur(
											`edge-${ axis }-${ edge }`
										) }
									/>
								</Tooltip>
							)
						) }
				</div>
			) }
		</div>
	);
}

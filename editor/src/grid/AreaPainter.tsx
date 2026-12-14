





import { useState } from 'react';
import { Button } from '../ui/Button';
import { TextControl } from '../ui/TextControl';
import { __, sprintf } from '../i18n';
import { Icon } from '../ui/Icon';
import { Tooltip } from '../ui/Tooltip';
import {
	AREA_NAME,
	type AreaMatrix,
	areaBoxes,
	nextAreaName,
	paintArea,
	resizeAreas,
} from './areas';

interface Cell {
	row: number;
	column: number;
}

 
export const areaTone = ( name: string ): number =>
	Array.from( name ).reduce(
		( sum, char ) => sum + char.charCodeAt( 0 ),
		0
	) % 6;

export function AreaPainter( {
	matrix,
	onChange,
	onClear,
}: {
	 
	matrix: AreaMatrix;
	 
	onChange: ( next: AreaMatrix | null ) => void;
	onClear: () => void;
} ) {
	const [ anchor, setAnchor ] = useState< Cell | null >( null );
	const [ focus, setFocus ] = useState< Cell | null >( null );
	const [ dragging, setDragging ] = useState( false );
	const [ name, setName ] = useState( '' );
	const rows = matrix.length;
	const columns = matrix[ 0 ]?.length ?? 0;
	const boxes = areaBoxes( matrix );
	const chosen = anchor && focus ? { from: anchor, to: focus } : null;
	const inside = ( cell: Cell ) =>
		!! chosen &&
		cell.row >= Math.min( chosen.from.row, chosen.to.row ) &&
		cell.row <= Math.max( chosen.from.row, chosen.to.row ) &&
		cell.column >= Math.min( chosen.from.column, chosen.to.column ) &&
		cell.column <= Math.max( chosen.from.column, chosen.to.column );
	const suggested = nextAreaName( matrix );
	const typed = name.trim();
	const valid = typed === '' || AREA_NAME.test( typed );
	const commit = ( next: AreaMatrix ) =>
		onChange( next.flat().some( ( cell ) => cell !== '.' ) ? next : null );
	const paint = ( value: string ) => {
		if ( ! chosen ) {
			return;
		}
		commit( paintArea( matrix, chosen.from, chosen.to, value ) );
		setAnchor( null );
		setFocus( null );
		setName( '' );
	};
	const resize = ( r: number, c: number ) =>
		commit( resizeAreas( matrix, r, c ) );

	return (
		<div className="zz-grid-areas">
			<span className="zz-field__label">
				{ __( 'Named areas', 'blubiq' ) }
			</span>
			<div
				className="zz-grid-areas__board"
				role="grid"
				aria-label={ __( 'Grid cells', 'blubiq' ) }
				style={ {
					gridTemplateColumns: `repeat(${ columns }, minmax(0, 1fr))`,
				} }
				onPointerUp={ () => setDragging( false ) }
				onPointerLeave={ () => setDragging( false ) }
			>
				{ matrix.map( ( row, r ) =>
					row.map( ( cell, c ) => {
						const here = { row: r, column: c };
						const label =
							cell === '.'
								? sprintf(
										/* translators: 1: Row, 2: Column. */
										__(
											'Row %1$d, column %2$d: empty',
											'blubiq'
										),
										r + 1,
										c + 1
									)
								: sprintf(
										/* translators: 1: Row, 2: Column, 3: Area name. */
										__(
											'Row %1$d, column %2$d: %3$s',
											'blubiq'
										),
										r + 1,
										c + 1,
										cell
									);
						return (
							<button
								key={ `${ r }-${ c }` }
								type="button"
								role="gridcell"
								className={ `zz-grid-areas__cell${
									inside( here ) ? ' is-chosen' : ''
								}${
									cell === '.'
										? ''
										: ` is-named zz-grid-tone-${ areaTone(
												cell
											) }`
								}` }
								aria-label={ label }
								aria-selected={ inside( here ) }
								onPointerDown={ ( event ) => {
									if ( event.shiftKey && anchor ) {
										setFocus( here );
										return;
									}
									setAnchor( here );
									setFocus( here );
									setDragging( true );
								} }
								onPointerEnter={ () => {
									if ( dragging ) {
										setFocus( here );
									}
								} }
								onKeyDown={ ( event ) => {
									if (
										event.key !== 'Enter' &&
										event.key !== ' '
									) {
										return;
									}
									event.preventDefault();
									if ( event.shiftKey && anchor ) {
										setFocus( here );
									} else {
										setAnchor( here );
										setFocus( here );
									}
								} }
							>
								{ cell === '.' ? '' : cell }
							</button>
						);
					} )
				) }
			</div>
			{   }
			<div className="zz-grid-areas__sizes">
				{ (
					[
						[
							__( 'Rows', 'blubiq' ),
							rows,
							__( 'Remove a row', 'blubiq' ),
							__( 'Add a row', 'blubiq' ),
							( next: number ) => resize( next, columns ),
						],
						[
							__( 'Columns', 'blubiq' ),
							columns,
							__( 'Remove a column', 'blubiq' ),
							__( 'Add a column', 'blubiq' ),
							( next: number ) => resize( rows, next ),
						],
					] as const
				 ).map( ( [ label, count, less, more, set ] ) => (
					<div key={ label } className="zz-grid-areas__stepper">
						<span className="zz-grid-areas__stepper-label">
							{ label }
						</span>
						<Tooltip text={ less }>
							<Button
								size="small"
								variant="secondary"
								icon={ <Icon name="minus" size={ 14 } /> }
								aria-label={ less }
								disabled={ count <= 1 }
								onClick={ () => set( count - 1 ) }
							/>
						</Tooltip>
						<output className="zz-grid-areas__count">
							{ count }
						</output>
						<Tooltip text={ more }>
							<Button
								size="small"
								variant="secondary"
								icon={ <Icon name="plus" size={ 14 } /> }
								aria-label={ more }
								disabled={ count >= 12 }
								onClick={ () => set( count + 1 ) }
							/>
						</Tooltip>
					</div>
				) ) }
			</div>
			{ chosen ? (
				<div className="zz-grid-areas__name">
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Area name', 'blubiq' ) }
						placeholder={ suggested }
						value={ name }
						onChange={ setName }
						help={
							valid
								? __(
										'Lowercase, digits and hyphens, for example hero or sidebar.',
										'blubiq'
									)
								: __(
										'The name starts with a letter and has only lowercase letters, digits and hyphens.',
										'blubiq'
									)
						}
						onKeyDown={ ( event: React.KeyboardEvent ) => {
							if ( event.key === 'Enter' && valid ) {
								paint( typed || suggested );
							}
						} }
					/>
					<div className="zz-grid-tracks__actions">
						<Button
							variant="primary"
							size="small"
							disabled={ ! valid }
							onClick={ () => paint( typed || suggested ) }
						>
							{ __( 'Give it a name', 'blubiq' ) }
						</Button>
						<Button
							variant="secondary"
							size="small"
							onClick={ () => paint( '.' ) }
						>
							{ __( 'Clear the cells', 'blubiq' ) }
						</Button>
					</div>
				</div>
			) : (
				<p className="zz-grid-areas__hint">
					{ __(
						'Drag across the cells (or click the first and Shift+click the last) to choose a rectangle.',
						'blubiq'
					) }
				</p>
			) }
			{ boxes.length > 0 && (
				<ul className="zz-grid-areas__list">
					{ boxes.map( ( box ) => (
						<li key={ box.name }>
							<span
								className={ `zz-grid-areas__dot zz-grid-tone-${ areaTone(
									box.name
								) }` }
								aria-hidden="true"
							/>
							<code>{ box.name }</code>
							<span className="zz-grid-areas__size">
								{ sprintf(
									/* translators: 1: Columns, 2: Rows. */
									__( '%1$d × %2$d', 'blubiq' ),
									box.columns,
									box.rows
								) }
							</span>
							<Button
								size="small"
								icon={ <Icon name="x" /> }
								label={ sprintf(
									/* translators: %s: Area name. */
									__( 'Remove the area %s', 'blubiq' ),
									box.name
								) }
								onClick={ () =>
									commit(
										matrix.map( ( row ) =>
											row.map( ( cell ) =>
												cell === box.name ? '.' : cell
											)
										)
									)
								}
							/>
						</li>
					) ) }
				</ul>
			) }
			{ boxes.length > 0 && (
				<Button
					variant="primary"
					size="small"
					isDestructive
					icon={ <Icon name="trash" /> }
					onClick={ onClear }
				>
					{ __( 'Remove all areas', 'blubiq' ) }
				</Button>
			) }
		</div>
	);
}

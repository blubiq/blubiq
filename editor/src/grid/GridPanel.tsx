








import { Button } from '../ui/Button';
import { __, sprintf, _x } from '../i18n';
import type { DocNode, Operation } from '../api/types';
import type { DeviceKey } from '../document/responsive';
import { styleAccess } from '../document/permissions';
import { useBreakpoints } from '../document/useBreakpoints';
import { ResponsiveField } from '../components/DeviceMark';
import { Field } from '../inspector/Field';
import { DebouncedText } from '../inspector/DebouncedText';
import type { StyleDef } from '../inspector/styleFields';
import { Details } from '../ui/Collapse';
import { GroupGuide } from '../components/GroupGuide';
import { Tooltip } from '../ui/Tooltip';
import { Choice } from '../ui/controls';
import { Icon } from '../ui/Icon';
import { useEditorStore } from '../store';
import { AreaPainter, areaTone } from './AreaPainter';
import { TrackEditor } from './TrackEditor';
import { parseAreas, resizeAreas, serializeAreas } from './areas';
import {
	columnsAt,
	type GridKey,
	gridOperation,
	gridStyle,
	gridValue,
	isGridNode,
} from './model';
import {
	clearAreasOperations,
	currentPreset,
	gridPresets,
	type GridPreset,
	presetOperations,
} from './presets';
import { expandTracks, parseSizes, parseTracks, tracksOf } from './tracks';
import './grid.css';

type Run = ( operations: Operation[], label: string ) => void;

const ITEMS = () => [
	{ value: 'start', label: __( 'Start', 'blubiq' ) },
	{ value: 'center', label: _x( 'Center', 'noun, grid position', 'blubiq' ) },
	{ value: 'end', label: __( 'Finish', 'blubiq' ) },
	{ value: 'stretch', label: __( 'Span', 'blubiq' ) },
];

const CONTENT = () => [
	...ITEMS(),
	{ value: 'between', label: __( 'Space between', 'blubiq' ) },
	{ value: 'around', label: __( 'Space around', 'blubiq' ) },
	{ value: 'evenly', label: __( 'Space evenly', 'blubiq' ) },
];

const RATIOS = [ '1/1', '4/3', '3/2', '16/9', '3/4', '2/3' ];

 
const gapDef = ( label: string ): StyleDef => ( {
	type: 'measure',
	label,
	responsive: true,
	free: 'length',
	measure: {
		units: [ 'px', 'em', 'rem', '%', 'vw' ],
		ranges: { px: { min: 0, max: 200, step: 1 } },
		tokens: 'spacing',
		custom: true,
	},
} );

 
function PresetThumb( { preset }: { preset: GridPreset } ) {
	const { thumb } = preset;
	const names = thumb.areas
		? Array.from(
				new Set( thumb.areas.join( ' ' ).split( /\s+/ ) )
			).filter( ( n ) => n !== '.' )
		: [];
	return (
		<span
			className="zz-grid-thumb"
			aria-hidden="true"
			style={ {
				gridTemplateColumns: thumb.columns,
				gridTemplateAreas: thumb.areas
					?.map( ( row ) => `"${ row }"` )
					.join( ' ' ),
			} }
		>
			{ ( names.length
				? names
				: Array.from( { length: thumb.cells }, ( _, i ) => String( i ) )
			).map( ( name ) => (
				<span
					key={ name }
					className={ `zz-grid-thumb__cell${
						names.length
							? ` zz-grid-tone-${ areaTone( name ) }`
							: ''
					}` }
					style={ names.length ? { gridArea: name } : undefined }
				/>
			) ) }
		</span>
	);
}

function PresetGallery( {
	node,
	device,
	run,
	columns,
}: {
	node: DocNode;
	device: DeviceKey;
	run: Run;
	columns: unknown;
} ) {
	const presets = gridPresets();
	const current = currentPreset( presets, node, columns );
	return (
		<div className="zz-grid-presets">
			<span className="zz-field__label">
				{ __( 'Templates', 'blubiq' ) }
			</span>
			<div className="zz-grid-presets__list">
				{ presets.map( ( preset ) => (
					<Tooltip key={ preset.id } text={ preset.label } contents>
						<button
							type="button"
							className={ `zz-grid-presets__item${
								current === preset.id ? ' is-current' : ''
							}` }
							aria-pressed={ current === preset.id }
							aria-label={ preset.label }
							onClick={ () =>
								run(
									presetOperations( node, preset, device ),
									sprintf(
										/* translators: %s: Grid template name. */
										__( 'Grid: %s', 'blubiq' ),
										preset.label
									)
								)
							}
						>
							<PresetThumb preset={ preset } />
						</button>
					</Tooltip>
				) ) }
			</div>
		</div>
	);
}

interface QueryStep {
	min: number;
	columns: number | string;
}

 
function QueryEditor( {
	value,
	onChange,
}: {
	value: QueryStep[] | undefined;
	onChange: ( next: QueryStep[] | undefined ) => void;
} ) {
	const steps = Array.isArray( value ) ? value : [];
	const set = ( i: number, patch: Partial< QueryStep > ) =>
		onChange(
			steps.map( ( step, j ) =>
				j === i ? { ...step, ...patch } : step
			)
		);
	return (
		<div className="zz-grid-query">
			<Field
				name="grid-query"
				def={ {
					type: 'toggle',
					label: __(
						'Columns based on the container width',
						'blubiq'
					),
					help: __(
						'Columns change with the space the grid has, not with the screen: the same grid in a narrow column or full-page arranges itself. It applies on all devices, in place of the columns above.',
						'blubiq'
					),
				} }
				value={ steps.length > 0 }
				onChange={ ( next ) =>
					onChange(
						next
							? [
									{ min: 0, columns: 1 },
									{ min: 480, columns: 2 },
									{ min: 900, columns: 3 },
								]
							: undefined
					)
				}
			/>
			{ steps.length > 0 && (
				<ol className="zz-grid-query__list">
					{ steps.map( ( step, i ) => (
						<li key={ i } className="zz-grid-query__step">
							<Field
								name={ `grid-query-min-${ i }` }
								def={ {
									type: 'number',
									label: __( 'From a width of', 'blubiq' ),
									units: [ 'px' ],
									min: 0,
									max: 2000,
								} }
								value={ step.min }
								onChange={ ( next ) => {
									const px = parseInt(
										String( next ?? 0 ),
										10
									);
									set( i, {
										min: Math.max(
											0,
											Math.min( 4000, px || 0 )
										),
									} );
								} }
							/>
							<Field
								name={ `grid-query-columns-${ i }` }
								def={ {
									type: 'number',
									label: __( 'Columns', 'blubiq' ),
									min: 1,
									max: 12,
								} }
								value={
									typeof step.columns === 'number'
										? step.columns
										: expandTracks(
												tracksOf( step.columns ) ?? []
											)?.length
								}
								onChange={ ( next ) =>
									typeof next === 'number' &&
									set( i, {
										columns: Math.max(
											1,
											Math.min( 24, Math.round( next ) )
										),
									} )
								}
							/>
							<Button
								size="small"
								icon={ <Icon name="trash" /> }
								isDestructive
								label={ __(
									'Remove this threshold',
									'blubiq'
								) }
								onClick={ () =>
									onChange(
										steps.length > 1
											? steps.filter(
													( _, j ) => j !== i
												)
											: undefined
									)
								}
							/>
						</li>
					) ) }
				</ol>
			) }
			{ steps.length > 0 && steps.length < 6 && (
				<Button
					variant="secondary"
					size="small"
					icon={ <Icon name="plus" /> }
					onClick={ () =>
						onChange( [
							...steps,
							{
								min:
									( steps[ steps.length - 1 ]?.min ?? 0 ) +
									400,
								columns:
									( typeof steps[ steps.length - 1 ]
										?.columns === 'number'
										? ( steps[ steps.length - 1 ]
												.columns as number )
										: 3 ) + 1,
							},
						] )
					}
				>
					{ __( 'Add a threshold', 'blubiq' ) }
				</Button>
			) }
		</div>
	);
}

export function GridPanel( {
	node,
	device,
	run,
}: {
	node: DocNode;
	device: DeviceKey;
	run: Run;
} ) {
	const level = useEditorStore( ( s ) => s.level );
	const bp = useBreakpoints();
	const access = styleAccess( level, node, 'grid', 'design' );
	if (
		access === 'hidden' ||
		( node.type !== 'section' && node.type !== 'container' ) ||
		( node.type === 'container' && ! isGridNode( node ) )
	) {
		return null;
	}
	const locked = access === 'locked';
	const grid = isGridNode( node );
	const value = ( key: GridKey ) => gridValue( node, key, device, bp );
	const change = (
		changes: Partial< Record< GridKey, unknown > >,
		label: string
	) => {
		const op = gridOperation( node, changes, device );
		if ( op ) {
			run(
				[ op ],
				sprintf(
					/* translators: %s: Grid field name. */
					__( 'Grid: %s', 'blubiq' ),
					label
				)
			);
		}
	};
	const responsive = ( children: React.ReactNode, key: string ) => (
		<ResponsiveField key={ key } active>
			{ children }
		</ResponsiveField>
	);

	const sectionChoice = node.type === 'section' && (
		<Choice
			label={ __( 'Section content', 'blubiq' ) }
			help={ __(
				'Flexbox: elements in a column or row. Grid: columns and rows, with cells to draw.',
				'blubiq'
			) }
			variant="segmented"
			allowUnset={ false }
			options={ [
				{ value: 'flex', label: __( 'Flexbox', 'blubiq' ) },
				{ value: 'grid', label: __( 'Grid', 'blubiq' ) },
			] }
			value={ grid ? 'grid' : 'flex' }
			onChange={ ( next ) =>
				run(
					[
						next === 'grid'
							? {
									op: 'update',
									nodeId: node.id,
									set: { 'style.grid': { columns: 2 } },
								}
							: {
									op: 'update',
									nodeId: node.id,
									unset: [ 'style.grid' ],
								},
					],
					__( 'Section content', 'blubiq' )
				)
			}
		/>
	);

	const columns = columnsAt( node, device, bp );
	const columnCount =
		expandTracks( tracksOf( columns ) ?? [] )?.length ??
		( typeof columns === 'number' ? columns : 3 );
	const areasValue = value( 'areas' );
	const rowsValue = value( 'rows' );
	const rowCount =
		expandTracks( parseTracks( rowsValue ) ?? tracksOf( rowsValue ) ?? [] )
			?.length || 2;
	const matrix =
		parseAreas( areasValue ) ??
		resizeAreas(
			null,
			Math.min( 12, rowCount ),
			Math.min( 12, columnCount )
		);

	return (
		<Details
			className="zz-style__group zz-grid-panel"
			summaryClassName="zz-style__title"
			summary={ __( 'Grid', 'blubiq' ) }
			aside={ <GroupGuide title={ __( 'Grid', 'blubiq' ) } /> }
			
			defaultOpen={ false }
		>
			<fieldset
				className={ `zz-style__fields${ locked ? ' zz-field-locked' : '' }` }
				disabled={ locked }
			>
				{ sectionChoice }
				{ grid && (
					<>
						<PresetGallery
							node={ node }
							device={ device }
							run={ run }
							columns={ columns }
						/>
						{ responsive(
							<TrackEditor
								axis="columns"
								value={ columns }
								onChange={ ( next ) =>
									change(
										{ columns: next },
										__( 'Columns', 'blubiq' )
									)
								}
							/>,
							'columns'
						) }
						{ responsive(
							<TrackEditor
								axis="rows"
								value={ rowsValue }
								onChange={ ( next ) =>
									change(
										{ rows: next },
										__( 'Rows', 'blubiq' )
									)
								}
							/>,
							'rows'
						) }
						{ responsive(
							<DebouncedText
								code
								label={ __( 'Height of new rows', 'blubiq' ) }
								help={ __(
									'The rows that appear on their own: auto (as tall as the content), 200px, or minmax(160px, auto) for a minimum.',
									'blubiq'
								) }
								placeholder="auto"
								value={ String( value( 'autoRows' ) ?? '' ) }
								validate={ ( text ) =>
									text.trim() === '' || parseSizes( text )
										? null
										: __(
												'Write one or more sizes without repeat(): auto, 200px, minmax(160px, auto).',
												'blubiq'
											)
								}
								onChange={ ( text ) =>
									change(
										{ autoRows: text.trim() || undefined },
										__( 'Height of new rows', 'blubiq' )
									)
								}
							/>,
							'autoRows'
						) }
						<Field
							name="grid-equal-rows"
							def={ {
								type: 'toggle',
								label: __(
									'All rows the same height',
									'blubiq'
								),
								help: __(
									'Each row as tall as the tallest: cards in a row all the same height.',
									'blubiq'
								),
							} }
							value={ value( 'equalRows' ) }
							onChange={ ( next ) =>
								change(
									{ equalRows: next ? true : undefined },
									__( 'All rows the same height', 'blubiq' )
								)
							}
						/>
						{ responsive(
							<Field
								name="grid-column-gap"
								def={ gapDef(
									__( 'Space between columns', 'blubiq' )
								) }
								free="length"
								value={ value( 'columnGap' ) }
								onChange={ ( next ) =>
									change(
										{ columnGap: next },
										__( 'Space between columns', 'blubiq' )
									)
								}
							/>,
							'columnGap'
						) }
						{ responsive(
							<Field
								name="grid-row-gap"
								def={ gapDef(
									__( 'Space between rows', 'blubiq' )
								) }
								free="length"
								value={ value( 'rowGap' ) }
								onChange={ ( next ) =>
									change(
										{ rowGap: next },
										__( 'Space between rows', 'blubiq' )
									)
								}
							/>,
							'rowGap'
						) }
						{ responsive(
							<Field
								name="justifyItems"
								def={ {
									type: 'select',
									label: __(
										'In the cell, horizontally',
										'blubiq'
									),
									options: ITEMS(),
								} }
								value={ value( 'justifyItems' ) }
								onChange={ ( next ) =>
									change(
										{ justifyItems: next },
										__(
											'In the cell, horizontally',
											'blubiq'
										)
									)
								}
							/>,
							'justifyItems'
						) }
						{ responsive(
							<Field
								name="alignItems"
								def={ {
									type: 'select',
									label: __(
										'In the cell, vertically',
										'blubiq'
									),
									options: ITEMS(),
								} }
								value={ value( 'alignItems' ) }
								onChange={ ( next ) =>
									change(
										{ alignItems: next },
										__(
											'In the cell, vertically',
											'blubiq'
										)
									)
								}
							/>,
							'alignItems'
						) }
						{ responsive(
							<Field
								name="grid-justify-content"
								def={ {
									type: 'select',
									label: __(
										'Columns in the container',
										'blubiq'
									),
									help: __(
										'Where the columns go if they don’t fill the whole width (columns in px).',
										'blubiq'
									),
									options: CONTENT(),
								} }
								value={ value( 'justifyContent' ) }
								onChange={ ( next ) =>
									change(
										{ justifyContent: next },
										__(
											'Columns in the container',
											'blubiq'
										)
									)
								}
							/>,
							'justifyContent'
						) }
						{ responsive(
							<Field
								name="grid-align-content"
								def={ {
									type: 'select',
									label: __(
										'Rows in the container',
										'blubiq'
									),
									help: __(
										'Where the rows go if the container is taller (with a minimum height).',
										'blubiq'
									),
									options: CONTENT(),
								} }
								value={ value( 'alignContent' ) }
								onChange={ ( next ) =>
									change(
										{ alignContent: next },
										__( 'Rows in the container', 'blubiq' )
									)
								}
							/>,
							'alignContent'
						) }
						{ responsive(
							<Field
								name="grid-flow"
								def={ {
									type: 'select',
									label: __( 'Auto-flow', 'blubiq' ),
									help: __(
										'In what order elements without a place fill the cells. “Fill the gaps” moves small elements forward into the spaces left by large ones.',
										'blubiq'
									),
									options: [
										{
											value: 'row',
											label: __( 'Row by row', 'blubiq' ),
										},
										{
											value: 'column',
											label: __(
												'Column by column',
												'blubiq'
											),
										},
										{
											value: 'dense',
											label: __(
												'Row by row, fill the gaps',
												'blubiq'
											),
										},
										{
											value: 'column dense',
											label: __(
												'Column by column, fill the gaps',
												'blubiq'
											),
										},
									],
								} }
								value={ value( 'flow' ) }
								onChange={ ( next ) =>
									change(
										{ flow: next },
										__( 'Auto-flow', 'blubiq' )
									)
								}
							/>,
							'flow'
						) }
						{ responsive(
							<AreaPainter
								matrix={ matrix }
								onChange={ ( next ) =>
									change(
										{
											areas: next
												? serializeAreas( next )
												: undefined,
										},
										__( 'Named areas', 'blubiq' )
									)
								}
								onClear={ () =>
									run(
										clearAreasOperations( node ),
										__( 'Grid: areas removed', 'blubiq' )
									)
								}
							/>,
							'areas'
						) }
						<h4 className="zz-style__subtitle">
							{ __( 'More grid options', 'blubiq' ) }
						</h4>
						<Field
							name="grid-masonry"
							def={ {
								type: 'toggle',
								label: __( 'Masonry', 'blubiq' ),
								help: __(
									'Elements of different heights interlock in columns with no gaps, like a photo board. Where the browser can’t do it, a small script does, loaded only on these pages.',
									'blubiq'
								),
							} }
							value={ value( 'masonry' ) }
							onChange={ ( next ) =>
								change(
									{ masonry: next ? true : undefined },
									__( 'Masonry', 'blubiq' )
								)
							}
						/>
						<Field
							name="grid-ratio"
							def={ {
								type: 'select',
								label: __( 'Cell proportions', 'blubiq' ),
								help: __(
									'Each grid element takes these proportions (e.g. squares for a gallery), if it has none of its own.',
									'blubiq'
								),
								options: [
									{
										value: '',
										label: _x(
											'Free',
											'feminine plural, grid cells',
											'blubiq'
										),
									},
									...RATIOS.map( ( ratio ) => ( {
										value: ratio,
										label: ratio.replace( '/', ' : ' ),
									} ) ),
								],
							} }
							value={ value( 'ratio' ) ?? '' }
							onChange={ ( next ) =>
								change(
									{ ratio: next || undefined },
									__( 'Cell proportions', 'blubiq' )
								)
							}
						/>
						<QueryEditor
							value={
								value( 'query' ) as QueryStep[] | undefined
							}
							onChange={ ( next ) =>
								change(
									{ query: next },
									__( 'Columns based on width', 'blubiq' )
								)
							}
						/>
						{ gridStyle( node ) && (
							<p className="zz-grid-panel__note">
								{ __(
									'In the canvas: drag the dividers between columns to change their width, “+” adds a column or row; select an element and drag its edges to span more cells.',
									'blubiq'
								) }
							</p>
						) }
					</>
				) }
			</fieldset>
		</Details>
	);
}

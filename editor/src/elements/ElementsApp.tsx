









import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { __, _n, sprintf, _x } from '../i18n';
import { SearchField } from '../ui/controls';
import { Icon } from '../ui/Icon';
import { InfoTip } from '../ui/InfoTip';
import { announceSaveBarSource } from '../ui/savebar-source';
import { Select } from '../ui/Select';
import { DataTable, type DataColumn } from '../ui/DataTable';
import { Switch } from '../ui/Switch';
import { Toast, useToast } from '../ui/Toast';
import { AccessDialog } from './AccessDialog';
import {
	elementsApi,
	errorText,
	type ElementsDraft,
	type ElementsState,
	type IndexStatus,
	type IndexSummary,
	type Person,
} from './api';
import {
	accessOf,
	accessSummary,
	buildRows,
	draftOf,
	type ElementRow,
	filterRows,
	type Filters,
	isEnabled,
	NO_FILTERS,
	pluginKey,
	sameDraft,
	sortRows,
	withAccess,
	withEnabled,
} from './model';
import { PremiumBadge, WidgetTile } from './parts';
import { UsageDialog } from './UsageDialog';
import { Skeleton } from '../ui/Loader';

 
const STEP_PAUSE = 1500;

const EMPTY_DRAFT: ElementsDraft = { disabled: [], access: {} };

export function ElementsApp() {
	const [ state, setState ] = useState< ElementsState | null >( null );
	const [ failed, setFailed ] = useState( '' );
	const [ draft, setDraft ] = useState< ElementsDraft >( EMPTY_DRAFT );
	const [ saved, setSaved ] = useState< ElementsDraft >( EMPTY_DRAFT );
	const [ people, setPeople ] = useState( () => new Map< number, Person >() );
	const [ filters, setFilters ] = useState< Filters >( NO_FILTERS );
	const [ editing, setEditing ] = useState< string | null >( null );
	const [ usageOf, setUsageOf ] = useState< string | null >( null );
	const [ rebuilding, setRebuilding ] = useState( false );
	const [ toast, notify, closeToast ] = useToast();
	const box = useRef< HTMLDivElement >( null );

	const addPeople = useCallback( ( found: Person[] ) => {
		if ( ! found.length ) {
			return;
		}
		setPeople( ( current ) => {
			const next = new Map( current );
			found.forEach( ( person ) => next.set( person.id, person ) );
			return next;
		} );
	}, [] );

	const apply = useCallback(
		( next: ElementsState ) => {
			const fresh = draftOf( next.elements );
			setState( next );
			setDraft( fresh );
			setSaved( fresh );
			addPeople( next.people );
		},
		[ addPeople ]
	);

	const load = useCallback( () => {
		setFailed( '' );
		elementsApi
			.get()
			.then( apply )
			.catch( ( error ) => setFailed( errorText( error ) ) );
	}, [ apply ] );
	useEffect( load, [ load ] );

	

	const dirty = ! sameDraft( draft, saved );
	const latest = useRef( { draft, saved } );
	latest.current = { draft, saved };
	
	const announced = useRef( false );
	useEffect( () => {
		if ( ! box.current || ( ! dirty && ! announced.current ) ) {
			return;
		}
		announced.current = true;
		announceSaveBarSource( box.current, {
			id: 'element-manager',
			dirty,
			save: async () => {
				try {
					apply( await elementsApi.save( latest.current.draft ) );
					notify( __( 'Widgets saved.', 'blubiq' ) );
					return true;
				} catch ( error ) {
					notify( errorText( error ), 'error' );
					return false;
				}
			},
			reset: () => setDraft( latest.current.saved ),
		} );
	}, [ dirty, apply, notify ] );

	

	const index = state?.index;
	const applyIndex = useCallback( ( result: IndexStatus ) => {
		setState( ( current ) =>
			current
				? {
						...current,
						index: result.index,
						elements: current.elements.map( ( element ) => ( {
							...element,
							...( result.totals[ element.key ] ?? {
								uses: 0,
								posts: 0,
								live: 0,
							} ),
						} ) ),
					}
				: current
		);
	}, [] );
	
	const running = index?.status === 'running';
	useEffect( () => {
		if ( ! running ) {
			return undefined;
		}
		let live = true;
		let timer = 0;
		const next = () => {
			elementsApi
				.step()
				.then( ( result ) => {
					if ( ! live ) {
						return;
					}
					applyIndex( result );
					if ( result.index.status === 'running' ) {
						timer = window.setTimeout( next, STEP_PAUSE );
					}
				} )
				.catch( () => {
					
					if ( live ) {
						timer = window.setTimeout( next, STEP_PAUSE * 4 );
					}
				} );
		};
		timer = window.setTimeout( next, 300 );
		return () => {
			live = false;
			window.clearTimeout( timer );
		};
	}, [ running, applyIndex ] );

	const rebuild = () => {
		setRebuilding( true );
		elementsApi
			.rebuild()
			.then( applyIndex )
			.catch( ( error ) => notify( errorText( error ), 'error' ) )
			.finally( () => setRebuilding( false ) );
	};

	

	const rows = useMemo(
		() => ( state ? buildRows( state.elements ) : [] ),
		[ state ]
	);
	const visible = useMemo(
		() => sortRows( filterRows( rows, filters, draft ), 'panel' ),
		[ rows, filters, draft ]
	);

	if ( ! state ) {
		return (
			<div className="zz-elements" ref={ box }>
				{ failed ? (
					<div className="zz-el-card zz-el-failed" role="alert">
						<p>
							{ __( 'I can’t read the widgets.', 'blubiq' ) }{ ' ' }
							{ failed }
						</p>
						<button
							type="button"
							className="button"
							onClick={ load }
						>
							{ __( 'Try again', 'blubiq' ) }
						</button>
					</div>
				) : (
					<Skeleton
						shape="table"
						count={ 6 }
						label={ __( 'Loading widgets…', 'blubiq' ) }
					/>
				) }
			</div>
		);
	}

	const editingRow = rows.find( ( row ) => row.key === editing );
	const usageRow = rows.find( ( row ) => row.key === usageOf );
	const counted = state.index.status === 'done';
	const used = rows.filter( ( row ) => row.uses > 0 ).length;
	const off = draft.disabled.length;

	const isChanged = ( row: ElementRow ) =>
		isEnabled( draft, row.key ) !== isEnabled( saved, row.key ) ||
		JSON.stringify( accessOf( draft, row.key ) ) !==
			JSON.stringify( accessOf( saved, row.key ) );
	const summaryOf = ( row: ElementRow ) =>
		row.structural
			? __( 'Everyone (needed for the structure)', 'blubiq' )
			: accessSummary( accessOf( draft, row.key ), state.roles, people );
	const cell = (
		part: 'widget' | 'status' | 'plugin' | 'usage' | 'access'
	) =>
		function render( row: ElementRow ) {
			return (
				<ElementCell
					part={ part }
					row={ row }
					counted={ counted }
					enabled={ isEnabled( draft, row.key ) }
					changed={ isChanged( row ) }
					summary={ summaryOf( row ) }
					onToggle={ ( on ) =>
						setDraft( ( current ) =>
							withEnabled( current, row.key, on )
						)
					}
					onAccess={ () => setEditing( row.key ) }
					onUsage={ () => setUsageOf( row.key ) }
				/>
			);
		};
	const columns: DataColumn< ElementRow >[] = [
		{
			key: 'name',
			label: __( 'Widget', 'blubiq' ),
			className: 'zz-el-col-widget',
			value: ( row ) => row.title,
			render: cell( 'widget' ),
		},
		{
			key: 'status',
			label: __( 'Status', 'blubiq' ),
			className: 'zz-el-col-status',
			value: ( row ) =>
				isEnabled( draft, row.key )
					? __( 'Active', 'blubiq' )
					: _x( 'Disabled', 'element state, masculine', 'blubiq' ),
			sortable: false,
			render: cell( 'status' ),
		},
		{
			key: 'plugin',
			label: __( 'Plugin', 'blubiq' ),
			className: 'zz-el-col-plugin',
			value: ( row ) =>
				row.source === 'blubiq' ? 'blubiq' : row.plugin,
			sortable: false,
			render: cell( 'plugin' ),
		},
		{
			key: 'uses',
			label: _x( 'Usage', 'elements app, usage', 'blubiq' ),
			className: 'zz-el-col-usage',
			numeric: true,
			value: ( row ) => row.uses,
			render: cell( 'usage' ),
		},
		{
			key: 'access',
			label: __( 'Authorization', 'blubiq' ),
			className: 'zz-el-col-access',
			value: ( row ) => summaryOf( row ),
			sortable: false,
			render: cell( 'access' ),
		},
	];

	const groups = [
		...new Map( rows.map( ( row ) => [ row.group, row.groupLabel ] ) ),
	].sort(
		( a, b ) =>
			( rows.find( ( row ) => row.group === a[ 0 ] )?.order ?? 0 ) -
			( rows.find( ( row ) => row.group === b[ 0 ] )?.order ?? 0 )
	);
	const plugins = [
		...new Map(
			rows.map( ( row ) => [
				pluginKey( row ),
				row.source === 'blubiq' ? 'blubiq' : row.plugin,
			] )
		),
	];

	return (
		<div className="zz-elements" ref={ box }>
			<div className="zz-el-summary">
				<div className="zz-el-summary__main">
					<p className="zz-el-summary__counts">
						{ sprintf(
							/* translators: %d: Number of widgets. */
							_n(
								'%d widget',
								'%d widgets',
								rows.length,
								'blubiq'
							),
							rows.length
						) }
						{ counted && (
							<>
								{ ' · ' }
								{ sprintf(
									/* translators: %d: Widgets used at least once. */
									_n(
										'%d in use',
										'%d in use',
										used,
										'blubiq'
									),
									used
								) }
							</>
						) }
						{ off > 0 && (
							<>
								{ ' · ' }
								{ sprintf(
									/* translators: %d: Disabled widgets. */
									_n(
										'%d disabled',
										'%d disabled',
										off,
										'blubiq'
									),
									off
								) }
							</>
						) }
					</p>
					<IndexLine index={ state.index } />
				</div>
				<RebuildButton
					index={ state.index }
					busy={ rebuilding }
					onRebuild={ rebuild }
				/>
			</div>

			<p className="zz-el-lead">
				{ __(
					'A widget’s code (style and script) is only loaded on pages that show it: a widget that’s “Not in use” doesn’t weigh on the site. Turn off the ones you don’t want in the Widget panel: where they already exist they stay visible.',
					'blubiq'
				) }
			</p>

			{ state.pluginErrors.length > 0 && (
				<div className="zz-el-note is-warn" role="status">
					<Icon name="triangle-alert" size={ 16 } />
					<span>
						{ __(
							'Some components from other plugins can’t be used:',
							'blubiq'
						) }
						<ul>
							{ state.pluginErrors.map( ( error, i ) => (
								<li key={ i }>
									<strong>{ error.plugin }</strong>
									{ ` · ${ error.name }: ${ error.message }` }
								</li>
							) ) }
						</ul>
					</span>
				</div>
			) }

			<div className="zz-el-toolbar">
				<SearchField
					className="zz-el-search"
					label={ __( 'Search widgets', 'blubiq' ) }
					placeholder={ __( 'Search widgets…', 'blubiq' ) }
					value={ filters.query }
					onChange={ ( query ) =>
						setFilters( { ...filters, query } )
					}
				/>
				<Select
					label={ __( 'Category', 'blubiq' ) }
					value={ filters.group }
					options={ [
						{
							value: '',
							label: _x( 'All', 'feminine plural', 'blubiq' ),
						},
						...groups.map( ( [ value, label ] ) => ( {
							value,
							label,
						} ) ),
					] }
					onChange={ ( group ) =>
						setFilters( { ...filters, group } )
					}
				/>
				<Select
					label={ __( 'Plugin', 'blubiq' ) }
					value={ filters.plugin }
					options={ [
						{ value: '', label: __( 'All', 'blubiq' ) },
						...plugins.map( ( [ value, label ] ) => ( {
							value,
							label,
						} ) ),
					] }
					onChange={ ( plugin ) =>
						setFilters( { ...filters, plugin } )
					}
				/>
				<Select
					label={ __( 'Status', 'blubiq' ) }
					value={ filters.status }
					options={ [
						{ value: '', label: __( 'All', 'blubiq' ) },
						{ value: 'used', label: __( 'In use', 'blubiq' ) },
						{
							value: 'unused',
							label: __( 'Not in use', 'blubiq' ),
						},
						{ value: 'off', label: __( 'Disabled', 'blubiq' ) },
						{
							value: 'limited',
							label: __( 'Only for some', 'blubiq' ),
						},
					] }
					onChange={ ( status ) =>
						setFilters( {
							...filters,
							status: status as Filters[ 'status' ],
						} )
					}
				/>
			</div>

			<DataTable
				wrapClass="zz-el-card zz-el-table-wrap"
				className="zz-el-table"
				label={ __( 'Site widgets', 'blubiq' ) }
				id="elements"
				columns={ columns }
				rows={ visible }
				rowKey={ ( row ) => row.key }
				
				sortBy="panel"
				rowClass={ ( row ) =>
					`${ isEnabled( draft, row.key ) ? '' : 'is-off' }${
						isChanged( row ) ? ' is-changed' : ''
					}`
				}
				empty={
					<>
						<p>
							{ __(
								'No widgets match these filters.',
								'blubiq'
							) }
						</p>
						<button
							type="button"
							className="button"
							onClick={ () => setFilters( NO_FILTERS ) }
						>
							{ __( 'Clear filters', 'blubiq' ) }
						</button>
					</>
				}
			/>

			<p className="zz-el-foot">
				{ __(
					'Another plugin can add its widgets to blubiq: they appear here with its name.',
					'blubiq'
				) }
			</p>

			{ editingRow && (
				<AccessDialog
					row={ editingRow }
					access={ accessOf( draft, editingRow.key ) }
					roles={ state.roles }
					people={ people }
					onPeople={ addPeople }
					onApply={ ( access ) => {
						setDraft( ( current ) =>
							withAccess( current, editingRow.key, access )
						);
						setEditing( null );
					} }
					onClose={ () => setEditing( null ) }
				/>
			) }
			{ usageRow && (
				<UsageDialog
					row={ usageRow }
					onClose={ () => setUsageOf( null ) }
				/>
			) }
			<Toast toast={ toast } onClose={ closeToast } />
		</div>
	);
}







function IndexLine( { index }: { index: IndexSummary } ) {
	let text: string = __( 'Usage counting hasn’t started yet.', 'blubiq' );
	if ( index.status === 'running' ) {
		text = sprintf(
			/* translators: 1: Percentage, 2: Items counted, 3: Total items. */
			__(
				'Counting widgets in pages, templates and global blocks: %1$d%% (%2$d of %3$d).',
				'blubiq'
			),
			index.percent,
			index.done,
			index.total
		);
	} else if ( index.status === 'done' ) {
		
		text = index.finishedLabel
			? sprintf(
					/* translators: %s: Date and time of the last full count. */
					__(
						'Uses counted in pages, templates, popups and global blocks, last full count on %s. They update automatically when you save.',
						'blubiq'
					),
					index.finishedLabel
				)
			: __(
					'Uses counted in pages, templates, popups and global blocks. They update automatically when you save.',
					'blubiq'
				);
	}
	return (
		<div className="zz-el-index">
			<p className="zz-el-index__text" role="status">
				{ text }
			</p>
			{ index.status === 'running' && (
				<span
					className="zz-el-progress"
					role="progressbar"
					aria-label={ __( 'Usage count', 'blubiq' ) }
					aria-valuemin={ 0 }
					aria-valuemax={ 100 }
					aria-valuenow={ index.percent }
				>
					<span style={ { width: `${ index.percent }%` } } />
				</span>
			) }
		</div>
	);
}









function RebuildButton( {
	index,
	busy,
	onRebuild,
}: {
	index: IndexSummary;
	busy: boolean;
	onRebuild: () => void;
} ) {
	return (
		<button
			type="button"
			className={ `button zz-el-rebuild${
				busy ? ' zz-is-loading' : ''
			}` }
			aria-busy={ busy || undefined }
			disabled={ busy || index.status === 'running' }
			onClick={ onRebuild }
		>
			<Icon name="refresh" size={ 15 } />
			{ index.status === 'none'
				? __( 'Count now', 'blubiq' )
				: __( 'Recount', 'blubiq' ) }
		</button>
	);
}















function ElementCell( {
	part,
	row,
	counted,
	enabled,
	changed,
	summary,
	onToggle,
	onAccess,
	onUsage,
}: {
	part: 'widget' | 'status' | 'plugin' | 'usage' | 'access';
	row: ElementRow;
	counted: boolean;
	enabled: boolean;
	changed: boolean;
	summary: string;
	onToggle: ( on: boolean ) => void;
	onAccess: () => void;
	onUsage: () => void;
} ) {
	const inUse = row.uses > 0;
	const switchLabel = sprintf(
		/* translators: %s: Widget name. */
		__( '“%s” in the Widget panel', 'blubiq' ),
		row.title
	);
	let badge = (
		<span className="zz-el-badge is-muted">
			{ __( 'To count', 'blubiq' ) }
		</span>
	);
	if ( inUse ) {
		badge = (
			<span className="zz-el-badge is-on">
				{ __( 'Active', 'blubiq' ) }
			</span>
		);
	} else if ( counted ) {
		badge = (
			<span className="zz-el-badge">
				{ __( 'Not in use', 'blubiq' ) }
			</span>
		);
	}
	
	let statusTip: string = __(
		'Not in use: it isn’t on any page, so none of its code is loaded.',
		'blubiq'
	);
	if ( row.structural ) {
		statusTip = __(
			'Always active: it’s needed for the page structure.',
			'blubiq'
		);
	} else if ( inUse ) {
		statusTip = __(
			'Active: it’s used on some page, template or block. Its code is only loaded on pages that show it.',
			'blubiq'
		);
	}
	switch ( part ) {
		case 'widget':
			return (
				<>
					<span className="zz-el-widget">
						<WidgetTile row={ row } />
						<span className="zz-el-widget__text">
							<span className="zz-el-widget__name">
								{ row.title }
								{ changed && (
									<span
										className="zz-el-dot"
										title={ __( 'To save', 'blubiq' ) }
									>
										<span className="screen-reader-text">
											{ __(
												'(change to save)',
												'blubiq'
											) }
										</span>
									</span>
								) }
							</span>
							<span className="zz-el-widget__group">
								{ row.groupLabel }
							</span>
						</span>
					</span>
				</>
			);
		case 'status':
			return (
				<>
					<span className="zz-el-status">
						{ badge }
						<InfoTip
							label={ __( 'What the status means', 'blubiq' ) }
							text={ statusTip }
						/>
						<Switch
							checked={ row.structural || enabled }
							disabled={ row.structural }
							onChange={ onToggle }
							label={ switchLabel }
						/>
					</span>
					{ ! enabled && (
						<span className="zz-el-off">
							{ inUse
								? sprintf(
										/* translators: %d: How many times the widget is used. */
										_n(
											'Disabled. It’s used %d time: it stays visible where it already exists.',
											'Disabled. It’s used %d times: it stays visible where it already exists.',
											row.uses,
											'blubiq'
										),
										row.uses
									)
								: __(
										'Disabled: it doesn’t appear in the Widget panel.',
										'blubiq'
									) }
						</span>
					) }
				</>
			);
		case 'plugin':
			return (
				<>
					<span className="zz-el-plugin">
						{ row.source === 'blubiq' ? 'blubiq' : row.plugin }
						{ row.premium && <PremiumBadge /> }
					</span>
				</>
			);
		case 'usage':
			return (
				<>
					{ counted || inUse ? (
						<span className="zz-el-usage">
							<span className="zz-el-usage__count">
								{ row.uses }
							</span>
							{ inUse && (
								<>
									<span className="zz-el-usage__where">
										{ sprintf(
											/* translators: %d: Number of items. */
											_n(
												'in %d place',
												'in %d places',
												row.posts,
												'blubiq'
											),
											row.posts
										) }
									</span>
									<button
										type="button"
										className="zz-cache-info zz-el-usage__info"
										aria-label={ sprintf(
											/* translators: %s: Widget name. */
											__(
												'Where “%s” is used',
												'blubiq'
											),
											row.title
										) }
										aria-haspopup="dialog"
										onClick={ onUsage }
									>
										<Icon name="info" size={ 15 } />
									</button>
								</>
							) }
						</span>
					) : (
						<span className="zz-el-muted">—</span>
					) }
				</>
			);
		default:
			return (
				<>
					<span className="zz-el-access">
						<span className="zz-el-access__summary">
							{ summary }
						</span>
						{ ! row.structural && (
							<button
								type="button"
								className="button zz-el-access__edit"
								aria-haspopup="dialog"
								aria-label={ sprintf(
									/* translators: %s: Widget name. */
									__( 'Who can use “%s”', 'blubiq' ),
									row.title
								) }
								onClick={ onAccess }
							>
								<Icon name="users" size={ 15 } />
								{ __( 'Edit', 'blubiq' ) }
							</button>
						) }
					</span>
				</>
			);
	}
}

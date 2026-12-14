




import { useState } from 'react';
import { __, sprintf, _x } from '../i18n';
import { Tabs } from '../ui/controls';
import { Icon } from '../ui/Icon';
import { CountUp } from '../ui/motion';
import { formatNumber, valueLabel } from './format';
import type { Filters, Part, Report, Row } from './types';
import { ValueIcon } from './ValueIcon';
import { DataTable as UiDataTable, type DataColumn } from '../ui/DataTable';

export interface PanelTab {
	part: Part;
	label: string;
}

 
export function filterFor(
	part: Part,
	row: Row
): [ keyof Filters, string ] | null {
	switch ( part ) {
		case 'pages':
			return [ 'page', row.value ];
		case 'target':
		case 'depth':
			return null;
		default:
			return [ part, row.value ];
	}
}

 
export const rowMetric = ( part: Part ): 'views' | 'visitors' =>
	[ 'pages', 'event', 'target' ].includes( part ) ? 'views' : 'visitors';

 
export function rowLabel( part: Part, row: Row, locale: string ): string {
	if ( part === 'pages' || part === 'entry' || part === 'exit' ) {
		return row.title || row.path || __( 'Page', 'blubiq' );
	}
	if ( part === 'target' ) {
		return row.meta
			? `${ valueLabel( 'event', row.event ?? '', locale ) } · ${ row.meta }`
			: valueLabel( 'event', row.event ?? '', locale );
	}
	return valueLabel( part, row.value, locale );
}

 
export type AddFilter = (
	key: keyof Filters,
	value: string,
	label: string,
	postId?: number
) => void;

export function BarList( {
	part,
	rows,
	locale,
	onFilter,
	metric = rowMetric( part ),
	format,
}: {
	part: Part;
	rows: Row[];
	locale: string;
	onFilter?: AddFilter;
	metric?: 'views' | 'visitors' | 'visits' | 'conversions' | 'revenue';
	format?: ( value: number ) => string;
} ) {
	const max = Math.max( 1, ...rows.map( ( row ) => row[ metric ] ) );
	const show = format ?? ( ( n: number ) => formatNumber( n, locale ) );
	if ( ! rows.length ) {
		return <Empty />;
	}
	return (
		<ul className="zz-stats-list">
			{ rows.map( ( row, i ) => {
				const label = rowLabel( part, row, locale );
				const filter = onFilter ? filterFor( part, row ) : null;
				const sub =
					( part === 'pages' ||
						part === 'entry' ||
						part === 'exit' ) &&
					row.title
						? row.path
						: '';
				const content = (
					<>
						<span
							className="zz-stats-list__bar zz-grow-x"
							style={
								{
									width: `${ ( row[ metric ] / max ) * 100 }%`,
									'--zz-i': Math.min( i, 12 ),
								} as React.CSSProperties
							}
							aria-hidden="true"
						/>
						<span className="zz-stats-list__label">
							<span className="zz-stats-list__name">
								<ValueIcon part={ part } value={ row.value } />
								{ label }
							</span>
							{ sub && (
								<span className="zz-stats-list__sub">
									{ sub }
								</span>
							) }
						</span>
						<CountUp
							className="zz-stats-list__value"
							value={ row[ metric ] }
							format={ show }
						/>
					</>
				);
				return (
					<li key={ `${ row.value }` }>
						{ filter ? (
							<button
								type="button"
								className="zz-stats-list__row"
								onClick={ () =>
									onFilter!(
										filter[ 0 ],
										filter[ 1 ],
										label,
										row.postId
									)
								}
								aria-label={ sprintf(
									/* translators: 1: Entry, 2: Number. */
									__( '%1$s, %2$s: filter', 'blubiq' ),
									label,
									show( row[ metric ] )
								) }
							>
								{ content }
							</button>
						) : (
							<div className="zz-stats-list__row">
								{ content }
							</div>
						) }
					</li>
				);
			} ) }
		</ul>
	);
}

 
export function Empty( { text }: { text?: string } ) {
	return (
		<p className="zz-stats-list__empty">
			{ text ?? __( 'No data in the period.', 'blubiq' ) }
		</p>
	);
}

 
export function Card( {
	title,
	subtitle,
	actions,
	children,
	className = '',
	index = 0,
}: {
	title?: string;
	subtitle?: React.ReactNode;
	actions?: React.ReactNode;
	children: React.ReactNode;
	className?: string;
	 
	index?: number;
} ) {
	return (
		<section
			className={ `zz-stats-card zz-rise ${ className }`.trim() }
			style={ { '--zz-i': index } as React.CSSProperties }
		>
			{ ( title || actions ) && (
				<header className="zz-stats-card__head">
					<div>
						{ title && <h2>{ title }</h2> }
						{ subtitle && (
							<p className="zz-stats-card__sub">{ subtitle }</p>
						) }
					</div>
					{ actions && (
						<div className="zz-stats-card__actions">
							{ actions }
						</div>
					) }
				</header>
			) }
			{ children }
		</section>
	);
}

 
export function Stat( {
	label,
	value,
	format,
	hint,
}: {
	label: string;
	value: number;
	format: ( value: number ) => string;
	hint?: string;
} ) {
	return (
		<div className="zz-stats-stat">
			<span className="zz-stats-stat__label">{ label }</span>
			<CountUp
				className="zz-stats-stat__value"
				value={ value }
				format={ format }
			/>
			{ hint && <span className="zz-stats-stat__hint">{ hint }</span> }
		</div>
	);
}

export function Panel( {
	title,
	tabs,
	report,
	locale,
	onFilter,
	onMore,
	index = 0,
}: {
	title: string;
	tabs: PanelTab[];
	report: Report;
	locale: string;
	onFilter: AddFilter;
	onMore?: ( part: Part, title: string ) => void;
	index?: number;
} ) {
	const [ tab, setTab ] = useState< Part >( tabs[ 0 ].part );
	const current = tabs.find( ( t ) => t.part === tab ) ?? tabs[ 0 ];
	const rows = report.breakdowns[ current.part ] ?? [];
	const metric = rowMetric( current.part );
	return (
		<Card
			title={ title }
			className="zz-stats-panel"
			index={ index }
			actions={
				tabs.length > 1 && (
					<Tabs
						tabs={ tabs.map( ( t ) => [ t.part, t.label ] ) }
						value={ current.part }
						onChange={ setTab }
						label={ title }
					/>
				)
			}
		>
			<div className="zz-stats-panel__columns" aria-hidden="true">
				<span>{ current.label }</span>
				<span>
					{ metric === 'views'
						? __( 'Times', 'blubiq' )
						: __( 'Visitors', 'blubiq' ) }
				</span>
			</div>
			<BarList
				key={ current.part }
				part={ current.part }
				rows={ rows }
				locale={ locale }
				onFilter={ onFilter }
			/>
			{ onMore && rows.length >= 10 && (
				<button
					type="button"
					className="zz-stats-panel__more"
					onClick={ () =>
						onMore( current.part, `${ title }: ${ current.label }` )
					}
				>
					{ _x( 'Show all', 'panels, everything', 'blubiq' ) }
					<Icon name="arrow-right" size={ 14 } />
				</button>
			) }
		</Card>
	);
}

 
export type Column< T > = DataColumn< T >;















export function DataTable< T >( {
	columns,
	rows,
	rowKey,
	caption,
	onRow,
	sortBy,
	rowLabel: labelOf,
}: {
	columns: Column< T >[];
	rows: T[];
	rowKey: ( row: T ) => string;
	caption: string;
	onRow?: ( row: T ) => void;
	sortBy?: string;
	rowLabel?: ( row: T ) => string;
} ) {
	return (
		<UiDataTable
			id={ `stats:${ caption }` }
			label={ caption }
			columns={ columns.map( ( c, i ) =>
				i ? { numeric: true, ...c } : c
			) }
			rows={ rows }
			rowKey={ rowKey }
			onRow={ onRow }
			rowLabel={ labelOf }
			sortBy={ sortBy ?? columns[ 1 ]?.key }
			sortDesc
			wrapClass="zz-stats-table"
			empty={ <Empty /> }
		/>
	);
}

 
export function ClippedNote( {
	from,
	locale,
}: {
	from: string;
	locale: string;
} ) {
	return (
		<p className="zz-stats-note">
			<Icon name="clock" size={ 15 } />
			{ sprintf(
				/* translators: %s: First date of the detail. */
				__(
					'Here you read visits one by one, which are kept for the days chosen in settings: the numbers start from %s.',
					'blubiq'
				),
				new Intl.DateTimeFormat( locale, {
					day: 'numeric',
					month: 'long',
					timeZone: 'UTC',
				} ).format( new Date( `${ from }T12:00:00Z` ) )
			) }
		</p>
	);
}

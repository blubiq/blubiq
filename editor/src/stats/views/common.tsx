



import { __ } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { LoadingPill, Skeleton } from '../../ui/Loader';
import { CountUp } from '../../ui/motion';
import { statsApi } from '../api';
import { dataKey, statsPro, useLoad, type StatsCtx } from '../context';
import {
	delta,
	formatDuration,
	formatMoney,
	formatNumber,
	formatPercent,
	LOWER_IS_BETTER,
	metricLabel,
	type MetricKey,
} from '../format';
import { DataTable, filterFor, rowLabel, type Column } from '../Panels';
import type { Metrics, Part, Report, Row } from '../types';
import { ValueIcon } from '../ValueIcon';








export function useReport(
	ctx: StatsCtx,
	parts: Part[],
	limit = 10
): {
	report: Report | null;
	loading: boolean;
	error: string;
	retry: () => void;
} {
	let compare: boolean | 'year' = ctx.compare !== 'off';
	if ( ctx.compare === 'year' ) {
		compare = 'year';
	}
	const { data, loading, error, retry } = useLoad(
		() =>
			statsApi.report( {
				from: ctx.from,
				to: ctx.to,
				parts,
				filters: ctx.filters,
				compare,
				limit,
			} ),
		`${ dataKey( ctx ) }|${ parts.join() }|${ limit }|${ ctx.compare }`
	);
	return { report: data, loading, error, retry };
}

 
export const metricValue = ( key: MetricKey, metrics: Metrics ): number =>
	key === 'revenue' ? metrics.revenue : ( metrics[ key ] as number );









export function formatMetricValue(
	key: MetricKey | 'conversionRate',
	value: number,
	locale: string,
	currency: string
): string {
	switch ( key ) {
		case 'bounceRate':
		case 'conversionRate':
			return formatPercent( value, locale );
		case 'avgDuration':
			return formatDuration( value );
		case 'revenue':
			return formatMoney( Math.round( value ), currency, locale );
		default:
			return formatNumber( value, locale, value >= 10000 );
	}
}

 
const deltaClass = ( good: boolean | null ): string => {
	if ( good === null ) {
		return '';
	}
	return good ? ' is-good' : ' is-bad';
};













export function MetricTiles( {
	metrics,
	summary,
	previous,
	active,
	onSelect,
	ctx,
}: {
	metrics: MetricKey[];
	summary: Metrics;
	previous?: Metrics;
	active?: MetricKey;
	onSelect?: ( key: MetricKey ) => void;
	ctx: StatsCtx;
} ) {
	return (
		<div className="zz-stats__tiles">
			{ metrics.map( ( key, index ) => {
				const now = metricValue( key, summary );
				const change = previous
					? delta(
							now,
							metricValue( key, previous ),
							ctx.locale,
							key === 'bounceRate'
						)
					: null;
				const good =
					change && change.direction !== 'flat'
						? ( change.direction === 'up' ) !==
							LOWER_IS_BETTER.includes( key )
						: null;
				const body = (
					<>
						<span className="zz-stats-tile__label">
							{ metricLabel( key ) }
						</span>
						<CountUp
							className="zz-stats-tile__value"
							value={ now }
							format={ ( n ) =>
								formatMetricValue(
									key,
									n,
									ctx.locale,
									ctx.currency
								)
							}
						/>
						{ change && (
							<span
								className={ `zz-stats-tile__delta${ deltaClass(
									good
								) }` }
							>
								{ change.direction !== 'flat' && (
									<Icon
										name={
											change.direction === 'up'
												? 'arrow-up'
												: 'arrow-down'
										}
										size={ 14 }
									/>
								) }
								{ change.text }
								<span className="screen-reader-text">
									{ __(
										'compared with the comparison period',
										'blubiq'
									) }
								</span>
							</span>
						) }
					</>
				);
				const style = { '--zz-i': index } as React.CSSProperties;
				return onSelect ? (
					<button
						key={ key }
						type="button"
						className={ `zz-stats-tile zz-rise${
							active === key ? ' is-active' : ''
						}` }
						style={ style }
						aria-pressed={ active === key }
						onClick={ () => onSelect( key ) }
					>
						{ body }
					</button>
				) : (
					<div
						key={ key }
						className="zz-stats-tile zz-rise"
						style={ style }
					>
						{ body }
					</div>
				);
			} ) }
		</div>
	);
}





export function tileMetrics( ctx: StatsCtx, summary?: Metrics ): MetricKey[] {
	const base: MetricKey[] = [
		'visitors',
		'visits',
		'views',
		'bounceRate',
		'avgDuration',
	];
	if ( ! statsPro( ctx.config ) ) {
		return base;
	}
	return [
		...base,
		'conversions',
		...( ctx.currency || ( summary?.revenue ?? 0 ) > 0
			? ( [ 'revenue' ] as MetricKey[] )
			: [] ),
	];
}













export function BreakdownTable( {
	part,
	rows,
	ctx,
	title,
	extra = [],
	sortBy,
}: {
	part: Part;
	rows: Row[];
	ctx: StatsCtx;
	title: string;
	extra?: Column< Row >[];
	sortBy?: string;
} ) {
	const n = ( value: number ) => formatNumber( value, ctx.locale );
	const columns: Column< Row >[] = [
		{
			key: 'name',
			label: title,
			value: ( row ) => rowLabel( part, row, ctx.locale ),
			icon: ( row ) => <ValueIcon part={ part } value={ row.value } />,
		},
		{
			key: 'visitors',
			label: __( 'Visitors', 'blubiq' ),
			value: ( row ) => row.visitors,
			format: n,
			bar: true,
		},
		{
			key: 'visits',
			label: __( 'Visits', 'blubiq' ),
			value: ( row ) => row.visits,
			format: n,
		},
		{
			key: 'views',
			label: __( 'Views', 'blubiq' ),
			value: ( row ) => row.views,
			format: n,
		},
		{
			key: 'bounceRate',
			label: __( 'Bounce', 'blubiq' ),
			value: ( row ) => row.bounceRate,
			format: ( v ) => formatPercent( v, ctx.locale ),
		},
		{
			key: 'avgDuration',
			label: __( 'Average duration', 'blubiq' ),
			value: ( row ) => row.avgDuration,
			format: ( v ) => formatDuration( v ),
		},
		
		...( statsPro( ctx.config )
			? [
					{
						key: 'conversions',
						label: __( 'Conversions', 'blubiq' ),
						value: ( row: Row ) => row.conversions,
						format: n,
					},
				]
			: [] ),
		...extra,
	];
	const filterable = rows.length ? filterFor( part, rows[ 0 ] ) : null;
	return (
		<DataTable
			columns={ columns }
			rows={ rows }
			rowKey={ ( row ) => row.value }
			caption={ title }
			sortBy={ sortBy }
			onRow={
				filterable
					? ( row ) => {
							const filter = filterFor( part, row );
							if ( filter ) {
								ctx.addFilter(
									filter[ 0 ],
									filter[ 1 ],
									rowLabel( part, row, ctx.locale ),
									row.postId
								);
							}
						}
					: undefined
			}
			rowLabel={ ( row ) =>
				`${ rowLabel( part, row, ctx.locale ) }: ${ __( 'filter', 'blubiq' ) }`
			}
		/>
	);
}


export { LoadingPill, Skeleton } from '../../ui/Loader';









export function LoadError( {
	error,
	onRetry,
}: {
	error: string;
	onRetry?: () => void;
} ) {
	if ( ! error ) {
		return null;
	}
	return (
		<div className="zz-stats-error zz-stats-error--retry" role="alert">
			<Icon name="triangle-alert" size={ 16 } />
			<span className="zz-stats-error__text">
				{ error || __( 'The statistics could not be read.', 'blubiq' ) }
			</span>
			{ onRetry && (
				<button
					type="button"
					className="zz-stats__tool"
					onClick={ onRetry }
				>
					<Icon name="refresh" size={ 15 } />
					{ __( 'Try again', 'blubiq' ) }
				</button>
			) }
		</div>
	);
}













export function ViewFrame( {
	loading,
	error,
	onRetry,
	ready = true,
	children,
}: {
	loading: boolean;
	error: string;
	onRetry?: () => void;
	ready?: boolean;
	children: React.ReactNode;
} ) {
	if ( ! ready ) {
		return (
			<div className="zz-stats-view">
				<LoadError error={ error } onRetry={ onRetry } />
				{ ! error && <Skeleton /> }
			</div>
		);
	}
	return (
		<div
			className={ `zz-stats-view${ loading ? ' is-loading' : '' }` }
			aria-busy={ loading }
		>
			{ loading && <LoadingPill /> }
			<LoadError error={ error } onRetry={ onRetry } />
			{ children }
		</div>
	);
}







import { useMemo, useState } from 'react';
import { __, _x } from '../../i18n';
import { ProSlot } from '../../proSlots';
import { ModuleProLock } from '../../ui/ProLock';
import { compareName, statsPro, type StatsCtx } from '../context';
import {
	formatDuration,
	formatNumber,
	formatPercent,
	metricLabel,
	pointLabel,
	type MetricKey,
} from '../format';
import { Card, Panel } from '../Panels';
import { TrendChart } from '../TrendChart';
import type { Part, Realtime } from '../types';
import {
	formatMetricValue,
	MetricTiles,
	tileMetrics,
	useReport,
	ViewFrame,
} from './common';
import { PageFocus } from './PageFocus';

 
const FREE_PARTS: Part[] = [ 'pages', 'entry', 'exit' ];

 
const PARTS: Part[] = [
	...FREE_PARTS,
	'channel',
	'referrer',
	'source',
	'device',
	'browser',
	'os',
	'country',
	'language',
	'event',
	'target',
];

 
function formatTick(
	metric: MetricKey,
	value: number,
	locale: string
): string {
	if ( metric === 'bounceRate' ) {
		return formatPercent( value, locale );
	}
	if ( metric === 'avgDuration' ) {
		return formatDuration( value );
	}
	return formatNumber( value, locale, true );
}

export function Overview( {
	ctx,
	realtime,
}: {
	ctx: StatsCtx;
	realtime: Realtime | null;
} ) {
	const pro = statsPro( ctx.config );
	const parts = pro ? PARTS : FREE_PARTS;
	const { report, loading, error, retry } = useReport(
		ctx,
		ctx.filters.page && pro ? [ ...parts, 'depth' ] : parts
	);
	const [ metric, setMetric ] = useState< MetricKey >( 'visitors' );

	const points = useMemo( () => {
		const previous = report?.previousSeries ?? [];
		return ( report?.series ?? [] ).map( ( point, i ) => ( {
			key: point.key,
			value: point[ metric ] as number,
			previous: previous[ i ]
				? ( previous[ i ][ metric ] as number )
				: undefined,
			previousKey: previous[ i ]?.key,
		} ) );
	}, [ report, metric ] );

	if ( ! report ) {
		return (
			<ViewFrame
				loading={ loading }
				error={ error }
				onRetry={ retry }
				ready={ false }
			>
				{ null }
			</ViewFrame>
		);
	}

	const hasData = report.summary.views > 0;

	return (
		<ViewFrame loading={ loading } error={ error } onRetry={ retry }>
			<MetricTiles
				metrics={ tileMetrics( ctx, report.summary ) }
				summary={ report.summary }
				previous={ report.previous }
				active={ metric }
				onSelect={ setMetric }
				ctx={ ctx }
			/>
			<Card index={ 2 }>
				<TrendChart
					points={ points }
					title={ metricLabel( metric ) }
					compareLabel={ compareName( ctx.compare ) }
					pointLabel={ ( key, long ) =>
						pointLabel(
							key,
							report.range.interval,
							ctx.locale,
							long
						)
					}
					format={ ( value ) =>
						formatMetricValue(
							metric,
							value,
							ctx.locale,
							ctx.currency
						)
					}
					formatTick={ ( value ) =>
						metric === 'revenue'
							? formatMetricValue(
									metric,
									value,
									ctx.locale,
									ctx.currency
								)
							: formatTick( metric, value, ctx.locale )
					}
				/>
			</Card>
			{ ! hasData && (
				<p className="zz-stats__empty">
					{ __(
						'No visits in the period. Visits show up here within a minute; yours are not counted if your role is excluded in the settings.',
						'blubiq'
					) }
				</p>
			) }
			{ ctx.filters.page && (
				<PageFocus
					ctx={ ctx }
					depth={ report.breakdowns.depth ?? [] }
				/>
			) }
			<div className="zz-stats__grid">
				<Panel
					title={ __( 'Pages', 'blubiq' ) }
					tabs={ [
						{ part: 'pages', label: __( 'Most viewed', 'blubiq' ) },
						{ part: 'entry', label: __( 'Entry', 'blubiq' ) },
						{
							part: 'exit',
							label: _x( 'Exit', 'noun, exit step', 'blubiq' ),
						},
					] }
					report={ report }
					locale={ ctx.locale }
					onFilter={ ctx.addFilter }
					index={ 3 }
				/>
				<ProSlot
					name="stats.overview"
					ctx={ ctx }
					report={ report }
					realtime={ realtime }
					locks={ ctx.config.locks }
					fallback={
						<div className="zz-stats-panel zz-stats-panel--span2">
							<ModuleProLock
								locks={ ctx.config.locks }
								feature="stats_pro"
								title={ __(
									'Source, devices, actions and places',
									'blubiq'
								) }
								text={ __(
									'Where visitors come from, with which devices, what they do on the site, who is here now and the country map.',
									'blubiq'
								) }
							/>
						</div>
					}
				/>
			</div>
		</ViewFrame>
	);
}

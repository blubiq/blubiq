







import { useState } from 'react';
import { __ } from '../../i18n';
import { Tabs } from '../../ui/controls';
import { statsPro, type StatsCtx } from '../context';
import { formatMoney } from '../format';
import { Card, type Column } from '../Panels';
import type { Part, Row } from '../types';
import {
	BreakdownTable,
	LoadError,
	LoadingPill,
	Skeleton,
	useReport,
} from './common';
import { PageFocus } from './PageFocus';











export function Lists( {
	ctx,
	title,
	tabs,
	before,
	index = 0,
}: {
	ctx: StatsCtx;
	title: string;
	tabs: Array< [ Part, string ] >;
	before?: ( rows: Row[], part: Part ) => React.ReactNode;
	index?: number;
} ) {
	const [ part, setPart ] = useState< Part >( tabs[ 0 ][ 0 ] );
	const { report, loading, error, retry } = useReport(
		ctx,
		tabs.map( ( [ p ] ) => p ),
		100
	);
	const rows = report?.breakdowns[ part ] ?? [];
	const name = tabs.find( ( [ p ] ) => p === part )?.[ 1 ] ?? title;
	
	const revenue: Column< Row >[] =
		ctx.currency && statsPro( ctx.config )
			? [
					{
						key: 'revenue',
						label: __( 'Revenue', 'blubiq' ),
						value: ( row ) => row.revenue,
						format: ( v ) =>
							formatMoney( v, ctx.currency, ctx.locale ),
					},
				]
			: [];
	return (
		<Card
			title={ title }
			index={ index }
			className={ loading && report ? 'is-loading' : '' }
			actions={
				tabs.length > 1 && (
					<Tabs
						tabs={ tabs }
						value={ part }
						onChange={ setPart }
						label={ title }
					/>
				)
			}
		>
			<LoadError error={ error } onRetry={ retry } />
			{ loading && report && <LoadingPill /> }
			{ report && before?.( rows, part ) }
			{ report ? (
				<BreakdownTable
					key={ part }
					part={ part }
					rows={ rows }
					ctx={ ctx }
					title={ name }
					extra={ revenue }
					sortBy={
						[ 'pages', 'event' ].includes( part )
							? 'views'
							: 'visitors'
					}
				/>
			) : (
				! error && <Skeleton />
			) }
		</Card>
	);
}

export function Pages( { ctx }: { ctx: StatsCtx } ) {
	const { report } = useReport( ctx, ctx.filters.page ? [ 'depth' ] : [] );
	return (
		<div className="zz-stats-view">
			{ ctx.filters.page && (
				<PageFocus
					ctx={ ctx }
					depth={ report?.breakdowns.depth ?? [] }
				/>
			) }
			<Lists
				ctx={ ctx }
				title={ __( 'Pages', 'blubiq' ) }
				tabs={ [
					[ 'pages', __( 'Most viewed', 'blubiq' ) ],
					[ 'entry', __( 'Entry pages', 'blubiq' ) ],
					[ 'exit', __( 'Exit pages', 'blubiq' ) ],
				] }
			/>
		</div>
	);
}

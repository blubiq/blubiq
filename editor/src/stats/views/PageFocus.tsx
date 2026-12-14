






import { __, sprintf } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { CountUp } from '../../ui/motion';
import { ModuleProLock } from '../../ui/ProLock';
import { biggestDrop } from '../sectionMath';
import { statsApi } from '../api';
import { dataKey, statsPro, useLoad, type StatsCtx } from '../context';
import { formatNumber, formatPercent, valueLabel } from '../format';
import { Card, Empty } from '../Panels';
import type { Row, SectionStats } from '../types';

 
export const editorUrl = ( postId: number ): string =>
	`admin.php?page=blubiq-editor&post=${ postId }`;









export function SectionsChart( {
	data,
	locale,
}: {
	data: SectionStats;
	locale: string;
} ) {
	const byNode = new Map( data.sections.map( ( s ) => [ s.node, s ] ) );
	const outline = data.outline?.length
		? data.outline
		: data.sections.map( ( s, i ) => ( {
				node: s.node,
				label: sprintf(
					/* translators: %d: Section position. */
					__( 'Section %d', 'blubiq' ),
					i + 1
				),
				type: 'section',
			} ) );
	const rates = outline.map( ( s ) => byNode.get( s.node )?.rate ?? 0 );
	const drop = biggestDrop( rates );
	if ( ! data.views || ! outline.length ) {
		return (
			<Empty
				text={ __(
					'No sections viewed yet in this period.',
					'blubiq'
				) }
			/>
		);
	}
	return (
		<ol className="zz-stats-sections">
			{ outline.map( ( section, i ) => {
				const stats = byNode.get( section.node );
				const rate = stats?.rate ?? 0;
				return (
					<li
						key={ section.node }
						className={ i === drop ? 'is-drop' : undefined }
					>
						<span
							className="zz-stats-sections__index"
							aria-hidden="true"
						>
							{ i + 1 }
						</span>
						<span className="zz-stats-sections__body">
							<span className="zz-stats-sections__name">
								{ section.label }
							</span>
							<span
								className="zz-stats-sections__track"
								aria-hidden="true"
							>
								<span
									className="zz-stats-sections__bar zz-grow-x"
									style={
										{
											width: `${ rate * 100 }%`,
											'--zz-i': i,
										} as React.CSSProperties
									}
								/>
							</span>
							{ i === drop && (
								<span className="zz-stats-sections__drop">
									{ sprintf(
										/* translators: %s: Percentage points lost. */
										__(
											'This is where most visitors are lost: −%s compared to above',
											'blubiq'
										),
										formatPercent(
											rates[ i - 1 ] - rates[ i ],
											locale
										)
									) }
								</span>
							) }
						</span>
						<span className="zz-stats-sections__numbers">
							<CountUp
								className="zz-stats-sections__rate"
								value={ rate }
								format={ ( v ) =>
									sprintf(
										/* translators: %s: Percentage of views. */
										__( 'viewed since %s', 'blubiq' ),
										formatPercent( v, locale )
									)
								}
							/>
							<span className="zz-stats-sections__clicks">
								{ sprintf(
									/* translators: %s: Number of clicks. */
									__( '%s clicks', 'blubiq' ),
									formatNumber( stats?.clicks ?? 0, locale )
								) }
							</span>
						</span>
					</li>
				);
			} ) }
		</ol>
	);
}









export function Depth( { rows, locale }: { rows: Row[]; locale: string } ) {
	const total = rows.reduce( ( sum, row ) => sum + row.views, 0 );
	const reach = [ '25', '50', '75', '100' ].map( ( step ) => {
		const views = rows
			.filter( ( row ) => Number( row.value ) >= Number( step ) )
			.reduce( ( sum, row ) => sum + row.views, 0 );
		return { step, views, rate: total ? views / total : 0 };
	} );
	if ( ! total ) {
		return <Empty />;
	}
	return (
		<ul className="zz-stats-depth">
			{ reach.map( ( item, i ) => (
				<li key={ item.step }>
					<span className="zz-stats-depth__label">
						{ valueLabel( 'depth', item.step, locale ) }
					</span>
					<span className="zz-stats-depth__track" aria-hidden="true">
						<span
							className="zz-stats-depth__bar zz-grow-x"
							style={
								{
									width: `${ item.rate * 100 }%`,
									'--zz-i': i,
								} as React.CSSProperties
							}
						/>
					</span>
					<CountUp
						className="zz-stats-depth__value"
						value={ item.rate }
						format={ ( v ) => formatPercent( v, locale ) }
					/>
				</li>
			) ) }
		</ul>
	);
}

 
export const depthRows = ( data: SectionStats ): Row[] =>
	( Object.keys( data.depth ) as Array< keyof SectionStats[ 'depth' ] > ).map(
		( value ) => ( {
			value,
			views: data.depth[ value ],
			visitors: 0,
			visits: 0,
			bounces: 0,
			engaged: 0,
			conversions: 0,
			revenue: 0,
			bounceRate: 0,
			avgDuration: 0,
			conversionRate: 0,
		} )
	);

export function PageFocus( { ctx, depth }: { ctx: StatsCtx; depth: Row[] } ) {
	const { data } = useLoad< SectionStats | null >(
		() =>
			ctx.pagePost
				? statsApi.sections( ctx.pagePost, ctx.from, ctx.to )
				: Promise.resolve( null ),
		`${ dataKey( ctx ) }|${ ctx.pagePost }`
	);
	const title = data?.title || ctx.labels.page || '';
	const showDepth = statsPro( ctx.config );
	let sectionsBody: React.ReactNode = (
		<Empty
			text={ __(
				'Sections are tracked for pages made with the builder.',
				'blubiq'
			) }
		/>
	);
	if ( data?.locked ) {
		sectionsBody = (
			<ModuleProLock
				locks={ ctx.config.locks }
				feature="stats_heatmap"
				title={ __( 'Sections viewed and clicks', 'blubiq' ) }
				text={ __(
					'How far visitors get in each section of the page, where they drop off and how much they click.',
					'blubiq'
				) }
			/>
		);
	} else if ( data ) {
		sectionsBody = <SectionsChart data={ data } locale={ ctx.locale } />;
	}
	return (
		<div
			className={ `zz-stats__grid${
				showDepth ? ' zz-stats__grid--focus' : ''
			}` }
		>
			<Card
				title={ title || __( 'This page', 'blubiq' ) }
				subtitle={ data?.paths?.[ 0 ]?.path }
				className={ `zz-stats-panel zz-stats-focus${
					showDepth ? '' : ' zz-stats-panel--wide'
				}` }
				index={ 3 }
				actions={
					ctx.pagePost ? (
						<span className="zz-stats-focus__links">
							<a
								className="zz-stats__tool"
								href={ editorUrl( ctx.pagePost ) }
								target="_blank"
								rel="noreferrer"
							>
								<Icon name="pencil" size={ 15 } />
								{ __( 'Edit with blubiq', 'blubiq' ) }
							</a>
							{ data?.url && (
								<a
									className="zz-stats__tool"
									href={ data.url }
									target="_blank"
									rel="noreferrer"
								>
									<Icon name="external" size={ 15 } />
									{ __( 'Open the page', 'blubiq' ) }
									<span className="screen-reader-text">
										{ __(
											'(opens in a new tab)',
											'blubiq'
										) }
									</span>
								</a>
							) }
						</span>
					) : undefined
				}
			>
				<h3 className="zz-stats-focus__heading">
					{ __( 'Sections viewed', 'blubiq' ) }
				</h3>
				{ sectionsBody }
			</Card>
			{ showDepth && (
				<Card
					title={ __( 'How far people scroll', 'blubiq' ) }
					subtitle={ __(
						'Share of views that reach at least that point of the page',
						'blubiq'
					) }
					className="zz-stats-panel"
					index={ 4 }
				>
					<Depth rows={ depth } locale={ ctx.locale } />
				</Card>
			) }
		</div>
	);
}

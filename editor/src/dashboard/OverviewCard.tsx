






import { __, _n, sprintf } from '../i18n';
import type { ReactNode } from 'react';
import { BqTitle } from '../ui/BqMark';
import { Icon } from '../ui/Icon';
import { CountUp } from '../ui/motion';
import { formatNumber } from '../stats/format';
import { dashboardApi, useRemote } from './api';
import { Skeleton } from '../ui/Loader';
import { Badge, ButtonLink, ErrorState } from './parts';
import type { DashboardConfig, OverviewContent, OverviewRow } from './types';

 
const TYPE_ICONS: Record< string, string > = {
	page: 'file-text',
	post: 'pilcrow',
	product: 'shopping-bag',
};







function contentNote( content: OverviewContent, locale: string ): string {
	const parts: string[] = [];
	if ( content.builder !== null ) {
		parts.push(
			sprintf(
				/* translators: %s: Published content made with blubiq. */
				__( '%s with blubiq', 'blubiq' ),
				formatNumber( content.builder, locale )
			)
		);
	}
	parts.push(
		sprintf(
			/* translators: %s: Draft content. */
			_n( '%s draft', '%s drafts', content.drafts, 'blubiq' ),
			formatNumber( content.drafts, locale )
		)
	);
	return parts.join( ' · ' );
}

 
export function StatusRow( {
	icon,
	label,
	row,
	value,
	index,
}: {
	icon: string;
	 
	label: ReactNode;
	row: OverviewRow;
	value?: string;
	index: number;
} ) {
	return (
		<li
			className="zz-rise"
			style={ { '--zz-i': index } as React.CSSProperties }
		>
			<a className="zz-dash-row" href={ row.url }>
				<span
					className={ `zz-dash-row__icon is-${ row.tone }` }
					aria-hidden="true"
				>
					<Icon name={ icon } size={ 16 } />
				</span>
				<span className="zz-dash-row__body">
					<span className="zz-dash-row__label">
						{ label }
						{ value && (
							<span className="zz-dash-row__value">
								{ value }
							</span>
						) }
					</span>
					<span className="zz-dash-row__text">{ row.text }</span>
				</span>
				<Badge tone={ row.tone }>{ row.badge }</Badge>
			</a>
		</li>
	);
}

export function OverviewCard( { config }: { config: DashboardConfig } ) {
	const { locale } = config;
	const { data, error, retry } = useRemote(
		dashboardApi.overview,
		'overview'
	);

	if ( ! data ) {
		return error ? (
			<ErrorState message={ error } onRetry={ retry } />
		) : (
			<Skeleton
				shape="panel"
				count={ 3 }
				label={ __( 'Loading the site overview…', 'blubiq' ) }
			/>
		);
	}

	return (
		<div className="zz-dash-overview zz-view-in">
			<div className="zz-dash-brand">
				{   }
				<span className="zz-dash-brand__mark" aria-hidden="true" />
				<span className="zz-dash-brand__text">
					<strong>blubiq</strong>
					<span>
						{ sprintf(
							/* translators: 1: Plugin version, 2: Site name. */
							__( 'Version %1$s on “%2$s”', 'blubiq' ),
							data.version,
							data.site
						) }
					</span>
				</span>
				<a
					className="zz-dash-iconlink"
					href={ data.homeUrl }
					target="_blank"
					rel="noopener noreferrer"
					aria-label={ __( 'Open the site (new tab)', 'blubiq' ) }
				>
					<Icon name="external" size={ 16 } />
				</a>
			</div>

			<ul
				className="zz-dash-counts"
				aria-label={ __( 'Site content', 'blubiq' ) }
			>
				{ data.contents.map( ( content, i ) => (
					<li
						key={ content.type }
						className="zz-rise"
						style={ { '--zz-i': i } as React.CSSProperties }
					>
						<a className="zz-dash-count" href={ content.url }>
							<span className="zz-dash-count__head">
								<span
									className="zz-dash-count__icon"
									aria-hidden="true"
								>
									<Icon
										name={
											TYPE_ICONS[ content.type ] ??
											'file-text'
										}
										size={ 14 }
									/>
								</span>
								{ content.label }
							</span>
							<CountUp
								className="zz-dash-count__value"
								value={ content.published }
								format={ ( n ) => formatNumber( n, locale ) }
							/>
							<span className="zz-dash-count__note">
								<span className="screen-reader-text">
									{ __( 'published;', 'blubiq' ) }{ ' ' }
								</span>
								{ contentNote( content, locale ) }
							</span>
						</a>
					</li>
				) ) }
			</ul>

			<ul
				className="zz-dash-rows"
				aria-label={ __( 'Site status', 'blubiq' ) }
			>
				<StatusRow
					index={ 0 }
					icon="search"
					label={ <BqTitle name="SEO" /> }
					row={ data.seo }
					value={
						data.seo.average !== null
							? sprintf(
									/* translators: %s: Average score from 0 to 100. */
									__( '%s/100', 'blubiq' ),
									formatNumber( data.seo.average, locale )
								)
							: undefined
					}
				/>
				<StatusRow
					index={ 1 }
					icon="activity"
					label={ __( 'System status', 'blubiq' ) }
					row={ data.status }
					value={
						data.status.log > 0
							? sprintf(
									/* translators: %s: Errors in the log in the last 24 hours. */
									_n(
										'%s error in 24 hours',
										'%s errors in 24 hours',
										data.status.log,
										'blubiq'
									),
									formatNumber( data.status.log, locale )
								)
							: undefined
					}
				/>
				<StatusRow
					index={ 2 }
					icon="timer"
					label={ <BqTitle name="Cache" /> }
					row={ data.cache }
					value={
						data.cache.ready
							? sprintf(
									/* translators: %s: Pages in the cache. */
									_n(
										'%s page',
										'%s pages',
										data.cache.pages,
										'blubiq'
									),
									formatNumber( data.cache.pages, locale )
								)
							: undefined
					}
				/>
			</ul>

			<div className="zz-dash__actions">
				<ButtonLink primary icon="dashboard" href={ data.url }>
					{ __( 'Open the blubiq overview', 'blubiq' ) }
				</ButtonLink>
				{ data.newPage && (
					<ButtonLink icon="plus" href={ data.newPage }>
						{ __( 'New page', 'blubiq' ) }
					</ButtonLink>
				) }
			</div>
		</div>
	);
}

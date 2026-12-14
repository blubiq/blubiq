

















import { useEffect, useId, useMemo, useState } from 'react';
import { __, sprintf } from '../i18n';
import type { ProLocks } from '../config';
import { applyProFilter, ProSlot, useProSlots } from '../proSlots';
import { Tabs } from '../ui/controls';
import { Icon } from '../ui/Icon';
import { statsApi } from '../stats/api';
import { delta, formatNumber, pointLabel, shiftDay } from '../stats/format';
import { TrendChart } from '../stats/TrendChart';
import type { Row } from '../stats/types';
import { useRemote } from './api';
import { Skeleton } from '../ui/Loader';
import {
	ActionButton,
	ButtonLink,
	DeltaText,
	EmptyState,
	ErrorState,
	errorMessage,
	Tile,
} from './parts';
import type { DashboardConfig } from './types';





export const STATS_ENABLED_EVENT = 'blubiq:stats-enabled';

type Period = '7' | '30';







export function statsLink(
	base: string,
	params: Record< string, string | number | undefined >
): string {
	const url = new URL( base, window.location.href );
	for ( const [ key, value ] of Object.entries( params ) ) {
		if ( value !== undefined && value !== '' && value !== 0 ) {
			url.searchParams.set( key, String( value ) );
		}
	}
	return url.toString();
}







function StatsLockNote( { locks }: { locks?: ProLocks } ) {
	return (
		<p className="zz-dash__note zz-dash-stats__lock">
			<Icon name="lock" size={ 14 } />
			<span>
				{ __(
					'Who is on the site right now and the country map: with bqPro.',
					'blubiq'
				) }{ ' ' }
				{ locks?.upgradeUrl && (
					<a
						href={ locks.upgradeUrl }
						target="_blank"
						rel="noopener noreferrer"
					>
						{ __( 'Discover bqPro', 'blubiq' ) }
					</a>
				) }
			</span>
		</p>
	);
}







function useEnabled( initial: boolean ) {
	const [ enabled, setEnabled ] = useState( initial );
	const [ enabling, setEnabling ] = useState( false );
	const [ failed, setFailed ] = useState( '' );
	
	const [ justEnabled, setJustEnabled ] = useState( false );
	useEffect( () => {
		const on = () => {
			setEnabled( true );
			setJustEnabled( true );
		};
		window.addEventListener( STATS_ENABLED_EVENT, on );
		return () => window.removeEventListener( STATS_ENABLED_EVENT, on );
	}, [] );
	const enable = () => {
		setEnabling( true );
		setFailed( '' );
		return statsApi
			.saveSettings( { enabled: true } )
			.then( ( state ) => {
				if ( ! state.settings.enabled ) {
					setFailed(
						__( 'Statistics didn’t turn on: try again.', 'blubiq' )
					);
					return;
				}
				
				window.dispatchEvent( new CustomEvent( STATS_ENABLED_EVENT ) );
			} )
			.catch( ( reason: unknown ) => setFailed( errorMessage( reason ) ) )
			.finally( () => setEnabling( false ) );
	};
	return { enabled, enabling, failed, justEnabled, enable };
}

export function StatsCard( { config }: { config: DashboardConfig } ) {
	const stats = config.stats!;
	const { locale, today } = config;
	const [ period, setPeriod ] = useState< Period >( '7' );
	const days = Number( period );
	const from = shiftDay( today, 1 - days );
	const pagesId = useId();
	
	
	useProSlots();
	const live =
		applyProFilter< boolean >( 'stats.full', false, stats.locks ) === true;
	const { enabled, enabling, failed, justEnabled, enable } = useEnabled(
		stats.enabled
	);
	
	const { data, loading, error, retry } = useRemote(
		() =>
			enabled
				? statsApi.report( {
						from,
						to: today,
						parts: [ 'pages' ],
						filters: {},
						compare: true,
						limit: 25,
					} )
				: Promise.resolve( null ),
		`${ from }|${ today }|${ enabled }`
	);

	const points = useMemo(
		() =>
			( data?.series ?? [] ).map( ( point ) => ( {
				key: point.key,
				value: point.visitors,
			} ) ),
		[ data ]
	);

	if ( ! enabled ) {
		return (
			<EmptyState
				icon="chart"
				title={ __( 'Statistics are off', 'blubiq' ) }
				text={
					stats.canManage
						? __(
								'Turn them on to see visits and the most viewed pages here: no cookies, in the site database.',
								'blubiq'
							)
						: __(
								'An administrator turns them on in Statistics › Settings.',
								'blubiq'
							)
				}
				note={
					failed ? (
						<p className="zz-dash__note is-error" role="alert">
							{ failed }
						</p>
					) : undefined
				}
			>
				{ stats.canManage && (
					<ActionButton primary busy={ enabling } onClick={ enable }>
						{ enabling
							? __( 'Turning on statistics…', 'blubiq' )
							: __( 'Turn on statistics', 'blubiq' ) }
					</ActionButton>
				) }
				<ButtonLink href={ stats.url }>
					{ __( 'Advanced statistics', 'blubiq' ) }
				</ButtonLink>
			</EmptyState>
		);
	}

	const enabledNote = justEnabled && (
		<p className="zz-dash__note is-ok zz-view-in" role="status">
			{ __(
				'Statistics on: from now on the site counts visits, with no cookies. Numbers appear within a minute of the first visit.',
				'blubiq'
			) }
		</p>
	);

	if ( ! data ) {
		return error ? (
			<ErrorState message={ error } onRetry={ retry } />
		) : (
			<>
				{ enabledNote }
				<Skeleton
					shape="report"
					count={ 3 }
					label={ __( 'Loading statistics…', 'blubiq' ) }
				/>
			</>
		);
	}

	const summary = data.summary;
	const previous = data.previous;
	const compareText = sprintf(
		/* translators: %d: Number of days. */
		__( 'compared with the previous %d days', 'blubiq' ),
		days
	);
	const deltaOf = ( now: number, before?: number ) => {
		const change =
			before === undefined ? null : delta( now, before, locale );
		return change ? (
			<DeltaText
				text={ change.text }
				direction={ change.direction }
				label={ compareText }
			/>
		) : null;
	};
	const pages = ( data.breakdowns.pages ?? [] ).slice( 0, 4 );
	const topViews = Math.max( 1, ...pages.map( ( row ) => row.views ) );
	const number = ( value: number ) => formatNumber( value, locale );
	const pageName = ( row: Row ) =>
		row.title || row.path || __( 'Page', 'blubiq' );

	return (
		<div className={ `zz-dash-stats${ loading ? ' is-loading' : '' }` }>
			<div className="zz-dash__bar">
				<Tabs
					tabs={ [
						[ '7', __( 'Last 7 days', 'blubiq' ) ],
						[ '30', __( 'Last 30 days', 'blubiq' ) ],
					] }
					value={ period }
					onChange={ setPeriod }
					label={ __( 'Statistics period', 'blubiq' ) }
				/>
			</div>
			{ enabledNote }
			{ error && (
				<p className="zz-dash__note is-error" role="alert">
					{ error }
				</p>
			) }
			<div className={ `zz-dash-tiles zz-dash-tiles--${ live ? 3 : 2 }` }>
				<Tile
					index={ 0 }
					label={ __( 'Visitors', 'blubiq' ) }
					value={ summary.visitors }
					format={ number }
					note={ deltaOf( summary.visitors, previous?.visitors ) }
				/>
				<Tile
					index={ 1 }
					label={ __( 'Views', 'blubiq' ) }
					value={ summary.views }
					format={ number }
					note={ deltaOf( summary.views, previous?.views ) }
				/>
				<ProSlot
					name="stats.dashboard"
					part="now"
					fallback={ null }
					enabled={ enabled }
					from={ from }
					today={ today }
					locale={ locale }
					url={ stats.url }
					locks={ stats.locks }
				/>
			</div>
			<div className="zz-dash-chart">
				<TrendChart
					points={ points }
					title={ __( 'Visitors per day', 'blubiq' ) }
					height={ 180 }
					pointLabel={ ( key, long ) =>
						pointLabel( key, data.range.interval, locale, long )
					}
					format={ number }
					formatTick={ ( value ) =>
						formatNumber( value, locale, true )
					}
				/>
			</div>
			{ summary.views === 0 && (
				<p className="zz-dash__note">
					{ __(
						'No visits in the period. Visits appear within a minute; yours aren’t counted if your role is excluded in the settings.',
						'blubiq'
					) }
				</p>
			) }
			<ProSlot
				name="stats.dashboard"
				part="map"
				fallback={ <StatsLockNote locks={ stats.locks } /> }
				enabled={ enabled }
				from={ from }
				today={ today }
				locale={ locale }
				url={ stats.url }
				locks={ stats.locks }
			/>
			<section className="zz-dash-section" aria-labelledby={ pagesId }>
				<h3 id={ pagesId } className="zz-dash-section__title">
					{ __( 'Most visited pages', 'blubiq' ) }
				</h3>
				{ pages.length ? (
					<ol className="zz-dash-pages">
						{ pages.map( ( row, i ) => (
							<li
								key={ row.value }
								className="zz-rise"
								style={ { '--zz-i': i } as React.CSSProperties }
							>
								<a
									className="zz-dash-pages__link"
									href={ statsLink( stats.url, {
										view: 'pages',
										filter_page: row.value,
										label_page: pageName( row ),
										post: row.postId,
									} ) }
									aria-label={ sprintf(
										/* translators: 1: Page title, 2: Views. */
										__(
											'%1$s, %2$s views: open the page statistics',
											'blubiq'
										),
										pageName( row ),
										number( row.views )
									) }
								>
									<span
										className="zz-dash-pages__bar zz-grow-x"
										style={
											{
												'--zz-share': `${ Math.round(
													( row.views / topViews ) *
														100
												) }%`,
												'--zz-i': i,
											} as React.CSSProperties
										}
										aria-hidden="true"
									/>
									<span className="zz-dash-pages__name">
										<strong>{ pageName( row ) }</strong>
										{ row.title && row.path && (
											<span>{ row.path }</span>
										) }
									</span>
									<span className="zz-dash-pages__value">
										{ number( row.views ) }
									</span>
								</a>
							</li>
						) ) }
					</ol>
				) : (
					<p className="zz-dash__note">
						{ __( 'No pages viewed in the period.', 'blubiq' ) }
					</p>
				) }
			</section>
			<div className="zz-dash__actions">
				<ButtonLink primary icon="chart" href={ stats.url }>
					{ __( 'Advanced statistics', 'blubiq' ) }
				</ButtonLink>
			</div>
		</div>
	);
}

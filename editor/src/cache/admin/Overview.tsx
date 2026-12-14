







import { useEffect, useState } from 'react';
import { Button, Modal, Notice } from '@wordpress/components';
import { __, sprintf, _x } from '../../i18n';
import { Tooltip } from '../../ui/Tooltip';
import { Card, Pill, errorText } from '../../pixels/admin/ui';
import type { ProLocks } from '../../config';
import { ProSlot, proSlot, useProSlots } from '../../proSlots';
import { cacheApi } from './api';
import { CdnCard } from './CdnCard';
import {
	ago,
	bytes,
	change,
	duration,
	hitRate,
	number,
	useSave,
} from './common';
import { OPTIMIZATIONS } from './explain';
import {
	InfoButton,
	MenuButton,
	PagePicker,
	useNotify,
	PurgeButton,
	useNotifyAction,
} from './ui';
import type { CacheState, DayReport, SitePage, View } from './types';
import { Skeleton } from '../../ui/Loader';
import { uiLocale } from '../../ui/locale';

 
interface Optimization {
	key: string;
	on: boolean;
	 
	section: string;
	field: string;
	view: View;
	 
	blocked?: string;
	 
	paid?: boolean;
}






function serverBlocked( state: CacheState ): string | undefined {
	if ( ! state.page.ready ) {
		return __( 'First turn on page cache.', 'blubiq' );
	}
	if ( ! state.page.server.eligible ) {
		return __(
			'The server doesn’t read the .htaccess rules: see the Page cache tab.',
			'blubiq'
		);
	}
	return undefined;
}

export function Overview( {
	state,
	onState,
	go,
	locks,
}: {
	state: CacheState;
	onState: ( state: CacheState ) => void;
	go: ( view: View ) => void;
	locks?: ProLocks;
} ) {
	const notify = useNotify();
	const { busy, run, done: purged } = useNotifyAction();
	
	const minEmpty =
		! state.minified.html.count &&
		! state.minified.css.count &&
		! state.minified.js.count &&
		! state.minified.stale;
	const cacheEmpty = ! state.stats.size.pages && minEmpty;
	const enable = useSave(
		onState,
		__(
			'Page cache on: pages enter the cache on the first visit.',
			'blubiq'
		)
	);
	const [ pages, setPages ] = useState< SitePage[] >( [] );
	const [ saving, setSaving ] = useState( '' );
	const [ day, setDay ] = useState< {
		day: string;
		kind: 'hits' | 'stored';
	} | null >( null );
	const { stats, page, settings } = state;
	const week = stats.days.slice( -7 );
	const hits = week.reduce( ( sum, d ) => sum + d.hits, 0 );
	const stored = week.reduce( ( sum, d ) => sum + d.stored, 0 );
	const max = Math.max( 1, ...stats.days.map( ( d ) => d.hits + d.stored ) );
	const preparing = stats.queue > 0;
	const explain = OPTIMIZATIONS();
	
	useProSlots();
	const extension = !! proSlot( 'cache.minify' );

	const optimizations: Optimization[] = [
		{
			key: 'server',
			on: page.server.active,
			section: 'page',
			field: 'server',
			view: 'page',
			blocked: serverBlocked( state ),
		},
		{
			key: 'images',
			on: settings.images.enabled,
			section: 'images',
			field: 'enabled',
			view: 'images',
		},
		{
			key: 'html',
			paid: true,
			on: settings.files.html,
			section: 'files',
			field: 'html',
			view: 'files',
		},
		{
			key: 'css',
			paid: true,
			on: settings.files.css,
			section: 'files',
			field: 'css',
			view: 'files',
		},
		{
			key: 'js',
			paid: true,
			on: settings.files.js,
			section: 'files',
			field: 'js',
			view: 'files',
		},
		{
			key: 'defer',
			on: settings.files.defer,
			section: 'files',
			field: 'defer',
			view: 'files',
		},
		{
			key: 'delay',
			paid: true,
			on: settings.files.delay,
			section: 'files',
			field: 'delay',
			view: 'files',
		},
		{
			key: 'lcp',
			paid: true,
			on: settings.loading.lcp,
			section: 'loading',
			field: 'lcp',
			view: 'loading',
		},
		{
			key: 'iframes',
			on: settings.loading.iframes,
			section: 'loading',
			field: 'iframes',
			view: 'loading',
		},
		{
			key: 'videos',
			on: settings.loading.videos,
			section: 'loading',
			field: 'videos',
			view: 'loading',
		},
		{
			key: 'fonts',
			on: settings.loading.fonts,
			section: 'loading',
			field: 'fonts',
			view: 'loading',
		},
		...( state.shop
			? [
					{
						key: 'shop',
						on: settings.loading.shop,
						section: 'loading',
						field: 'shop',
						view: 'loading' as View,
					},
				]
			: [] ),
		{
			key: 'browser',
			on: settings.browser.enabled,
			section: 'browser',
			field: 'enabled',
			view: 'server',
			blocked: ! page.apache
				? __(
						'The server is neither Apache nor LiteSpeed: the rules must be given to the hosting.',
						'blubiq'
					)
				: undefined,
		},
		{
			key: 'database',
			paid: true,
			on: settings.database.schedule,
			section: 'database',
			field: 'schedule',
			view: 'database',
		},
		{
			key: 'cloudflare',
			on: settings.cloudflare.enabled,
			section: 'cloudflare',
			field: 'enabled',
			view: 'integrations',
			blocked:
				! settings.cloudflare.zone || ! settings.cloudflare.hasToken
					? __(
							'First enter the zone ID and the token in the Integrations tab.',
							'blubiq'
						)
					: undefined,
		},
		{
			key: 'cdn',
			paid: true,
			on: settings.cdn.enabled,
			section: 'cdn',
			field: 'enabled',
			view: 'integrations',
			blocked: ! settings.cdn.url
				? __(
						'First enter the CDN address in the Integrations tab.',
						'blubiq'
					)
				: undefined,
		},
	];

	const shown = optimizations.filter( ( item ) => extension || ! item.paid );

	const toggle = async ( item: Optimization ) => {
		if ( ! item.on && item.blocked ) {
			notify( item.blocked, 'error' );
			go( item.view );
			return;
		}
		setSaving( item.key );
		try {
			const response = await cacheApi.save( {
				[ item.section ]: { [ item.field ]: ! item.on },
			} );
			onState( response.state );
			const sections = response.state.settings as unknown as Record<
				string,
				Record< string, unknown >
			>;
			const done =
				'server' === item.key
					? response.state.page.server.active === ! item.on
					: sections[ item.section ][ item.field ] === ! item.on;
			const message = item.on
				? sprintf(
						/* translators: %s: Optimization name. */
						__( '%s off.', 'blubiq' ),
						explain[ item.key ].title
					)
				: sprintf(
						/* translators: %s: Optimization name. */
						__( '%s on.', 'blubiq' ),
						explain[ item.key ].title
					);
			notify(
				[ done ? message : '', ...response.warnings ]
					.filter( Boolean )
					.join( ' ' ),
				done ? 'success' : 'error'
			);
		} catch ( error ) {
			notify( errorText( error ), 'error' );
		} finally {
			setSaving( '' );
		}
	};

	return (
		<div className="zz-px-view">
			{ page.conflicts.length > 0 && (
				<Notice status="warning" isDismissible={ false }>
					<p>
						{ sprintf(
							/* translators: %s: Names of the active cache plugins. */
							__(
								'%s is active: blubiq page cache doesn’t run while another cache plugin is present. File and loading optimizations, the database and integrations work all the same.',
								'blubiq'
							),
							page.conflicts.join( ', ' )
						) }{ ' ' }
						<a href={ state.links.plugins }>
							{ __( 'Go to plugins', 'blubiq' ) }
						</a>
					</p>
				</Notice>
			) }
			{ page.foreign && (
				<Notice status="warning" isDismissible={ false }>
					<p>
						{ __(
							'wp-content has an advanced-cache.php from another plugin: our page cache can’t run while it’s there.',
							'blubiq'
						) }
					</p>
				</Notice>
			) }
			{ state.environment.notes.map( ( note ) => (
				<Notice key={ note } status="info" isDismissible={ false }>
					<p>{ note }</p>
				</Notice>
			) ) }

			<Card
				className="zz-cache-hero"
				title={
					page.ready
						? __( 'Page cache is on', 'blubiq' )
						: __( 'Page cache is off', 'blubiq' )
				}
				sub={
					page.ready
						? __(
								'Pages are saved on the first visit and later ones arrive without starting WordPress. They purge themselves when you publish.',
								'blubiq'
							)
						: __(
								'Turn it on to serve ready-made pages to visitors: it makes the biggest difference to speed.',
								'blubiq'
							)
				}
				actions={
					page.ready ? (
						<Pill tone="ok">
							{ _x( 'On', 'status, feminine', 'blubiq' ) }
						</Pill>
					) : (
						<Button
							variant="primary"
							isBusy={ enable.busy }
							disabled={
								enable.busy ||
								page.conflicts.length > 0 ||
								page.foreign
							}
							onClick={ () =>
								void enable
									.save( { page: { enabled: true } } )
									.then(
										( next ) =>
											next &&
											notify(
												__(
													'Page cache turned on.',
													'blubiq'
												)
											)
									)
							}
						>
							{ __( 'Turn on the cache', 'blubiq' ) }
						</Button>
					)
				}
			>
				<div className="zz-cache-kpis">
					<div>
						<span>{ __( 'Pages in cache', 'blubiq' ) }</span>
						<strong>{ number( stats.size.pages ) }</strong>
						<em>{ bytes( stats.size.bytes ) }</em>
					</div>
					<div>
						<span>
							{ __( 'From the cache in 7 days', 'blubiq' ) }
						</span>
						<strong>{ hitRate( hits, stored ) }%</strong>
						<em>
							{ sprintf(
								/* translators: 1: Pages served from the cache, 2: Pages saved. */
								__( '%1$s served, %2$s saved', 'blubiq' ),
								number( hits ),
								number( stored )
							) }
						</em>
					</div>
					<div>
						<span>{ __( 'Last purge', 'blubiq' ) }</span>
						<strong className="is-text">
							{ ago( stats.lastPurge ) }
						</strong>
						<em>
							{ state.schedule.purge
								? sprintf(
										/* translators: %s: When. */
										__(
											'The next, scheduled: %s',
											'blubiq'
										),
										ago( state.schedule.purge )
									)
								: __( 'The whole cache', 'blubiq' ) }
						</em>
					</div>
					<div>
						<span>
							{ __( 'Pages prepared in advance', 'blubiq' ) }
						</span>
						<strong className="is-text">
							{ preparing
								? sprintf(
										/* translators: %s: Pages still to be prepared. */
										__( '%s in the queue', 'blubiq' ),
										number( stats.queue )
									)
								: ago( stats.preloadLast ) }
						</strong>
						<em>
							{ sprintf(
								/* translators: 1: Pages prepared, 2: Errors. */
								__( '%1$s ready, %2$s errors', 'blubiq' ),
								number( stats.preloadDone ),
								number( stats.preloadErrors )
							) }
						</em>
					</div>
				</div>
			</Card>

			<Card
				title={ __( 'Last 14 days', 'blubiq' ) }
				sub={ __(
					'Each column is a day: in purple the pages served from the cache, in gray those saved because the copy wasn’t there yet. Click a part of a column to see that day’s pages and how much time the cache saved. Only logged-out visitors count.',
					'blubiq'
				) }
			>
				<div className="zz-cache-chart">
					{ stats.days.map( ( d ) => (
						<div key={ d.day } className="zz-cache-chart__day">
							<Tooltip
								contents
								side="top"
								text={ sprintf(
									/* translators: 1: Date, 2: Pages saved. */
									__( '%1$s: %2$s saved', 'blubiq' ),
									d.day,
									number( d.stored )
								) }
							>
								<button
									type="button"
									className="zz-cache-chart__stored"
									style={ {
										height: `${ ( d.stored / max ) * 100 }%`,
									} }
									disabled={ ! d.stored }
									aria-label={ sprintf(
										/* translators: 1: Date, 2: Pages saved. */
										__(
											'%1$s: %2$s pages saved. See the pages',
											'blubiq'
										),
										d.day,
										number( d.stored )
									) }
									onClick={ () =>
										setDay( { day: d.day, kind: 'stored' } )
									}
								/>
							</Tooltip>
							<Tooltip
								contents
								side="top"
								text={ sprintf(
									/* translators: 1: Date, 2: Pages served. */
									__( '%1$s: %2$s from the cache', 'blubiq' ),
									d.day,
									number( d.hits )
								) }
							>
								<button
									type="button"
									className="zz-cache-chart__hits"
									style={ {
										height: `${ ( d.hits / max ) * 100 }%`,
									} }
									disabled={ ! d.hits }
									aria-label={ sprintf(
										/* translators: 1: Date, 2: Pages served. */
										__(
											'%1$s: %2$s pages from the cache. See the pages',
											'blubiq'
										),
										d.day,
										number( d.hits )
									) }
									onClick={ () =>
										setDay( { day: d.day, kind: 'hits' } )
									}
								/>
							</Tooltip>
							<small>{ d.day.slice( 8 ) }</small>
						</div>
					) ) }
				</div>
			</Card>
			{ day && (
				<DayModal
					day={ day.day }
					kind={ day.kind }
					onClose={ () => setDay( null ) }
				/>
			) }

			<Card title={ __( 'Actions', 'blubiq' ) }>
				<div className="zz-px-actions">
					<PurgeButton
						label={ __( 'Clear all cache', 'blubiq' ) }
						busy={ busy === 'all' }
						done={ purged === 'all' }
						
						empty={ ! busy && cacheEmpty }
						emptyReason={ __(
							'The cache is empty: there’s nothing to purge. Pages go back into the cache with visits or with “Prepare pages now”.',
							'blubiq'
						) }
						onClick={ () =>
							void run(
								'all',
								() => cacheApi.purge(),
								( next ) => {
									onState( next );
									return __(
										'Cache purged: pages, minified copies, Cloudflare and the other connected services.',
										'blubiq'
									);
								}
							)
						}
					/>
					<MenuButton
						label={ __( 'Clear the minified cache', 'blubiq' ) }
						icon="code"
						busy={ busy === 'min' }
						busyLabel={ __( 'Cleaning in progress…', 'blubiq' ) }
						done={
							purged === 'min'
								? __( 'Cleaning complete', 'blubiq' )
								: undefined
						}
						disabled={ !! busy || minEmpty }
						disabledReason={ __(
							'There are no minified copies to purge.',
							'blubiq'
						) }
						items={ [
							{
								value: 'html',
								label: __( 'Minified HTML', 'blubiq' ),
								help: __(
									'The pages in the cache: they rebuild on the next visit.',
									'blubiq'
								),
								disabled: ! state.minified.html.count,
							},
							{
								value: 'css',
								label: __( 'Minified CSS', 'blubiq' ),
								help: __(
									'The copies of the stylesheets, and the pages that use them.',
									'blubiq'
								),
								disabled: ! state.minified.css.count,
							},
							{
								value: 'js',
								label: __( 'Minified JavaScript', 'blubiq' ),
								help: __(
									'The copies of the scripts, and the pages that use them.',
									'blubiq'
								),
								disabled: ! state.minified.js.count,
							},
						] }
						onPick={ ( type ) =>
							void run(
								'min',
								() =>
									cacheApi.purgeMinified(
										type as 'html' | 'css' | 'js'
									),
								( next ) => {
									onState( next );
									return {
										html: __(
											'Minified HTML purged: pages rebuild on the next visit.',
											'blubiq'
										),
										css: __(
											'Minified CSS purged: copies rebuild on the next visit.',
											'blubiq'
										),
										js: __(
											'Minified JavaScript purged: copies rebuild on the next visit.',
											'blubiq'
										),
									}[ type ] as string;
								}
							)
						}
					/>
					<ProSlot
						name="cache.preloadNow"
						locks={ locks }
						busy={ busy }
						run={ run }
						ready={ page.ready }
						onState={ onState }
						fallback={ null }
					/>
				</div>
				<ProSlot
					name="cache.preloadNow"
					part="help"
					locks={ locks }
					fallback={ null }
				/>
				<div className="zz-cache-url">
					<PagePicker
						label={ __( 'Purge only some pages', 'blubiq' ) }
						value={ pages }
						onChange={ setPages }
					/>
					<Button
						variant="secondary"
						isBusy={ busy === 'pages' }
						disabled={ !! busy || ! pages.length }
						onClick={ () =>
							void run(
								'pages',
								() =>
									cacheApi.purge(
										pages.map( ( item ) => item.url )
									),
								( next ) => {
									onState( next );
									const count = pages.length;
									setPages( [] );
									return count === 1
										? __( 'Page purged.', 'blubiq' )
										: sprintf(
												/* translators: %s: Number of pages. */
												__(
													'%s pages purged.',
													'blubiq'
												),
												number( count )
											);
								}
							)
						}
					>
						{ pages.length > 1
							? sprintf(
									/* translators: %s: Number of pages. */
									__( 'Purge %s pages', 'blubiq' ),
									number( pages.length )
								)
							: __( 'Purge', 'blubiq' ) }
					</Button>
				</div>
			</Card>

			<CdnCard state={ state } onState={ onState } go={ go } />

			<Card
				title={ __( 'Optimizations', 'blubiq' ) }
				sub={ __(
					'Click On or Off to change it. Anything that can change the site’s appearance starts off: turn it on one item at a time and check the site. The “i” explains what each one does.',
					'blubiq'
				) }
			>
				<ul className="zz-cache-checks">
					{ shown.map( ( item ) => (
						<li key={ item.key }>
							<button
								type="button"
								className={ `zz-px-pill zz-cache-switch-pill is-${
									item.on ? 'ok' : 'off'
								}${
									saving === item.key ? ' zz-is-loading' : ''
								}` }
								aria-pressed={ item.on }
								disabled={ !! saving }
								onClick={ () => void toggle( item ) }
							>
								{ item.on
									? _x( 'On', 'status, masculine', 'blubiq' )
									: _x(
											'Off',
											'status, masculine',
											'blubiq'
										) }
							</button>
							<span className="zz-cache-checks__label">
								{ explain[ item.key ].title }
							</span>
							<InfoButton explain={ explain[ item.key ] } />
						</li>
					) ) }
				</ul>
			</Card>
		</div>
	);
}










function DayModal( {
	day,
	kind,
	onClose,
}: {
	day: string;
	kind: 'hits' | 'stored';
	onClose: () => void;
} ) {
	const [ report, setReport ] = useState< DayReport | null >( null );
	const [ error, setError ] = useState( '' );
	useEffect( () => {
		cacheApi
			.day( day, kind )
			.then( setReport )
			.catch( ( e ) =>
				setError(
					( e as { message?: string } )?.message ??
						__( 'I can’t read that day’s pages.', 'blubiq' )
				)
			);
	}, [ day, kind ] );
	const date = new Intl.DateTimeFormat( uiLocale(), {
		dateStyle: 'full',
	} ).format( new Date( `${ day }T12:00:00` ) );
	return (
		<Modal
			title={
				kind === 'hits'
					? sprintf(
							/* translators: %s: Date. */
							__( 'Pages served from the cache, %s', 'blubiq' ),
							date
						)
					: sprintf(
							/* translators: %s: Date. */
							__( 'Pages saved to the cache, %s', 'blubiq' ),
							date
						)
			}
			onRequestClose={ onClose }
			className="zz-modal zz-cache-day"
		>
			<p className="zz-px-muted">
				{ kind === 'hits'
					? __(
							'Each page with the visits served from the copy and the average server response time, without cache (when WordPress drew it) and with the cache, over the last 14 days.',
							'blubiq'
						)
					: __(
							'Pages that WordPress drew and saved because the copy wasn’t there yet (first visit or after a purge), with the time it took.',
							'blubiq'
						) }
			</p>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					<p>{ error }</p>
				</Notice>
			) }
			{ ! report && ! error && (
				<Skeleton
					shape="table"
					count={ 5 }
					label={ __( 'Reading the log…', 'blubiq' ) }
				/>
			) }
			{ report && ! report.pages.length && (
				<p>
					{ __(
						'No pages in that day’s log: pages served directly by the server (.htaccess) don’t go through PHP and aren’t counted.',
						'blubiq'
					) }
				</p>
			) }
			{ report && report.pages.length > 0 && (
				<ul className="zz-cache-day__list">
					{ report.pages.map( ( item ) => (
						<li key={ item.key }>
							<div className="zz-cache-day__page">
								<strong>{ item.title || item.url }</strong>
								<a
									href={ item.url }
									target="_blank"
									rel="noreferrer"
								>
									{ item.url }
								</a>
							</div>
							<span className="zz-cache-day__count">
								{ sprintf(
									/* translators: %s: Visits. */
									__( '%s visits', 'blubiq' ),
									number( item.count )
								) }
							</span>
							<Gain page={ item } />
						</li>
					) ) }
				</ul>
			) }
		</Modal>
	);
}








function Gain( { page }: { page: DayReport[ 'pages' ][ number ] } ) {
	if ( null === page.gain || null === page.with || null === page.without ) {
		return (
			<span className="zz-cache-gain is-none">
				{ null !== page.without
					? sprintf(
							/* translators: %s: Time, e.g. 1.2 s. */
							__( '%s without cache', 'blubiq' ),
							duration( page.without )
						)
					: __( 'No comparison yet', 'blubiq' ) }
			</span>
		);
	}
	const percent = change( page.without, page.with );
	return (
		<span
			className={ `zz-cache-gain is-${ page.gain > 0 ? 'up' : 'down' }` }
		>
			{ sprintf(
				/* translators: 1: Time without cache, 2: Time with cache, 3: Percentage with sign. */
				__( '%1$s → %2$s (%3$s%%)', 'blubiq' ),
				duration( page.without ),
				duration( page.with ),
				( percent > 0 ? '+' : '−' ) + Math.abs( percent )
			) }
		</span>
	);
}

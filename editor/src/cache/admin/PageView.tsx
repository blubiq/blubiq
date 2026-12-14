





import { useMemo, useState } from 'react';
import { Button, Notice, TextControl } from '@wordpress/components';
import { __, sprintf, _x } from '../../i18n';
import { Choice } from '../../ui/controls';
import { TimeField } from '../../ui/DateTimeField';
import { ModuleProLock } from '../../ui/ProLock';
import { ProSlot } from '../../proSlots';
import { Card, Pill, SaveBar } from '../../pixels/admin/ui';
import { useDraft, useSave, whole } from './common';
import { TagInput, Toggle } from './ui';
import type { CacheSettings, ViewProps } from './types';

type Probe = {
	status: 'success' | 'warning' | 'error';
	message: string;
};







async function probe( url: string ): Promise< Probe > {
	const options: RequestInit = { credentials: 'omit', cache: 'no-store' };
	
	await fetch( url, options );
	const start = performance.now();
	const response = await fetch( url, options );
	const body = await response.text();
	const time = Math.round( performance.now() - start );
	const cache = response.headers.get( 'x-zz-cache' );
	
	if (
		'server' === response.headers.get( 'x-zz-cache-source' ) ||
		( ! cache && body.includes( '<!-- blubiq Cache ' ) )
	) {
		return {
			status: 'success',
			message: sprintf(
				/* translators: %d: Milliseconds. */
				__(
					'The home page comes from the server, without PHP, in %d ms.',
					'blubiq'
				),
				time
			),
		};
	}
	if ( 'HIT' === cache ) {
		return {
			status: 'success',
			message: sprintf(
				/* translators: %d: Milliseconds. */
				__(
					'The home page comes from the cache, before WordPress starts, in %d ms.',
					'blubiq'
				),
				time
			),
		};
	}
	if ( ! response.ok ) {
		return {
			status: 'error',
			message: sprintf(
				/* translators: %d: HTTP code. */
				__( 'The home page responds with an error (%d).', 'blubiq' ),
				response.status
			),
		};
	}
	return {
		status: 'warning',
		message: cache
			? __(
					'The home page isn’t in the cache: it’s excluded, has parameters or a cookie that excludes it, or another plugin says not to save it.',
					'blubiq'
				)
			: __(
					'The response says nothing about the cache: maybe the cache is off, or a service in front of the site (Cloudflare, the hosting proxy) removes the headers.',
					'blubiq'
				),
	};
}







function ProbeButton( { url }: { url: string } ) {
	const [ busy, setBusy ] = useState( false );
	const [ result, setResult ] = useState< Probe | null >( null );
	const run = async () => {
		setBusy( true );
		setResult( null );
		try {
			setResult( await probe( url ) );
		} catch {
			setResult( {
				status: 'error',
				message: __(
					'I can’t read the home page from here: the site is at another address or the browser blocks the request.',
					'blubiq'
				),
			} );
		} finally {
			setBusy( false );
		}
	};
	return (
		<div className="zz-cache-probe">
			<Button
				variant="secondary"
				isBusy={ busy }
				disabled={ busy }
				onClick={ () => void run() }
			>
				{ __( 'Check from the browser', 'blubiq' ) }
			</Button>
			{ result && (
				<Notice status={ result.status } isDismissible={ false }>
					<p>{ result.message }</p>
				</Notice>
			) }
		</div>
	);
}

 
export type PreloadDraft = Omit< CacheSettings[ 'preload' ], 'limit' > & {
	limit: string;
};

interface PageDraft {
	page: Omit< CacheSettings[ 'page' ], 'lifespan' > & { lifespan: string };
	preload: PreloadDraft;
}

export function PageView( { state, onState, onDirty, locks }: ViewProps ) {
	const initial = useMemo(
		(): PageDraft => ( {
			page: {
				...state.settings.page,
				lifespan: String( state.settings.page.lifespan ),
			},
			preload: {
				...state.settings.preload,
				limit: String( state.settings.preload.limit ),
			},
		} ),
		[ state ]
	);
	const [ draft, setDraft, dirty ] = useDraft( initial, onDirty );
	const { busy, result, save } = useSave(
		onState,
		__( 'Cache settings saved.', 'blubiq' )
	);
	const page = ( changes: Partial< PageDraft[ 'page' ] > ) =>
		setDraft( { ...draft, page: { ...draft.page, ...changes } } );
	const preload = ( changes: Partial< PageDraft[ 'preload' ] > ) =>
		setDraft( { ...draft, preload: { ...draft.preload, ...changes } } );
	const blocked = state.page.conflicts.length > 0 || state.page.foreign;

	return (
		<div className="zz-px-view">
			<Card
				title={ __( 'Page cache', 'blubiq' ) }
				sub={ __(
					'Pages are saved as files on the first visit and later ones arrive before WordPress starts. Never for logged-in users, cart, checkout and account pages, previews and password-protected pages.',
					'blubiq'
				) }
				actions={
					state.page.ready ? (
						<Pill tone="ok">
							{ _x( 'On', 'status, feminine', 'blubiq' ) }
						</Pill>
					) : (
						<Pill tone="off">{ __( 'Off', 'blubiq' ) }</Pill>
					)
				}
			>
				{ blocked && (
					<Notice status="warning" isDismissible={ false }>
						<p>
							{ state.page.conflicts.length
								? sprintf(
										/* translators: %s: Active cache plugins. */
										__( 'First deactivate %s.', 'blubiq' ),
										state.page.conflicts.join( ', ' )
									)
								: __(
										'First remove the other plugin’s advanced-cache.php.',
										'blubiq'
									) }
						</p>
					</Notice>
				) }
				<div className="zz-cache-toggles">
					<Toggle
						label={ __( 'Turn on page cache', 'blubiq' ) }
						info={ __(
							'It writes wp-content/advanced-cache.php and a line in wp-config.php, which are removed when you turn it off or deactivate the plugin.',
							'blubiq'
						) }
						checked={ draft.page.enabled }
						disabled={ blocked && ! draft.page.enabled }
						onChange={ ( enabled ) => page( { enabled } ) }
					/>
					<Toggle
						label={ __( 'Compressed pages', 'blubiq' ) }
						info={ __(
							'A compressed copy (gzip) is also saved and sent to browsers that accept it: less data to download.',
							'blubiq'
						) }
						checked={ draft.page.gzip }
						onChange={ ( gzip ) => page( { gzip } ) }
					/>
					{ state.page.apache && (
						<Toggle
							label={ __(
								'Serve pages directly from the server',
								'blubiq'
							) }
							info={
								state.page.server.eligible
									? __(
											'Apache or LiteSpeed send the copies without going through PHP: even faster. The rules go at the top of .htaccess and are removed when you turn off the option or the plugin; if after writing them the site responds with an error, they remove themselves. Pages served this way don’t count in the Overview numbers.',
											'blubiq'
										)
									: __(
											'The WordPress permalink rules must be in .htaccess: save Settings › Permalinks once and come back here.',
											'blubiq'
										)
							}
							checked={ draft.page.server }
							disabled={
								! state.page.server.eligible &&
								! draft.page.server
							}
							onChange={ ( server ) => page( { server } ) }
						/>
					) }
					<Toggle
						label={ __( 'A copy for mobile', 'blubiq' ) }
						info={ __(
							'A different copy for mobile phones. Only needed with themes or plugins that change the HTML on mobile (wp_is_mobile): blubiq pages adapt with CSS and don’t need it. It doubles the pages in the cache.',
							'blubiq'
						) }
						checked={ draft.page.mobile }
						onChange={ ( mobile ) => page( { mobile } ) }
					/>
				</div>
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					type="number"
					min={ 1 }
					max={ 720 }
					label={ __( 'Page lifetime (hours)', 'blubiq' ) }
					help={ __(
						'Even without changes, after this time the page is rebuilt. 10 hours is fine: plugins that put WordPress security codes in the page have them valid for 12–24 hours.',
						'blubiq'
					) }
					value={ draft.page.lifespan }
					onChange={ ( lifespan ) => page( { lifespan } ) }
				/>
				{ state.page.server.active && (
					<Pill tone="ok">
						{ __( 'Server rules in .htaccess', 'blubiq' ) }
					</Pill>
				) }
				{ 'error' === state.page.server.check?.state && (
					<Notice status="warning" isDismissible={ false }>
						<p>
							{ __(
								'At the last check the site responded with an error and the server rules were removed: pages come from PHP.',
								'blubiq'
							) }
						</p>
					</Notice>
				) }
				{ ! state.page.apache && (
					<details className="zz-cache-details">
						<summary>
							{ __(
								'Serve pages from Nginx, without PHP',
								'blubiq'
							) }
						</summary>
						<p className="zz-px-muted">
							{ __(
								'Pages already arrive from PHP without starting WordPress. With these rules in the Nginx configuration they arrive directly from the server: give them to whoever manages the hosting.',
								'blubiq'
							) }
						</p>
						<pre className="zz-cache-code">
							{ state.page.server.nginx }
						</pre>
					</details>
				) }
				{ state.page.ready && <ProbeButton url={ state.links.home } /> }
			</Card>

			<Card
				title={ __( 'When it’s purged', 'blubiq' ) }
				sub={ __(
					'blubiq already knows which pages change when you publish a page, a template, a global block or a menu. Here you choose what else to purge when content changes, and whether to purge everything at fixed times.',
					'blubiq'
				) }
			>
				<div className="zz-cache-toggles">
					<Toggle
						label={ __( 'The home page', 'blubiq' ) }
						info={ __(
							'It often shows the latest posts or products.',
							'blubiq'
						) }
						checked={ draft.page.purgeHome }
						onChange={ ( purgeHome ) => page( { purgeHome } ) }
					/>
					<Toggle
						label={ _x( 'Archives', 'with article', 'blubiq' ) }
						info={ __(
							'Categories, tags, author and post type archive, with their pages 2, 3…',
							'blubiq'
						) }
						checked={ draft.page.purgeArchives }
						onChange={ ( purgeArchives ) =>
							page( { purgeArchives } )
						}
					/>
					<Toggle
						label={ __( 'The posts page', 'blubiq' ) }
						info={ __(
							'With a static front page, the page chosen in Settings › Reading for posts.',
							'blubiq'
						) }
						checked={ draft.page.purgeBlog }
						onChange={ ( purgeBlog ) => page( { purgeBlog } ) }
					/>
					<Toggle
						label={ __(
							'The page of an approved comment',
							'blubiq'
						) }
						info={ __( 'The comment shows right away.', 'blubiq' ) }
						checked={ draft.page.purgeComments }
						onChange={ ( purgeComments ) =>
							page( { purgeComments } )
						}
					/>
					<Toggle
						label={ _x(
							'Date archives',
							'with article',
							'blubiq'
						) }
						info={ __(
							'Year, month and day of the post, if the theme shows them.',
							'blubiq'
						) }
						checked={ draft.page.purgeDates }
						onChange={ ( purgeDates ) => page( { purgeDates } ) }
					/>
					<Toggle
						label={ __( 'The previous and next posts', 'blubiq' ) }
						info={ __(
							'For themes that show “previous post” and “next post” with the title.',
							'blubiq'
						) }
						checked={ draft.page.purgeAdjacent }
						onChange={ ( purgeAdjacent ) =>
							page( { purgeAdjacent } )
						}
					/>
					<Toggle
						label={ __(
							'The whole site on every publish',
							'blubiq'
						) }
						info={ __(
							'For small sites with lists of content everywhere (sidebars, footers with the latest posts). On a large site it purges too much.',
							'blubiq'
						) }
						checked={ draft.page.purgeAllOnPublish }
						onChange={ ( purgeAllOnPublish ) =>
							page( { purgeAllOnPublish } )
						}
					/>
					<Toggle
						label={ __(
							'The whole site when plugins or the theme change',
							'blubiq'
						) }
						info={ __(
							'When a plugin or the theme is activated, deactivated or updated: pages saved before might have old styles or scripts.',
							'blubiq'
						) }
						checked={ draft.page.purgeOnUpdate }
						onChange={ ( purgeOnUpdate ) =>
							page( { purgeOnUpdate } )
						}
					/>
				</div>
				<TagInput
					label={ __( 'Pages to always purge', 'blubiq' ) }
					help={ __(
						'They are purged along with every published post. Click the field and choose pages, or type a path (/offers/) and press Enter.',
						'blubiq'
					) }
					placeholder={ __( 'Search a page…', 'blubiq' ) }
					pages="url"
					values={ draft.page.purgeAlways }
					onChange={ ( purgeAlways ) => page( { purgeAlways } ) }
				/>
				<div className="zz-cache-row">
					<Choice
						label={ __( 'Scheduled purge', 'blubiq' ) }
						variant="segmented"
						allowUnset={ false }
						value={ draft.page.schedule }
						options={ [
							{ value: 'off', label: __( 'Never', 'blubiq' ) },
							{
								value: 'daily',
								label: __( 'Every day', 'blubiq' ),
							},
							{
								value: 'weekly',
								label: __( 'Every week', 'blubiq' ),
							},
						] }
						onChange={ ( schedule ) =>
							page( {
								schedule:
									schedule as PageDraft[ 'page' ][ 'schedule' ],
							} )
						}
					/>
					<div
						className={ `zz-cache-hour${
							'off' === draft.page.schedule ? ' is-off' : ''
						}` }
					>
						{   }
						<TimeField
							label={ __( 'At', 'blubiq' ) }
							value={ `${ String(
								draft.page.scheduleHour
							).padStart( 2, '0' ) }:${ String(
								draft.page.scheduleMinute ?? 0
							).padStart( 2, '0' ) }` }
							onChange={ ( value ) =>
								value &&
								page( {
									scheduleHour: Number( value.slice( 0, 2 ) ),
									scheduleMinute: Number(
										value.slice( 3, 5 )
									),
								} )
							}
						/>
					</div>
				</div>
				<p className="zz-px-muted">
					{ __(
						'Useful for sites with content that changes without a save (timed offers, plugins that show external data). After the purge the most important pages prepare themselves. Time in the site’s time zone.',
						'blubiq'
					) }
				</p>
			</Card>

			<Card
				title={ __( 'Exclusions', 'blubiq' ) }
				sub={ __(
					'The usual rules stay: here you add your own. Type an entry and press Enter.',
					'blubiq'
				) }
			>
				<TagInput
					label={ __( 'Pages never cached', 'blubiq' ) }
					help={ __(
						'Click the field and choose pages, or type a path and press Enter: /members-area also covers the pages below it, /products/*/reviews all the products.',
						'blubiq'
					) }
					placeholder={ __( 'Search a page…', 'blubiq' ) }
					pages="path"
					values={ draft.page.excludeUrls }
					onChange={ ( excludeUrls ) => page( { excludeUrls } ) }
				/>
				<TagInput
					label={ __( 'Cookies that exclude the cache', 'blubiq' ) }
					help={ __(
						'The start of the name: anyone with one of these cookies always sees the fresh page. Login, cart and comment authors are already covered.',
						'blubiq'
					) }
					values={ draft.page.excludeCookies }
					onChange={ ( excludeCookies ) =>
						page( { excludeCookies } )
					}
				/>
				<TagInput
					label={ __( 'User agents without cache', 'blubiq' ) }
					help={ __(
						'Part of the user agent (e.g. a monitoring service that must see the real page). Search engines, on the other hand, are better off receiving the cache: it’s faster.',
						'blubiq'
					) }
					values={ draft.page.excludeAgents }
					onChange={ ( excludeAgents ) => page( { excludeAgents } ) }
				/>
				<TagInput
					label={ __( 'Parameters to ignore', 'blubiq' ) }
					help={ __(
						'Address parameters that don’t change the page. utm_*, gclid, fbclid and similar are already there; with any other parameter the page isn’t saved.',
						'blubiq'
					) }
					values={ draft.page.ignoreParams }
					onChange={ ( ignoreParams ) => page( { ignoreParams } ) }
				/>
				<TagInput
					label={ __( 'Parameters with a separate copy', 'blubiq' ) }
					help={ __(
						'Parameters that change the page but are cached anyway, one copy per value: for example lang or currency from a language or currency plugin.',
						'blubiq'
					) }
					values={ draft.page.cacheParams }
					onChange={ ( cacheParams ) => page( { cacheParams } ) }
				/>
			</Card>

			<ProSlot
				name="cache.preload"
				locks={ locks }
				value={ draft.preload }
				onChange={ preload }
				fallback={
					<ModuleProLock
						locks={ locks }
						feature="cache_advanced"
						title={ __( 'Pages prepared in advance', 'blubiq' ) }
						text={ __(
							'After a purge, blubiq opens the most important pages on its own and caches them, so the first visitor finds them already ready.',
							'blubiq'
						) }
					/>
				}
			/>

			<SaveBar
				onReset={ () => setDraft( initial ) }
				label={ __( 'Save', 'blubiq' ) }
				busy={ busy }
				dirty={ dirty }
				result={ result }
				onSave={ () =>
					void save( {
						page: {
							...draft.page,
							lifespan: whole( draft.page.lifespan, 1, 720 ),
						},
						preload: {
							...draft.preload,
							limit: whole( draft.preload.limit, 10, 2000 ),
						},
					} )
				}
			/>
		</div>
	);
}

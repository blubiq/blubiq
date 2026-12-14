



import { useMemo } from 'react';
import { Button } from '@wordpress/components';
import { __, sprintf, _x } from '../../i18n';
import { Card, Pill, SaveBar } from '../../pixels/admin/ui';
import { cacheApi } from './api';
import { bytes, number, useDraft, useSave } from './common';
import { Toggle, useNotifyAction } from './ui';
import type { ViewProps } from './types';
import { Details } from '../../ui/Collapse';

export function ServerView( { state, onState, onDirty }: ViewProps ) {
	const initial = useMemo(
		() => ( { enabled: state.settings.browser.enabled } ),
		[ state ]
	);
	const [ draft, setDraft, dirty ] = useDraft( initial, onDirty );
	const { busy, result, save } = useSave(
		onState,
		__( 'Browser cache saved.', 'blubiq' )
	);
	const action = useNotifyAction();
	const { objectCache, opcache, server } = state;
	const lookups = objectCache.hits + objectCache.misses;

	return (
		<div className="zz-px-view">
			<Card
				title={ __( 'Browser cache', 'blubiq' ) }
				sub={ __(
					'Images, fonts, CSS and JavaScript stay in the visitor’s browser for a year: from the second page on they aren’t downloaded again. Also text file compression.',
					'blubiq'
				) }
				actions={
					state.page.browserActive ? (
						<Pill tone="ok">
							{ __( 'In the .htaccess file', 'blubiq' ) }
						</Pill>
					) : null
				}
			>
				{ state.page.apache ? (
					<Toggle
						label={ __( 'Write the rules in .htaccess', 'blubiq' ) }
						info={ __(
							'Between “# BEGIN blubiq Cache” and “# END blubiq Cache”, removed when you turn off or deactivate the plugin. When a file changes, WordPress changes its address: the visitor gets the new one.',
							'blubiq'
						) }
						checked={ draft.enabled }
						onChange={ ( enabled ) => setDraft( { enabled } ) }
					/>
				) : (
					<>
						<p>
							{ sprintf(
								/* translators: %s: Server software. */
								__(
									'The server (%s) doesn’t read .htaccess: give these rules to whoever manages the hosting.',
									'blubiq'
								),
								state.environment.server ||
									__( 'unknown', 'blubiq' )
							) }
						</p>
						<pre className="zz-cache-code">
							{ state.page.nginxRules }
						</pre>
					</>
				) }
				{ state.page.apache && (
					<Details
						defaultOpen={ false }
						chevron
						className="zz-cache-details"
						summary={ __(
							'The rules, to copy by hand if needed',
							'blubiq'
						) }
					>
						<pre className="zz-cache-code">
							{ state.page.htaccessRules }
						</pre>
					</Details>
				) }
			</Card>
			{ state.page.apache && (
				<SaveBar
					onReset={ () => setDraft( initial ) }
					label={ __( 'Save', 'blubiq' ) }
					busy={ busy }
					dirty={ dirty }
					result={ result }
					onSave={ () => void save( { browser: draft } ) }
				/>
			) }

			<div className="zz-px-grid">
				<Card
					title={ __( 'Object cache', 'blubiq' ) }
					sub={ __(
						'It keeps database results in memory between pages (Redis, Memcached, APCu): the dashboard and uncached pages get faster. blubiq recognizes it and purges it; the hosting or a plugin such as Redis Object Cache turns it on, installing the object-cache.php file.',
						'blubiq'
					) }
					actions={
						<Pill tone={ objectCache.active ? 'ok' : 'off' }>
							{ objectCache.active
								? __( 'On', 'blubiq' )
								: __( 'Not active', 'blubiq' ) }
						</Pill>
					}
				>
					<ul className="zz-cache-facts">
						<li>
							<span>{ __( 'Engine', 'blubiq' ) }</span>
							<strong>
								{ objectCache.backend ||
									( objectCache.active
										? __( 'not recognized', 'blubiq' )
										: __( 'none', 'blubiq' ) ) }
							</strong>
						</li>
						<li>
							<span>{ __( 'Managed by', 'blubiq' ) }</span>
							<strong>
								{ objectCache.name || __( 'none', 'blubiq' ) }
							</strong>
						</li>
						<li>
							<span>{ __( 'PHP extensions', 'blubiq' ) }</span>
							<strong>
								{ objectCache.extensions.join( ', ' ) ||
									_x( 'none', 'feminine', 'blubiq' ) }
							</strong>
						</li>
						{ objectCache.active && lookups > 0 && (
							<li>
								<span>
									{ __(
										'Reads found (this page)',
										'blubiq'
									) }
								</span>
								<strong>
									{ Math.round(
										( objectCache.hits / lookups ) * 100
									) }
									%
								</strong>
							</li>
						) }
					</ul>
					{ ! objectCache.active &&
						objectCache.extensions.length > 0 && (
							<p className="zz-px-muted">
								{ sprintf(
									/* translators: %s: Extensions (e.g. redis). */
									__(
										'The server has %s: install the Redis Object Cache plugin (or the Memcached one) and activate it from its settings, or ask your hosting how to turn it on. From then on blubiq recognizes it and shows it here.',
										'blubiq'
									),
									objectCache.extensions.join( ', ' )
								) }
							</p>
						) }
					<Button
						variant="secondary"
						isBusy={ action.busy === 'object' }
						disabled={ !! action.busy }
						onClick={ () =>
							void action.run(
								'object',
								() => cacheApi.objectFlush(),
								( next ) => {
									onState( next );
									return __(
										'Object cache purged.',
										'blubiq'
									);
								}
							)
						}
					>
						{ __( 'Purge the object cache', 'blubiq' ) }
					</Button>
				</Card>
				<Card
					title={ __( 'PHP OPcache', 'blubiq' ) }
					sub={ __(
						'It keeps already-read PHP code in memory: without it, the server rereads the files on every page.',
						'blubiq'
					) }
					actions={
						<Pill tone={ opcache.enabled ? 'ok' : 'warn' }>
							{ opcache.enabled
								? __( 'On', 'blubiq' )
								: __( 'Not active', 'blubiq' ) }
						</Pill>
					}
				>
					{ opcache.enabled ? (
						<ul className="zz-cache-facts">
							<li>
								<span>
									{ __( 'Files in memory', 'blubiq' ) }
								</span>
								<strong>{ number( opcache.scripts ) }</strong>
							</li>
							<li>
								<span>{ __( 'Memory used', 'blubiq' ) }</span>
								<strong>
									{ bytes( opcache.memoryUsed ) } /{ ' ' }
									{ bytes(
										opcache.memoryUsed + opcache.memoryFree
									) }
								</strong>
							</li>
							<li>
								<span>
									{ __( 'Reads from memory', 'blubiq' ) }
								</span>
								<strong>{ opcache.hitRate }%</strong>
							</li>
						</ul>
					) : (
						<p className="zz-px-muted">
							{ opcache.available
								? __(
										'OPcache is there but is off or can’t be read: ask your hosting to turn it on.',
										'blubiq'
									)
								: __(
										'The server doesn’t have OPcache: ask your hosting to turn it on, it’s free and makes a big difference.',
										'blubiq'
									) }
						</p>
					) }
					<Button
						variant="secondary"
						isBusy={ action.busy === 'opcache' }
						disabled={ !! action.busy || ! opcache.enabled }
						onClick={ () =>
							void action.run(
								'opcache',
								() => cacheApi.opcacheReset(),
								( next ) => {
									onState( next );
									return next.ok
										? __( 'OPcache purged.', 'blubiq' )
										: __(
												'The server doesn’t allow purging OPcache from the site.',
												'blubiq'
											);
								}
							)
						}
					>
						{ __( 'Purge OPcache', 'blubiq' ) }
					</Button>
				</Card>
			</div>

			<Card
				title={ __( 'The server', 'blubiq' ) }
				sub={ __(
					'What blubiq recognizes on its own and that matters for speed. When it finds something new (a module, a cache, an extension) it appears here.',
					'blubiq'
				) }
			>
				<ul className="zz-cache-facts">
					<li>
						<span>{ __( 'Server', 'blubiq' ) }</span>
						<strong>
							{ state.environment.server ||
								__( 'unknown', 'blubiq' ) }
						</strong>
					</li>
					<li>
						<span>{ __( 'Protocol', 'blubiq' ) }</span>
						<strong>{ server.protocol || '—' }</strong>
					</li>
					<li>
						<span>{ __( 'PHP', 'blubiq' ) }</span>
						<strong>{ server.php }</strong>
					</li>
					<li>
						<span>{ __( 'PHP memory', 'blubiq' ) }</span>
						<strong>{ server.memory }</strong>
					</li>
					<li>
						<span>{ __( 'Maximum request time', 'blubiq' ) }</span>
						<strong>
							{ server.time > 0
								? sprintf(
										/* translators: %s: Seconds. */
										__( '%s seconds', 'blubiq' ),
										number( server.time )
									)
								: __( 'no limit', 'blubiq' ) }
						</strong>
					</li>
					<li>
						<span>{ __( 'Compression', 'blubiq' ) }</span>
						<strong>
							{ [
								server.gzip ? 'gzip' : '',
								server.brotli ? 'Brotli' : '',
								server.zlibOutput
									? __( 'PHP gzip always on', 'blubiq' )
									: '',
							]
								.filter( Boolean )
								.join( ', ' ) ||
								_x( 'none', 'feminine', 'blubiq' ) }
						</strong>
					</li>
					<li>
						<span>{ __( 'Scheduled events', 'blubiq' ) }</span>
						<strong>
							{ 'server' === server.cron
								? __( 'server cron', 'blubiq' )
								: __( 'WP-Cron (with visits)', 'blubiq' ) }
						</strong>
					</li>
				</ul>
				{ server.modules && (
					<div className="zz-cache-modules">
						{ Object.entries( server.modules ).map(
							( [ name, on ] ) => (
								<Pill key={ name } tone={ on ? 'ok' : 'off' }>
									{ name }
								</Pill>
							)
						) }
					</div>
				) }
				{ 'wordpress' === server.cron && (
					<p className="zz-px-muted">
						{ __(
							'With WP-Cron, cleanups, page preparation and image optimization start only when someone visits the site. With page cache on, visits don’t start PHP: if you can, ask your hosting for a server cron every 5 minutes on wp-cron.php.',
							'blubiq'
						) }
					</p>
				) }
			</Card>
		</div>
	);
}

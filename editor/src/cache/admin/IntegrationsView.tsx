







import { useId, useMemo, useState } from 'react';
import { Button, TextControl } from '@wordpress/components';
import { __, sprintf, _x } from '../../i18n';
import { ModuleProLock } from '../../ui/ProLock';
import { ProSlot } from '../../proSlots';
import { Card, Pill, SaveBar } from '../../pixels/admin/ui';
import { cacheApi, type ServiceName } from './api';
import { ago, useDraft, useSave } from './common';
import { FieldLabel, InlineResult, Toggle, useNotifyAction } from './ui';
import { ServiceLogo } from './logos';
import type { CacheSettings, ViewProps } from './types';









function InfoField( {
	label,
	info,
	...props
}: Omit< React.ComponentProps< typeof TextControl >, 'label' | 'help' > & {
	label: string;
	info?: string;
} ) {
	const id = useId();
	return (
		<div className="zz-cache-field">
			<FieldLabel label={ label } info={ info } htmlFor={ id } />
			<TextControl
				{ ...props }
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				id={ id }
				label={ label }
				hideLabelFromVision
			/>
		</div>
	);
}








function ServiceTitle( { logo, name }: { logo: string; name: string } ) {
	return (
		<span className="zz-cache-int__title">
			<ServiceLogo id={ logo } />
			{ name }
		</span>
	);
}

interface IntegrationsDraft {
	cloudflare: {
		enabled: boolean;
		zone: string;
		token: string;
		removeToken: boolean;
	};
	bunny: { enabled: boolean; zone: string; key: string; removeKey: boolean };
	sucuri: {
		enabled: boolean;
		key: string;
		secret: string;
		removeKey: boolean;
		removeSecret: boolean;
	};
	fastly: {
		enabled: boolean;
		service: string;
		token: string;
		removeToken: boolean;
	};
	keycdn: {
		enabled: boolean;
		zone: string;
		host: string;
		key: string;
		removeKey: boolean;
	};
	webhook: CacheSettings[ 'webhook' ];
	varnish: CacheSettings[ 'varnish' ];
	cdn: CacheSettings[ 'cdn' ];
}

type Tested = { ok: boolean; message: string } | null;

export function IntegrationsView( {
	state,
	onState,
	onDirty,
	locks,
}: ViewProps ) {
	const s = state.settings;
	const initial = useMemo(
		(): IntegrationsDraft => ( {
			cloudflare: {
				enabled: s.cloudflare.enabled,
				zone: s.cloudflare.zone,
				token: '',
				removeToken: false,
			},
			bunny: {
				enabled: s.bunny.enabled,
				zone: s.bunny.zone,
				key: '',
				removeKey: false,
			},
			sucuri: {
				enabled: s.sucuri.enabled,
				key: '',
				secret: '',
				removeKey: false,
				removeSecret: false,
			},
			fastly: {
				enabled: s.fastly.enabled,
				service: s.fastly.service,
				token: '',
				removeToken: false,
			},
			keycdn: {
				enabled: s.keycdn.enabled,
				zone: s.keycdn.zone,
				host: s.keycdn.host,
				key: '',
				removeKey: false,
			},
			webhook: s.webhook,
			varnish: s.varnish,
			cdn: s.cdn,
		} ),
		[ s ]
	);
	const [ draft, setDraft, dirty ] = useDraft( initial, onDirty );
	const { busy, result, save } = useSave(
		onState,
		__( 'Integrations saved.', 'blubiq' )
	);
	const action = useNotifyAction();
	const [ cloudflare, setCloudflare ] = useState( state.stats.cloudflare );
	const [ tested, setTested ] = useState< Record< string, Tested > >( {} );
	const set = < K extends keyof IntegrationsDraft >(
		key: K,
		changes: Partial< IntegrationsDraft[ K ] >
	) => setDraft( { ...draft, [ key ]: { ...draft[ key ], ...changes } } );
	const test = ( name: ServiceName ) =>
		void action.run(
			name,
			() => cacheApi.serviceTest( name ),
			( response ) => {
				setTested( { ...tested, [ name ]: response } );
				return response.message;
			}
		);
	const saveFirst = dirty ? (
		<p className="zz-px-muted">
			{ __( 'Save before testing.', 'blubiq' ) }
		</p>
	) : null;
	
	const seen = [
		state.cdn.provider,
		...state.cdn.others.map( ( other ) => other.provider ),
	];
	const files: Record< string, string > = {
		BunnyCDN: 'bunny',
		KeyCDN: 'keycdn',
		Fastly: 'fastly',
	};
	const detected = ( name: string ) => {
		if ( seen.includes( name ) ) {
			return (
				<Pill tone="ok">
					{ __( 'Detected in front of the site', 'blubiq' ) }
				</Pill>
			);
		}
		return state.cdn.assets.external &&
			files[ state.cdn.assets.provider ] === name ? (
			<Pill tone="ok">{ __( 'Detected for files', 'blubiq' ) }</Pill>
		) : null;
	};
	const outcome = ( name: string ) => {
		const item = tested[ name ];
		return item ? (
			<InlineResult
				result={ {
					status: item.ok ? 'success' : 'error',
					messages: [ item.message ],
				} }
			/>
		) : null;
	};

	return (
		<div className="zz-px-view">
			<div id="zz-cache-int-cloudflare" className="zz-cache-int">
				<Card
					title={
						<ServiceTitle
							logo="cloudflare"
							name={ __( 'Cloudflare', 'blubiq' ) }
						/>
					}
					sub={ __(
						'If the site goes through Cloudflare, when you publish the copies saved there are purged too. You need an API token with the “Cache Purge” permission for the domain’s zone.',
						'blubiq'
					) }
					actions={ detected( 'cloudflare' ) }
				>
					<Toggle
						label={ __( 'Purge Cloudflare too', 'blubiq' ) }
						info={ __(
							'The changed pages, or everything when you purge everything. Over 90 addresses at a time, the whole zone is purged: fewer requests.',
							'blubiq'
						) }
						checked={ draft.cloudflare.enabled }
						onChange={ ( enabled ) =>
							set( 'cloudflare', { enabled } )
						}
					/>
					<div className="zz-px-fields">
						<InfoField
							label={ __( 'Zone ID', 'blubiq' ) }
							info={ __(
								'On the domain’s Overview page in Cloudflare, bottom right.',
								'blubiq'
							) }
							value={ draft.cloudflare.zone }
							onChange={ ( zone ) =>
								set( 'cloudflare', { zone: zone.trim() } )
							}
						/>
						<InfoField
							type="password"
							autoComplete="new-password"
							label={ __( 'API token', 'blubiq' ) }
							info={
								s.cloudflare.hasToken
									? _x(
											'Saved and encrypted: leave empty to keep it.',
											'masculine secret value',
											'blubiq'
										)
									: __(
											'In Cloudflare: My Profile › API Tokens › Create Token › “Purge Cache”.',
											'blubiq'
										)
							}
							value={ draft.cloudflare.token }
							onChange={ ( token ) =>
								set( 'cloudflare', { token } )
							}
						/>
					</div>
					{ s.cloudflare.hasToken && (
						<Toggle
							label={ __( 'Remove the saved token', 'blubiq' ) }
							checked={ draft.cloudflare.removeToken }
							onChange={ ( removeToken ) =>
								set( 'cloudflare', { removeToken } )
							}
						/>
					) }
					{ cloudflare && (
						<p
							className={
								cloudflare.ok ? 'zz-px-muted' : 'zz-px-error'
							}
						>
							{ cloudflare.ok
								? sprintf(
										/* translators: %s: How long ago. */
										__(
											'Last request to Cloudflare %s: OK.',
											'blubiq'
										),
										ago( cloudflare.time )
									)
								: cloudflare.message }
						</p>
					) }
					<div className="zz-px-actions">
						<Button
							variant="secondary"
							isBusy={ action.busy === 'cf-test' }
							disabled={
								!! action.busy ||
								dirty ||
								! s.cloudflare.hasToken
							}
							onClick={ () =>
								void action.run(
									'cf-test',
									() => cacheApi.cloudflareTest(),
									( response ) => {
										onState( response.state );
										setCloudflare( {
											ok: response.ok,
											message: response.message,
											time: Date.now() / 1000,
										} );
										return response.message;
									}
								)
							}
						>
							{ __( 'Test the connection', 'blubiq' ) }
						</Button>
						<Button
							variant="secondary"
							isBusy={ action.busy === 'cf-purge' }
							disabled={
								!! action.busy ||
								dirty ||
								! s.cloudflare.hasToken
							}
							onClick={ () =>
								void action.run(
									'cf-purge',
									() => cacheApi.cloudflarePurge(),
									( response ) => {
										onState( response.state );
										setCloudflare( {
											ok: response.ok,
											message: response.message,
											time: Date.now() / 1000,
										} );
										return response.ok
											? __(
													'Cloudflare cache purged.',
													'blubiq'
												)
											: response.message;
									}
								)
							}
						>
							{ __( 'Purge Cloudflare', 'blubiq' ) }
						</Button>
					</div>
					{ saveFirst }
				</Card>
			</div>

			<ProSlot
				name="cache.cdn"
				locks={ locks }
				value={ draft.cdn }
				onChange={ ( changes: Partial< CacheSettings[ 'cdn' ] > ) =>
					set( 'cdn', changes )
				}
				fallback={
					<ModuleProLock
						locks={ locks }
						feature="cache_advanced"
						title={ __( 'File CDN', 'blubiq' ) }
						text={ __(
							'Images, fonts, CSS and JavaScript are served from the CDN address, closer to visitors.',
							'blubiq'
						) }
					/>
				}
			/>

			<div id="zz-cache-int-bunny" className="zz-cache-int">
				<Card
					title={
						<ServiceTitle
							logo="bunny"
							name={ __( 'BunnyCDN', 'blubiq' ) }
						/>
					}
					actions={ detected( 'bunny' ) }
					sub={ __(
						'If you use BunnyCDN as a CDN (above) or in front of the whole site, when you publish its copies are purged too. You need the pull zone ID and the account API key.',
						'blubiq'
					) }
				>
					<Toggle
						label={ __( 'Purge BunnyCDN too', 'blubiq' ) }
						checked={ draft.bunny.enabled }
						onChange={ ( enabled ) => set( 'bunny', { enabled } ) }
					/>
					<div className="zz-px-fields">
						<InfoField
							label={ __( 'Pull zone ID', 'blubiq' ) }
							info={ __(
								'In the BunnyCDN panel: CDN › the pull zone, the number in the address.',
								'blubiq'
							) }
							value={ draft.bunny.zone }
							onChange={ ( zone ) =>
								set( 'bunny', { zone: zone.trim() } )
							}
						/>
						<InfoField
							type="password"
							autoComplete="new-password"
							label={ __( 'API key', 'blubiq' ) }
							info={
								s.bunny.hasKey
									? __(
											'Saved and encrypted: leave empty to keep it.',
											'blubiq'
										)
									: __(
											'In the panel: Account › API.',
											'blubiq'
										)
							}
							value={ draft.bunny.key }
							onChange={ ( key ) => set( 'bunny', { key } ) }
						/>
					</div>
					{ s.bunny.hasKey && (
						<Toggle
							label={ __( 'Remove the saved key', 'blubiq' ) }
							checked={ draft.bunny.removeKey }
							onChange={ ( removeKey ) =>
								set( 'bunny', { removeKey } )
							}
						/>
					) }
					{ outcome( 'bunny' ) }
					<div className="zz-px-actions">
						<Button
							variant="secondary"
							isBusy={ action.busy === 'bunny' }
							disabled={
								!! action.busy || dirty || ! s.bunny.hasKey
							}
							onClick={ () => test( 'bunny' ) }
						>
							{ __( 'Test the connection', 'blubiq' ) }
						</Button>
					</div>
					{ saveFirst }
				</Card>
			</div>

			<div id="zz-cache-int-sucuri" className="zz-cache-int">
				<Card
					title={
						<ServiceTitle
							logo="sucuri"
							name={ __( 'Sucuri', 'blubiq' ) }
						/>
					}
					actions={ detected( 'sucuri' ) }
					sub={ __(
						'The Sucuri firewall keeps its own page cache: when you publish, that one is purged too. The key and secret are in the Sucuri panel, under API.',
						'blubiq'
					) }
				>
					<Toggle
						label={ __( 'Purge Sucuri too', 'blubiq' ) }
						checked={ draft.sucuri.enabled }
						onChange={ ( enabled ) => set( 'sucuri', { enabled } ) }
					/>
					<div className="zz-px-fields">
						<InfoField
							type="password"
							autoComplete="new-password"
							label={ __( 'API key', 'blubiq' ) }
							info={
								s.sucuri.hasKey
									? __( 'Saved and encrypted.', 'blubiq' )
									: undefined
							}
							value={ draft.sucuri.key }
							onChange={ ( key ) => set( 'sucuri', { key } ) }
						/>
						<InfoField
							type="password"
							autoComplete="new-password"
							label={ __( 'API secret', 'blubiq' ) }
							info={
								s.sucuri.hasSecret
									? _x(
											'Saved and encrypted.',
											'masculine secret value',
											'blubiq'
										)
									: undefined
							}
							value={ draft.sucuri.secret }
							onChange={ ( secret ) =>
								set( 'sucuri', { secret } )
							}
						/>
					</div>
					{ outcome( 'sucuri' ) }
					<div className="zz-px-actions">
						<Button
							variant="secondary"
							isBusy={ action.busy === 'sucuri' }
							disabled={
								!! action.busy ||
								dirty ||
								! s.sucuri.hasKey ||
								! s.sucuri.hasSecret
							}
							onClick={ () => test( 'sucuri' ) }
						>
							{ __( 'Test the connection', 'blubiq' ) }
						</Button>
					</div>
					{ saveFirst }
				</Card>
			</div>

			<div id="zz-cache-int-fastly" className="zz-cache-int">
				<Card
					title={
						<ServiceTitle
							logo="fastly"
							name={ __( 'Fastly', 'blubiq' ) }
						/>
					}
					sub={ __(
						'If the site or files go through Fastly, when you publish its copies are purged too: changed pages one by one, or the whole service when you purge everything. You need the service ID and an API token with the purge_select and purge_all permissions.',
						'blubiq'
					) }
					actions={ detected( 'fastly' ) }
				>
					<Toggle
						label={ __( 'Purge Fastly too', 'blubiq' ) }
						checked={ draft.fastly.enabled }
						onChange={ ( enabled ) => set( 'fastly', { enabled } ) }
					/>
					<div className="zz-px-fields">
						<InfoField
							label={ __( 'Service ID', 'blubiq' ) }
							info={ __(
								'In the Fastly panel, next to the service name.',
								'blubiq'
							) }
							value={ draft.fastly.service }
							onChange={ ( service ) =>
								set( 'fastly', { service: service.trim() } )
							}
						/>
						<InfoField
							type="password"
							autoComplete="new-password"
							label={ __( 'API token', 'blubiq' ) }
							info={
								s.fastly.hasToken
									? _x(
											'Saved and encrypted: leave empty to keep it.',
											'masculine secret value',
											'blubiq'
										)
									: __(
											'In your Fastly profile: API tokens › Create token, with purge_select and purge_all.',
											'blubiq'
										)
							}
							value={ draft.fastly.token }
							onChange={ ( token ) => set( 'fastly', { token } ) }
						/>
					</div>
					{ s.fastly.hasToken && (
						<Toggle
							label={ __( 'Remove the saved token', 'blubiq' ) }
							checked={ draft.fastly.removeToken }
							onChange={ ( removeToken ) =>
								set( 'fastly', { removeToken } )
							}
						/>
					) }
					{ outcome( 'fastly' ) }
					<div className="zz-px-actions">
						<Button
							variant="secondary"
							isBusy={ action.busy === 'fastly' }
							disabled={
								!! action.busy ||
								dirty ||
								! s.fastly.hasToken ||
								! s.fastly.service
							}
							onClick={ () => test( 'fastly' ) }
						>
							{ __( 'Test the connection', 'blubiq' ) }
						</Button>
					</div>
					{ saveFirst }
				</Card>
			</div>

			<div id="zz-cache-int-keycdn" className="zz-cache-int">
				<Card
					title={
						<ServiceTitle
							logo="keycdn"
							name={ __( 'KeyCDN', 'blubiq' ) }
						/>
					}
					sub={ __(
						'If you use KeyCDN, when you publish its copies are purged too: the changed pages, or the whole zone when you purge everything. You need the zone ID and the account API key.',
						'blubiq'
					) }
					actions={ detected( 'keycdn' ) }
				>
					<Toggle
						label={ __( 'Purge KeyCDN too', 'blubiq' ) }
						checked={ draft.keycdn.enabled }
						onChange={ ( enabled ) => set( 'keycdn', { enabled } ) }
					/>
					<div className="zz-px-fields">
						<InfoField
							label={ __( 'Zone ID', 'blubiq' ) }
							info={ __(
								'In the KeyCDN panel: Zones, the number in the ID column.',
								'blubiq'
							) }
							value={ draft.keycdn.zone }
							onChange={ ( zone ) =>
								set( 'keycdn', { zone: zone.trim() } )
							}
						/>
						<InfoField
							type="password"
							autoComplete="new-password"
							label={ __( 'API key', 'blubiq' ) }
							info={
								s.keycdn.hasKey
									? __(
											'Saved and encrypted: leave empty to keep it.',
											'blubiq'
										)
									: __(
											'In the panel: Account › Authentication.',
											'blubiq'
										)
							}
							value={ draft.keycdn.key }
							onChange={ ( key ) => set( 'keycdn', { key } ) }
						/>
					</div>
					<InfoField
						label={ __( 'Zone host (optional)', 'blubiq' ) }
						info={ __(
							'Needed to purge individual pages: the zone address (name-1a2b.kxcdn.com) or its alias. Empty: the CDN address above, or the site’s.',
							'blubiq'
						) }
						placeholder="nome-1a2b.kxcdn.com"
						value={ draft.keycdn.host }
						onChange={ ( host ) =>
							set( 'keycdn', { host: host.trim() } )
						}
					/>
					{ s.keycdn.hasKey && (
						<Toggle
							label={ __( 'Remove the saved key', 'blubiq' ) }
							checked={ draft.keycdn.removeKey }
							onChange={ ( removeKey ) =>
								set( 'keycdn', { removeKey } )
							}
						/>
					) }
					{ outcome( 'keycdn' ) }
					<div className="zz-px-actions">
						<Button
							variant="secondary"
							isBusy={ action.busy === 'keycdn' }
							disabled={
								!! action.busy ||
								dirty ||
								! s.keycdn.hasKey ||
								! s.keycdn.zone
							}
							onClick={ () => test( 'keycdn' ) }
						>
							{ __( 'Test the connection', 'blubiq' ) }
						</Button>
					</div>
					{ saveFirst }
				</Card>
			</div>

			<Card
				title={
					<ServiceTitle
						logo="varnish"
						name={ __( 'Varnish', 'blubiq' ) }
					/>
				}
				sub={ __(
					'If the server has Varnish in front of WordPress (some VPS, Cloudways), when you publish it is asked to purge the pages.',
					'blubiq'
				) }
			>
				<Toggle
					label={ __( 'Purge Varnish too', 'blubiq' ) }
					checked={ draft.varnish.enabled }
					onChange={ ( enabled ) => set( 'varnish', { enabled } ) }
				/>
				<InfoField
					label={ __( 'Varnish address (optional)', 'blubiq' ) }
					info={ __(
						'IP and port, for example 127.0.0.1:6081. Empty: requests go to the site.',
						'blubiq'
					) }
					value={ draft.varnish.ip }
					onChange={ ( ip ) => set( 'varnish', { ip } ) }
				/>
			</Card>

			<div id="zz-cache-int-webhook" className="zz-cache-int">
				<Card
					title={
						<ServiceTitle
							logo="webhook"
							name={ __( 'Webhook', 'blubiq' ) }
						/>
					}
					sub={ __(
						'For a service that isn’t in this list: on every purge blubiq sends a POST request with JSON (event, all, urls, site, time) to the address you choose. It works with Make, Zapier, n8n or your own script.',
						'blubiq'
					) }
				>
					<Toggle
						label={ __(
							'Notify an address on every purge',
							'blubiq'
						) }
						checked={ draft.webhook.enabled }
						onChange={ ( enabled ) =>
							set( 'webhook', { enabled } )
						}
					/>
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						type="url"
						label={ __( 'Webhook address', 'blubiq' ) }
						placeholder="https://hook.eu1.make.com/…"
						value={ draft.webhook.url }
						onChange={ ( url ) => set( 'webhook', { url } ) }
					/>
					{ outcome( 'webhook' ) }
					<div className="zz-px-actions">
						<Button
							variant="secondary"
							isBusy={ action.busy === 'webhook' }
							disabled={
								!! action.busy || dirty || ! s.webhook.url
							}
							onClick={ () => test( 'webhook' ) }
						>
							{ _x(
								'Send a test',
								'integration action',
								'blubiq'
							) }
						</Button>
					</div>
					{ saveFirst }
				</Card>
			</div>

			<Card
				title={ __( 'Other caches', 'blubiq' ) }
				sub={ __(
					'When you publish, blubiq also purges these automatically, if present: WP Rocket, LiteSpeed Cache, W3 Total Cache, WP Super Cache, SiteGround Optimizer, Aruba HiSpeed Cache, Nginx Helper.',
					'blubiq'
				) }
			>
				<ul className="zz-cache-facts">
					<li>
						<span>{ __( 'Hosting', 'blubiq' ) }</span>
						<strong>
							{ state.environment.host ||
								__( 'not recognized', 'blubiq' ) }
						</strong>
					</li>
					<li>
						<span>{ __( 'Server', 'blubiq' ) }</span>
						<strong>
							{ state.environment.server ||
								__( 'unknown', 'blubiq' ) }
						</strong>
					</li>
					<li>
						<span>{ __( 'Active cache plugins', 'blubiq' ) }</span>
						<strong>
							{ state.page.conflicts.join( ', ' ) ||
								__( 'none', 'blubiq' ) }
						</strong>
					</li>
				</ul>
			</Card>

			<SaveBar
				onReset={ () => setDraft( initial ) }
				label={ __( 'Save', 'blubiq' ) }
				busy={ busy }
				dirty={ dirty }
				result={ result }
				onSave={ () => void save( { ...draft } ) }
			/>
		</div>
	);
}

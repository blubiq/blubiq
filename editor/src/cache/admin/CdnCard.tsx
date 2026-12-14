





import { useEffect, useRef, useState } from 'react';
import { Button } from '@wordpress/components';
import { __, sprintf } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { Card, Pill } from '../../pixels/admin/ui';
import { cacheApi } from './api';
import { ago } from './common';
import { useNotifyAction } from './ui';
import type { CacheState, CdnDetection, CdnIntegration, View } from './types';







export function openIntegration(
	go: ( view: View ) => void,
	name: CdnIntegration
): void {
	go( 'integrations' );
	window.setTimeout( () => {
		document
			.getElementById( `zz-cache-int-${ name }` )
			?.scrollIntoView( { behavior: 'smooth', block: 'start' } );
	}, 120 );
}






function statusPill( status: CdnDetection[ 'status' ] ): {
	tone: 'ok' | 'warn' | 'off';
	label: string;
} {
	switch ( status ) {
		case 'connected':
			return { tone: 'ok', label: __( 'Connected', 'blubiq' ) };
		case 'connect':
			return { tone: 'warn', label: __( 'To connect', 'blubiq' ) };
		case 'absent':
			return { tone: 'off', label: __( 'No CDN', 'blubiq' ) };
		default:
			return {
				tone: 'off',
				label: __( 'Can’t be purged from here', 'blubiq' ),
			};
	}
}






function sourceText( source: CdnDetection[ 'source' ] ): string {
	switch ( source ) {
		case 'request':
			return __(
				'Detected from the headers the CDN adds to this page:',
				'blubiq'
			);
		case 'response':
			return __(
				'Detected from the home page read by the server, without cookies:',
				'blubiq'
			);
		case 'both':
			return __(
				'Detected from the headers of this page and from the home page read by the server:',
				'blubiq'
			);
		default:
			return '';
	}
}






function purgeText( cdn: CdnDetection ): string {
	if ( 'api' === cdn.purge ) {
		return cdn.connected
			? __( 'from blubiq, with the integration', 'blubiq' )
			: __( 'from blubiq, after connecting it', 'blubiq' );
	}
	if ( 'host' === cdn.purge ) {
		return cdn.connected
			? __( 'with the hosting plugin, from blubiq', 'blubiq' )
			: __( 'from the hosting panel', 'blubiq' );
	}
	return __( 'from the service panel', 'blubiq' );
}

export function CdnCard( {
	state,
	onState,
	go,
}: {
	state: CacheState;
	onState: ( state: CacheState ) => void;
	go: ( view: View ) => void;
} ) {
	const { cdn } = state;
	const { busy, run } = useNotifyAction();
	const [ checking, setChecking ] = useState( false );
	const asked = useRef( false );

	
	useEffect( () => {
		if ( asked.current || cdn.checked > 0 ) {
			return;
		}
		asked.current = true;
		setChecking( true );
		cacheApi
			.cdnDetect()
			.then( onState )
			.catch( () => undefined )
			.finally( () => setChecking( false ) );
	}, [ cdn.checked, onState ] );

	const pill = statusPill( cdn.status );
	const assets = cdn.assets;
	const filesFrom = assets.provider
		? sprintf(
				/* translators: 1: Host, 2: Service or plugin. */
				__( '%1$s (%2$s)', 'blubiq' ),
				assets.host,
				assets.provider
			)
		: assets.host;

	return (
		<Card
			className="zz-cache-cdn"
			title={
				cdn.found
					? sprintf(
							/* translators: %s: CDN name (Cloudflare, Fastly…). */
							__( 'The site goes through %s', 'blubiq' ),
							cdn.label
						)
					: __( 'No CDN detected', 'blubiq' )
			}
			sub={ cdn.message }
			actions={ <Pill tone={ pill.tone }>{ pill.label }</Pill> }
		>
			{ cdn.found && cdn.evidence.length > 0 && (
				<>
					<p className="zz-px-muted">{ sourceText( cdn.source ) }</p>
					<ul className="zz-cache-evidence">
						{ cdn.evidence.map( ( item ) => (
							<li
								key={ `${ item.where }-${ item.provider }-${ item.header }` }
								title={
									'request' === item.where
										? __(
												'In this page’s request',
												'blubiq'
											)
										: __(
												'In the home page response',
												'blubiq'
											)
								}
							>
								<code>
									{ item.header }
									{ item.value ? `: ${ item.value }` : '' }
								</code>
							</li>
						) ) }
					</ul>
				</>
			) }
			{ cdn.others.length > 0 && (
				<p className="zz-px-muted">
					{ sprintf(
						/* translators: %s: Other CDNs, comma-separated. */
						__( 'Also seen: %s.', 'blubiq' ),
						cdn.others.map( ( other ) => other.label ).join( ', ' )
					) }
				</p>
			) }
			<ul className="zz-cache-facts">
				{ cdn.found && (
					<li>
						<span>{ __( 'How to purge', 'blubiq' ) }</span>
						<strong>{ purgeText( cdn ) }</strong>
					</li>
				) }
				{ cdn.host && (
					<li>
						<span>{ __( 'Hosting', 'blubiq' ) }</span>
						<strong>{ cdn.host }</strong>
					</li>
				) }
				<li>
					<span>{ __( 'Uploaded files (uploads)', 'blubiq' ) }</span>
					<strong>
						{ assets.external
							? sprintf(
									/* translators: %s: File hosts, with the service. */
									__( 'from %s', 'blubiq' ),
									filesFrom
								)
							: __( 'from the site', 'blubiq' ) }
					</strong>
				</li>
				<li>
					<span>{ __( 'Last check', 'blubiq' ) }</span>
					<strong>
						{ cdn.checked > 0
							? ago( cdn.checked )
							: __( 'in progress…', 'blubiq' ) }
					</strong>
				</li>
			</ul>
			{ assets.external && (
				<p className="zz-px-muted">
					{ sprintf(
						/* translators: %s: File hosts. */
						__(
							'Images, fonts and other uploaded files come from %s. If fonts are there too, that service must send the Access-Control-Allow-Origin header, otherwise the browser won’t use them.',
							'blubiq'
						),
						assets.host
					) }
				</p>
			) }
			{ cdn.error && <p className="zz-px-error">{ cdn.error }</p> }
			<div className="zz-px-actions">
				{ cdn.canPurge && (
					<Button
						variant="primary"
						isBusy={ busy === 'cdn-purge' }
						disabled={ !! busy || checking }
						onClick={ () =>
							void run(
								'cdn-purge',
								async () => {
									const response = await cacheApi.cdnPurge();
									onState( response.state );
									if ( ! response.ok ) {
										throw new Error( response.message );
									}
									return response;
								},
								( response ) => response.message
							)
						}
					>
						<Icon name="trash" size={ 16 } />
						{ __( 'Purge the CDN cache', 'blubiq' ) }
					</Button>
				) }
				{ cdn.integration && ! cdn.connected && (
					<Button
						variant="secondary"
						onClick={ () =>
							openIntegration(
								go,
								cdn.integration as CdnIntegration
							)
						}
					>
						<Icon name="link" size={ 16 } />
						{ 'webhook' === cdn.integration
							? __( 'Use the webhook', 'blubiq' )
							: __( 'Connect', 'blubiq' ) }
					</Button>
				) }
				<Button
					variant="secondary"
					isBusy={ busy === 'cdn-detect' || checking }
					disabled={ !! busy || checking }
					onClick={ () =>
						void run(
							'cdn-detect',
							() => cacheApi.cdnDetect(),
							( next ) => {
								onState( next );
								return next.cdn.found
									? sprintf(
											/* translators: %s: CDN name. */
											__(
												'Check done: the site goes through %s.',
												'blubiq'
											),
											next.cdn.label
										)
									: __(
											'Check done: no CDN in front of the site.',
											'blubiq'
										);
							}
						)
					}
				>
					<Icon name="refresh" size={ 16 } />
					{ __( 'Check again', 'blubiq' ) }
				</Button>
			</div>
		</Card>
	);
}

























import { __ } from '../../../i18n';
import type { PlayerPlugin } from '../../player/types';
import {
	chooseSystem,
	explainError,
	FAIRPLAY_CONFIG,
	hdcpMessage,
	licenseMessage,
	needsRenewal,
	normalizeLicenses,
	unsupportedMessage,
	widevineConfig,
	type DrmLicenses,
} from './drm-core';
import { rememberToken, tokenFor } from './tokens';
import type { ProSettings } from './types';
import { loadViewer, restUrl } from './viewer';

const HLS_TYPE = 'application/vnd.apple.mpegurl';







async function supports(
	keySystem: string,
	config: MediaKeySystemConfiguration
): Promise< boolean > {
	try {
		await navigator.requestMediaKeySystemAccess( keySystem, [ config ] );
		return true;
	} catch {
		return false;
	}
}

export function drmPlugin( settings: ProSettings ): PlayerPlugin {
	return ( ctx ) => {
		const { config, video, signal } = ctx;
		const drm = config.drm;
		if ( ! drm || config.id <= 0 ) {
			return;
		}
		const id = config.id;
		const sessions: MediaKeySession[] = [];
		let licenses: DrmLicenses | null = null;
		let asking: Promise< DrmLicenses | null > | null = null;

		 
		const viewerToken = async (): Promise< string > => {
			const known = config.token || tokenFor( id );
			if ( known || ! config.restricted ) {
				return known;
			}
			const data = await loadViewer( settings, id );
			const token = data.tokens[ String( id ) ] ?? null;
			rememberToken( id, token );
			return token?.token ?? '';
		};

		 
		const fresh = async (): Promise< DrmLicenses | null > => {
			if ( licenses && ! needsRenewal( licenses.expires, Date.now() ) ) {
				return licenses;
			}
			asking ??= ( async () => {
				try {
					const token = await viewerToken();
					const response = await fetch(
						restUrl(
							settings.rest,
							`videos/${ id }/drm`,
							token ? { token } : {}
						),
						{ credentials: 'omit', cache: 'no-store' }
					);
					const next = response.ok
						? normalizeLicenses( await response.json() )
						: null;
					if ( next ) {
						licenses = next;
						rememberToken( id, {
							token: next.token,
							expires: next.tokenExpires,
						} );
					}
					return next;
				} catch {
					return null;
				} finally {
					asking = null;
				}
			} )();
			return ( await asking ) ?? licenses;
		};

		 
		let certificate: ArrayBuffer | null = null;
		let keysReady: Promise< void > | null = null;

		const attachKeys = async () => {
			if ( video.mediaKeys ) {
				return;
			}
			const access = await navigator.requestMediaKeySystemAccess(
				'com.apple.fps',
				[ FAIRPLAY_CONFIG ]
			);
			const keys = await access.createMediaKeys();
			if ( certificate ) {
				await keys.setServerCertificate( certificate );
			}
			await video.setMediaKeys( keys );
		};

		 
		const answer = async (
			session: MediaKeySession,
			event: MediaKeyMessageEvent
		) => {
			const current = await fresh();
			if ( ! current ) {
				throw new Error( 'license' );
			}
			const response = await fetch( current.fairplay.license, {
				method: 'POST',
				body: event.message,
			} );
			if ( ! response.ok ) {
				throw new Error( 'license' );
			}
			await session.update( await response.arrayBuffer() );
		};

		const onEncrypted = async ( event: Event ) => {
			const encrypted = event as MediaEncryptedEvent;
			if ( encrypted.initDataType !== 'skd' || ! encrypted.initData ) {
				return;
			}
			try {
				keysReady ??= attachKeys();
				await keysReady;
				const keys = video.mediaKeys;
				if ( ! keys || signal.aborted ) {
					return;
				}
				const session = keys.createSession();
				sessions.push( session );
				session.addEventListener(
					'message',
					( message ) =>
						void answer( session, message ).catch( () =>
							ctx.block( licenseMessage() )
						),
					{ signal }
				);
				session.addEventListener(
					'keystatuseschange',
					() =>
						session.keyStatuses.forEach( ( status ) => {
							if ( status === 'output-restricted' ) {
								ctx.block( hdcpMessage() );
							}
						} ),
					{ signal }
				);
				await session.generateRequest(
					encrypted.initDataType,
					encrypted.initData
				);
			} catch {
				keysReady = null;
				ctx.block( licenseMessage() );
			}
		};

		 
		const prepare = async () => {
			const env = {
				secure: window.isSecureContext,
				eme:
					typeof navigator.requestMediaKeySystemAccess === 'function',
				firefox: /firefox\//i.test( navigator.userAgent ),
			};
			if ( ! env.secure || ! env.eme ) {
				ctx.block( unsupportedMessage( env ) );
				return;
			}
			const mse = !! (
				( window as { MediaSource?: unknown } ).MediaSource ||
				( window as { ManagedMediaSource?: unknown } )
					.ManagedMediaSource
			);
			const native = video.canPlayType( HLS_TYPE ) !== '';
			const widevine =
				mse &&
				!! settings.hlsFull &&
				( await supports(
					'com.widevine.alpha',
					widevineConfig( drm.robustness )
				) );
			const fairplay =
				! widevine &&
				native &&
				( await supports( 'com.apple.fps', FAIRPLAY_CONFIG ) );
			const system = chooseSystem( widevine, fairplay );
			if ( ! system ) {
				ctx.block( unsupportedMessage( env ) );
				return;
			}
			const first = await fresh();
			if ( ! first ) {
				ctx.block(
					config.lockedMessage ||
						__(
							'The protected video could not be prepared: reload the page.',
							'blubiq'
						)
				);
				return;
			}
			if ( system === 'widevine' ) {
				
				const hardware =
					! drm.l3Height ||
					( await supports(
						'com.widevine.alpha',
						widevineConfig( 'HW_SECURE_ALL' )
					) );
				ctx.setEngine( {
					hlsBuild: settings.hlsFull,
					hlsConfig: {
						emeEnabled: true,
						drmSystems: {
							'com.widevine.alpha': {
								licenseUrl: first.widevine,
							},
						},
						drmSystemOptions: {
							videoRobustness:
								drm.robustness || 'SW_SECURE_CRYPTO',
							audioRobustness: 'SW_SECURE_CRYPTO',
						},
						
						licenseXhrSetup: async ( xhr: XMLHttpRequest ) => {
							const current = await fresh();
							xhr.open(
								'POST',
								current?.widevine ?? first.widevine,
								true
							);
						},
					},
					maxHeight: hardware ? 0 : drm.l3Height,
					explain: explainError,
				} );
				return;
			}
			
			try {
				const response = await fetch( first.fairplay.certificate );
				if ( ! response.ok ) {
					throw new Error( 'certificate' );
				}
				certificate = await response.arrayBuffer();
			} catch {
				ctx.block( licenseMessage() );
				return;
			}
			video.addEventListener( 'encrypted', onEncrypted, { signal } );
			ctx.setEngine( { prefer: 'native', explain: explainError } );
		};

		ctx.hold(
			prepare().catch( () =>
				ctx.block(
					__(
						'The protected video could not be prepared: reload the page.',
						'blubiq'
					)
				)
			)
		);

		return () => {
			sessions.forEach( ( session ) => {
				session.close().catch( () => {} );
			} );
		};
	};
}

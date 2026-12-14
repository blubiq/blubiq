







import { useState } from 'react';
import apiFetch from '@wordpress/api-fetch';
import { Button } from '@wordpress/components';
import { __, sprintf } from '../../i18n';
import { Card } from '../../pixels/admin/ui';
import { errorText } from './api';
import type { KeptProtections as Kept } from './kept';
import { adminKit } from './kit';
import type { Video } from './types';

export function KeptProtections( {
	video,
	kept,
	draft,
	onChange,
	onVideo,
	notify,
}: {
	video: Video;
	kept: Kept;
	 
	draft: Record< string, unknown >;
	onChange: ( name: string, value: unknown ) => void;
	onVideo: ( video: Video ) => void;
	notify: ( text: string, status?: 'success' | 'error' ) => void;
} ) {
	const [ busy, setBusy ] = useState( '' );
	const makePublic = 'access' in draft;
	const drmOff = 'drm' in draft;

	const revoke = async ( id: string ) => {
		const yes = await adminKit.confirm( {
			title: __( 'Revoke the link?', 'blubiq' ),
			text: __(
				'Whoever has it no longer sees the video, even if they are watching it: it stops at the next chunk to load.',
				'blubiq'
			),
			confirmLabel: __( 'Revoke the link', 'blubiq' ),
			cancelLabel: __( 'Back', 'blubiq' ),
			tone: 'danger',
		} );
		if ( ! yes ) {
			return;
		}
		setBusy( id );
		try {
			onVideo(
				await apiFetch< Video >( {
					path: `/bqvideo/v1/videos/${ video.id }/shares/${ id }`,
					method: 'DELETE',
				} )
			);
			notify( __( 'Link revoked.', 'blubiq' ) );
		} catch ( reason ) {
			notify(
				errorText(
					reason,
					__( 'The link was not revoked.', 'blubiq' )
				),
				'error'
			);
		} finally {
			setBusy( '' );
		}
	};

	return (
		<Card
			title={ __( 'Video protections', 'blubiq' ) }
			sub={ __(
				'Protections set with bqVideo Pro stay and apply even without the Pro level. Here you can only remove them; to add new ones you need bqVideo Pro.',
				'blubiq'
			) }
		>
			<ul className="bqvideo-kept">
				{ kept.restricted && (
					<li className="bqvideo-kept__row">
						<span>
							{ makePublic
								? __(
										'The video will be public after “Save”.',
										'blubiq'
									)
								: __(
										'The video is private: only people with the chosen permissions can see it.',
										'blubiq'
									) }
						</span>
						<Button
							variant="secondary"
							onClick={ () =>
								onChange(
									'access',
									makePublic ? undefined : {}
								)
							}
						>
							{ makePublic
								? __( 'Keep private', 'blubiq' )
								: __( 'Make public', 'blubiq' ) }
						</Button>
					</li>
				) }
				{ kept.drm && (
					<li className="bqvideo-kept__row">
						<span>
							{ drmOff
								? __(
										'DRM will turn off after “Save”.',
										'blubiq'
									)
								: __(
										'The video is protected with DRM.',
										'blubiq'
									) }
						</span>
						<Button
							variant="secondary"
							onClick={ () =>
								onChange( 'drm', drmOff ? undefined : false )
							}
						>
							{ drmOff
								? __( 'Keep on', 'blubiq' )
								: __( 'Turn off DRM', 'blubiq' ) }
						</Button>
					</li>
				) }
				{ kept.shares.map( ( link ) => (
					<li key={ link.id } className="bqvideo-kept__row">
						<span>
							{ link.expiresText
								? sprintf(
										/* translators: %s: Expiry date. */
										__(
											'Shared link, valid until %s.',
											'blubiq'
										),
										link.expiresText
									)
								: __( 'Shared link.', 'blubiq' ) }
						</span>
						<Button
							variant="primary"
							isDestructive
							isBusy={ busy === link.id }
							disabled={ '' !== busy }
							accessibleWhenDisabled
							onClick={ () => void revoke( link.id ) }
						>
							{ __( 'Revoke', 'blubiq' ) }
						</Button>
					</li>
				) ) }
			</ul>
		</Card>
	);
}

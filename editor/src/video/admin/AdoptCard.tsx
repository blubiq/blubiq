





import { useEffect, useRef, useState } from 'react';
import { Button } from '@wordpress/components';
import { __, _n, sprintf, _x } from '../../i18n';
import { Collapse } from '../../ui/Collapse';
import { Card } from '../../pixels/admin/ui';
import { errorText, videoApi } from './api';
import { Notice } from './Notice';
import type { AdoptSummary } from './types';
import { uiLocale } from '../../ui/locale';

export function AdoptCard() {
	const [ summary, setSummary ] = useState< AdoptSummary | null >( null );
	const [ running, setRunning ] = useState( false );
	const [ moved, setMoved ] = useState< number | null >( null );
	const [ error, setError ] = useState( '' );
	const stop = useRef( false );

	useEffect( () => {
		videoApi
			.adoptable()
			.then( setSummary )
			.catch( () => setSummary( null ) );
	}, [] );

	const run = async () => {
		stop.current = false;
		setRunning( true );
		setError( '' );
		let count = 0;
		setMoved( 0 );
		try {
			let start = true;
			let left = 1;
			while ( left > 0 && ! stop.current ) {
				const page = await videoApi.adopt( start );
				start = false;
				count += page.moved;
				left = page.left;
				setMoved( count );
				setSummary( page );
			}
		} catch ( failure ) {
			setError(
				errorText(
					failure,
					__( 'The check failed: try again.', 'blubiq' )
				)
			);
		} finally {
			setRunning( false );
		}
	};

	if ( ! summary || ( 0 === summary.videos && null === moved ) ) {
		return null;
	}

	return (
		<Card
			title={ __( 'Videos from the bqVideo service', 'blubiq' ) }
			sub={ sprintf(
				/* translators: %s: Number of videos. */
				_n(
					'%s video is still on the bqVideo service.',
					'%s videos are still on the bqVideo service.',
					summary.videos,
					'blubiq'
				),
				summary.videos.toLocaleString( uiLocale() )
			) }
		>
			<p className="bqvideo-usage__note">
				{ __(
					'If you copied them to the AWS bucket with “Export files” (Usage tab, with the service still connected), bqVideo checks that every video is there and delivers it from CloudFront, with the same key, the same subtitles and the same statistics. With Bunny Stream or Cloudflare Stream the videos must be uploaded again.',
					'blubiq'
				) }
			</p>
			<Collapse open={ ! summary.available }>
				<Notice>
					{ __(
						'Save the AWS connection, with the bucket and keys, then come back here.',
						'blubiq'
					) }
				</Notice>
			</Collapse>
			<div className="bqvideo-usage__choice">
				<Button
					variant="primary"
					isBusy={ running }
					disabled={ running || ! summary.available }
					onClick={ () => void run() }
				>
					{ null === moved
						? __( 'Check the bucket', 'blubiq' )
						: __( 'Check again', 'blubiq' ) }
				</Button>
				{ running && (
					<Button
						variant="secondary"
						onClick={ () => {
							stop.current = true;
						} }
					>
						{ _x( 'Stop', 'verb, abort a running job', 'blubiq' ) }
					</Button>
				) }
			</div>
			<Collapse open={ null !== moved }>
				<p className="bqvideo-usage__note" aria-live="polite">
					{ null !== moved &&
						sprintf(
							/* translators: 1: Videos passed to AWS, 2: Videos not found in the bucket. */
							__(
								'Moved to AWS: %1$s. Not found in the bucket: %2$s.',
								'blubiq'
							),
							moved.toLocaleString( uiLocale() ),
							summary.missing.toLocaleString( uiLocale() )
						) }
				</p>
			</Collapse>
			<Collapse open={ !! error }>
				<Notice tone="error">{ error }</Notice>
			</Collapse>
		</Card>
	);
}

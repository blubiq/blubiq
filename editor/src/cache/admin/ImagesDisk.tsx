





import { useCallback, useEffect, useState } from 'react';
import { Button } from '@wordpress/components';
import { __, sprintf } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { Card, errorText } from '../../pixels/admin/ui';
import { imagesApi } from './api';
import { ago, ask, bytes, number } from './common';
import { useNotify } from './ui';
import type { DiskReport, DiskTotal } from './types';
import { Skeleton } from '../../ui/Loader';






const files = ( total: DiskTotal ): string =>
	sprintf(
		/* translators: %s: Number of files. */
		__( '%s file', 'blubiq' ),
		number( total.count )
	);

export function DiskCard( {
	cached,
	paused,
}: {
	 
	cached: DiskReport | null;
	 
	paused: boolean;
} ) {
	const notify = useNotify();
	const [ disk, setDisk ] = useState< DiskReport | null >( cached );
	const [ busy, setBusy ] = useState< '' | 'scan' | 'free' | 'backups' >(
		''
	);
	const [ error, setError ] = useState( '' );

	const scan = useCallback( () => {
		setBusy( 'scan' );
		setError( '' );
		imagesApi
			.disk()
			.then( setDisk )
			.catch( ( reason ) => setError( errorText( reason ) ) )
			.finally( () => setBusy( '' ) );
	}, [] );

	
	useEffect( () => {
		if ( cached ) {
			setDisk( cached );
		} else if ( ! paused ) {
			scan();
		}
	}, [ cached, paused, scan ] );

	const clean = async ( what: 'free' | 'backups' ) => {
		if (
			'backups' === what &&
			! ( await ask(
				__(
					'Remove all saved originals? Afterwards you won’t be able to put the originals back: “Restore” will only remove the copies and the images will stay compressed.',
					'blubiq'
				),
				{
					confirmLabel: __( 'Remove the originals', 'blubiq' ),
					tone: 'danger',
				}
			) )
		) {
			return;
		}
		setBusy( what );
		imagesApi
			.diskClean( what )
			.then( ( result ) => {
				setDisk( result.disk );
				notify(
					result.removed
						? sprintf(
								/* translators: 1: Files, 2: Space freed. */
								__(
									'%1$s files removed: %2$s freed.',
									'blubiq'
								),
								number( result.removed ),
								bytes( result.freed )
							)
						: __( 'Nothing to remove.', 'blubiq' )
				);
			} )
			.catch( ( reason ) => notify( errorText( reason ), 'error' ) )
			.finally( () => setBusy( '' ) );
	};

	return (
		<Card
			title={ __( 'Disk space', 'blubiq' ) }
			sub={ __(
				'WebP and AVIF copies sit next to the images, originals in wp-content/blubiq-originals. They are not cache: “Purge all cache” and database cleanup don’t touch them, because rebuilding them takes time. Here you see how much they take and remove those no longer needed. Only files made by blubiq are touched: those of other plugins stay.',
				'blubiq'
			) }
		>
			{ error && <p className="zz-px-error">{ error }</p> }
			{ ! disk && ! error && (
				<Skeleton
					shape="tiles"
					count={ 4 }
					label={
						paused
							? __(
									'I’ll count the space once optimization is done.',
									'blubiq'
								)
							: __( 'Counting copies and originals…', 'blubiq' )
					}
				/>
			) }
			{ disk && (
				<>
					<div className="zz-cache-kpis">
						<div>
							<span>{ __( 'WebP copies', 'blubiq' ) }</span>
							<strong>{ bytes( disk.webp.bytes ) }</strong>
							<em>{ files( disk.webp ) }</em>
						</div>
						<div>
							<span>{ __( 'AVIF copies', 'blubiq' ) }</span>
							<strong>{ bytes( disk.avif.bytes ) }</strong>
							<em>{ files( disk.avif ) }</em>
						</div>
						<div>
							<span>{ __( 'Saved originals', 'blubiq' ) }</span>
							<strong>{ bytes( disk.backups.bytes ) }</strong>
							<em>{ files( disk.backups ) }</em>
						</div>
						<div>
							<span>{ __( 'No longer needed', 'blubiq' ) }</span>
							<strong>{ bytes( disk.free.bytes ) }</strong>
							<em>{ files( disk.free ) }</em>
						</div>
					</div>
					<p className="zz-px-muted">
						{ sprintf(
							/* translators: 1: When, 2: Total space. */
							__(
								'Counted %1$s: %2$s in total. “No longer needed”: copies of a format you no longer use (for example AVIF after switching to WebP) and copies and originals of deleted images.',
								'blubiq'
							),
							ago( disk.time ),
							bytes( disk.total )
						) }
					</p>
				</>
			) }
			<div className="zz-px-actions">
				<Button
					variant="primary"
					isBusy={ busy === 'free' }
					disabled={ !! busy || paused || ! disk?.free.count }
					onClick={ () => clean( 'free' ) }
				>
					<Icon name="trash" size={ 16 } />
					{ sprintf(
						/* translators: %s: Space. */
						__( 'Remove unneeded files (%s)', 'blubiq' ),
						bytes( disk?.free.bytes ?? 0 )
					) }
				</Button>
				<Button
					variant="tertiary"
					isDestructive
					isBusy={ busy === 'backups' }
					disabled={ !! busy || paused || ! disk?.backups.count }
					onClick={ () => clean( 'backups' ) }
				>
					{ sprintf(
						/* translators: %s: Space. */
						__( 'Remove saved originals (%s)', 'blubiq' ),
						bytes( disk?.backups.bytes ?? 0 )
					) }
				</Button>
				<Button
					variant="tertiary"
					isBusy={ busy === 'scan' }
					disabled={ !! busy || paused }
					onClick={ scan }
				>
					{ __( 'Count again', 'blubiq' ) }
				</Button>
			</div>
			<p className="zz-px-muted">
				{ __(
					'Without the originals, “Restore” only removes the copies and the image stays compressed. To stop saving them, turn off “Keep originals”. Automatic database cleanup can remove unneeded files on its own (Database › Automatic cleanup).',
					'blubiq'
				) }
			</p>
		</Card>
	);
}

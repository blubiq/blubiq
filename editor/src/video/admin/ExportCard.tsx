











import { useEffect, useRef, useState } from 'react';
import { Button } from '@wordpress/components';
import { __, sprintf, _x } from '../../i18n';
import { Collapse } from '../../ui/Collapse';
import { CopyBlock } from '../../ui/CopyBlock';
import { Card } from '../../pixels/admin/ui';
import { errorText, videoApi } from './api';
import { EXPORT_FILE, exportLines } from './exportList';
import { Notice } from './Notice';
import { uiLocale } from '../../ui/locale';

const number = new Intl.NumberFormat( uiLocale(), {
	maximumFractionDigits: 1,
} );

 
const BASH = `while IFS=$'\\t' read -r key url; do rclone copyurl "$url" "mio-remote:mio-bucket/$key"; done < ${ EXPORT_FILE }`;
const POWERSHELL = `Get-Content ${ EXPORT_FILE } | ForEach-Object { $key, $url = $_ -split "\`t"; rclone copyurl $url "mio-remote:mio-bucket/$key" }`;

interface Progress {
	files: number;
	bytes: number;
	skipped: number;
}

export function ExportCard( { suspended }: { suspended: boolean } ) {
	const [ running, setRunning ] = useState( false );
	const [ progress, setProgress ] = useState< Progress | null >( null );
	const [ link, setLink ] = useState( '' );
	const [ error, setError ] = useState( '' );
	const stop = useRef( false );

	
	useEffect(
		() => () => {
			if ( link ) {
				URL.revokeObjectURL( link );
			}
		},
		[ link ]
	);

	const save = ( url: string ) => {
		const anchor = document.createElement( 'a' );
		anchor.href = url;
		anchor.download = EXPORT_FILE;
		document.body.appendChild( anchor );
		anchor.click();
		anchor.remove();
	};

	const run = async () => {
		stop.current = false;
		setRunning( true );
		setError( '' );
		setLink( '' );
		const lines: string[] = [];
		const count: Progress = { files: 0, bytes: 0, skipped: 0 };
		setProgress( { ...count } );
		let cursor = '';
		try {
			do {
				const page = await videoApi.serviceExport( cursor );
				lines.push( ...exportLines( page.files ) );
				count.files += page.files.length;
				count.bytes += page.files.reduce(
					( sum, file ) => sum + file.size,
					0
				);
				count.skipped += page.skipped;
				setProgress( { ...count } );
				cursor = page.cursor;
			} while ( cursor && ! stop.current );
			if ( stop.current ) {
				return;
			}
			const url = URL.createObjectURL(
				new Blob( [ lines.join( '\n' ) + '\n' ], {
					type: 'text/tab-separated-values',
				} )
			);
			setLink( url );
			save( url );
		} catch ( failure ) {
			setError(
				errorText(
					failure,
					__( 'The file list did not arrive: try again.', 'blubiq' )
				)
			);
		} finally {
			setRunning( false );
		}
	};

	return (
		<Card
			title={ __( 'Export files', 'blubiq' ) }
			sub={ __(
				'To copy videos, qualities, covers and subtitles to your R2 or S3, in the bqvideo/ folder as bqVideo uses it with AWS.',
				'blubiq'
			) }
		>
			<Collapse open={ suspended }>
				<Notice>
					{ __(
						'The license is suspended: export the files before day 60, then the service deletes them.',
						'blubiq'
					) }
				</Notice>
			</Collapse>
			<p className="bqvideo-usage__note">
				{ __(
					'You download a list with a link for each file, valid for 6 hours: start the copy right away, and if the links expire prepare a new list. Files go from the service to your bucket without passing through the site.',
					'blubiq'
				) }
			</p>
			<div className="bqvideo-usage__choice">
				<Button
					variant="primary"
					isBusy={ running }
					disabled={ running }
					onClick={ () => void run() }
				>
					{ __( 'Prepare the list', 'blubiq' ) }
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
				{ link && ! running && (
					<Button variant="secondary" onClick={ () => save( link ) }>
						{ __( 'Download again', 'blubiq' ) }
					</Button>
				) }
			</div>
			<Collapse open={ !! progress }>
				<p className="bqvideo-usage__note" aria-live="polite">
					{ progress &&
						sprintf(
							/* translators: 1: Number of files, 2: Gigabytes. */
							__( '%1$s files, %2$s GB', 'blubiq' ),
							number.format( progress.files ),
							number.format( progress.bytes / 1e9 )
						) }
					{ progress &&
						progress.skipped > 0 &&
						' ' +
							sprintf(
								/* translators: %s: Number of files. */
								__(
									'(%s files not signed by the service: try again later for those).',
									'blubiq'
								),
								number.format( progress.skipped )
							) }
				</p>
			</Collapse>
			<Collapse open={ !! error }>
				<Notice tone="error">{ error }</Notice>
			</Collapse>
			<p className="bqvideo-usage__note">
				{ __(
					'Then, in the file’s folder, with rclone (rclone.org) and a remote configured with rclone config for your bucket: replace my-remote and my-bucket with yours. If you later switch to AWS with the same bucket, in Connection the videos are picked up from there.',
					'blubiq'
				) }
			</p>
			<CopyBlock
				label={ __( 'macOS and Linux', 'blubiq' ) }
				text={ BASH }
			/>
			<CopyBlock
				label={ __( 'Windows (PowerShell)', 'blubiq' ) }
				text={ POWERSHELL }
			/>
		</Card>
	);
}

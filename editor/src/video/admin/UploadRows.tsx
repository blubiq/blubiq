





import { useEffect, useRef, useState } from 'react';
import { Button } from '@wordpress/components';
import { __, sprintf, _x } from '../../i18n';
import { Pause } from 'lucide-static';
import { TruncatedText } from '../../ui/CardHead';
import { Collapse } from '../../ui/Collapse';
import { Icon } from '../../ui/Icon';
import { zzConfirm } from '../../ui/confirm';
import { errorText } from './api';
import { formatMegabytes, formatRemaining, formatSpeed } from './format';
import { isOpen, type UploadEntry, type Uploads } from './useUploads';







function PauseIcon( { size }: { size: number } ) {
	return (
		<span
			className="zz-icon"
			style={ { '--zz-icon-size': `${ size }px` } as React.CSSProperties }
			aria-hidden="true"
			
			dangerouslySetInnerHTML={ { __html: Pause } }
		/>
	);
}








export async function confirmCancel(
	name: string,
	cancel: () => Promise< unknown >
): Promise< boolean > {
	const yes = await zzConfirm( {
		title: sprintf(
			/* translators: %s: File name. */
			__( 'Cancel the upload of “%s”?', 'blubiq' ),
			name
		),
		text: __(
			'The parts already uploaded are deleted from storage and the video is removed from the library.',
			'blubiq'
		),
		confirmLabel: __( 'Cancel the upload', 'blubiq' ),
		cancelLabel: __( 'Back', 'blubiq' ),
		tone: 'danger',
	} );
	if ( yes ) {
		await cancel();
	}
	return yes;
}

export function UploadRows( {
	uploads,
	notify,
	onConnect,
	onCanceled,
}: {
	uploads: Uploads;
	notify: ( text: string, status?: 'success' | 'error' ) => void;
	 
	onConnect: () => void;
	 
	onCanceled: () => void;
} ) {
	if ( 0 === uploads.entries.length ) {
		return null;
	}
	return (
		<section
			className="bqvideo-uploads"
			aria-label={ __( 'Uploads', 'blubiq' ) }
		>
			{ uploads.entries.map( ( entry ) => (
				<UploadRow
					key={ entry.id }
					entry={ entry }
					notify={ notify }
					onConnect={ onConnect }
					onCanceled={ onCanceled }
					onExited={ () => uploads.remove( entry.id ) }
				/>
			) ) }
		</section>
	);
}











function UploadRow( {
	entry,
	notify,
	onConnect,
	onCanceled,
	onExited,
}: {
	entry: UploadEntry;
	notify: ( text: string, status?: 'success' | 'error' ) => void;
	onConnect: () => void;
	onCanceled: () => void;
	onExited: () => void;
} ) {
	const { snapshot, uploader } = entry;
	const open = isOpen( snapshot );
	
	const [ shown, setShown ] = useState( false );
	useEffect( () => setShown( open ), [ open ] );
	const [ canceling, setCanceling ] = useState( false );
	
	const lastError = useRef( { text: '', cors: false } );
	if ( snapshot.error ) {
		lastError.current = { text: snapshot.error, cors: snapshot.cors };
	}

	const fraction = snapshot.size
		? Math.min( 1, snapshot.loaded / snapshot.size )
		: 1;
	const percent = Math.floor( fraction * 100 );
	const amount = sprintf(
		/* translators: 1: MB uploaded, 2: File MB. */
		__( '%1$s of %2$s', 'blubiq' ),
		formatMegabytes( snapshot.loaded ),
		formatMegabytes( snapshot.size )
	);
	let meta: string[];
	switch ( snapshot.status ) {
		case 'preparing':
			meta = [ __( 'Preparing the upload…', 'blubiq' ) ];
			break;
		case 'uploading':
			meta = [ amount ];
			if ( snapshot.speed > 0 ) {
				meta.push( formatSpeed( snapshot.speed ) );
			}
			if ( null !== snapshot.remaining ) {
				meta.push( formatRemaining( snapshot.remaining ) );
			}
			break;
		case 'paused':
			meta = [ amount, __( 'Paused', 'blubiq' ) ];
			break;
		case 'completing':
			meta = [ __( 'Finishing the upload…', 'blubiq' ) ];
			break;
		case 'error':
			meta = [ amount, __( 'Still', 'blubiq' ) ];
			break;
		default:
			meta = [
				_x(
					'Uploaded',
					'masculine, file or video row status',
					'blubiq'
				),
			];
	}

	const cancel = async () => {
		setCanceling( true );
		try {
			if (
				await confirmCancel( snapshot.name, () => uploader.cancel() )
			) {
				notify( __( 'Upload canceled.', 'blubiq' ) );
				onCanceled();
			}
		} catch ( error ) {
			notify(
				errorText(
					error,
					__( 'The upload was not canceled.', 'blubiq' )
				),
				'error'
			);
		} finally {
			setCanceling( false );
		}
	};

	const running =
		'preparing' === snapshot.status || 'uploading' === snapshot.status;
	return (
		<Collapse open={ shown } onExited={ onExited }>
			<div className={ `bqvideo-upload is-${ snapshot.status }` }>
				<div className="bqvideo-upload__head">
					<span className="bqvideo-upload__icon">
						<Icon name="upload" size={ 18 } />
					</span>
					<strong className="bqvideo-upload__name">
						<TruncatedText text={ snapshot.name } />
					</strong>
					{ open && 'completing' !== snapshot.status && (
						<div className="bqvideo-upload__actions">
							{ running && (
								<Button
									variant="secondary"
									size="compact"
									onClick={ () => uploader.pause() }
								>
									<PauseIcon size={ 16 } />
									{ __( 'Pause', 'blubiq' ) }
								</Button>
							) }
							{ 'paused' === snapshot.status && (
								<Button
									variant="secondary"
									size="compact"
									onClick={ () => uploader.resume() }
									icon={ <Icon name="play" /> }
								>
									{ __( 'Resume', 'blubiq' ) }
								</Button>
							) }
							{ 'error' === snapshot.status && (
								<Button
									variant="secondary"
									size="compact"
									onClick={ () => uploader.resume() }
									icon={ <Icon name="refresh" /> }
								>
									{ __( 'Try again', 'blubiq' ) }
								</Button>
							) }
							<Button
								variant="primary"
								size="compact"
								isDestructive
								isBusy={ canceling }
								disabled={ canceling }
								onClick={ () => void cancel() }
								icon={ <Icon name="x" /> }
							>
								{ __( 'Cancel', 'blubiq' ) }
							</Button>
						</div>
					) }
				</div>
				<div className="bqvideo-upload__progress">
					<div
						className="bqvideo-upload__bar"
						role="progressbar"
						aria-valuemin={ 0 }
						aria-valuemax={ 100 }
						aria-valuenow={ percent }
						aria-label={ sprintf(
							/* translators: %s: File name. */
							__( 'Uploading “%s”', 'blubiq' ),
							snapshot.name
						) }
					>
						<span
							className="bqvideo-upload__fill"
							style={ { transform: `scaleX(${ fraction })` } }
						/>
					</div>
					<span className="bqvideo-upload__percent">
						{ percent }%
					</span>
				</div>
				<p className="bqvideo-upload__meta">{ meta.join( ' · ' ) }</p>
				<Collapse
					open={ 'error' === snapshot.status && !! snapshot.error }
				>
					<div className="bqvideo-upload__error" role="alert">
						<Icon name="triangle-alert" size={ 18 } />
						<p>{ lastError.current.text }</p>
						{ lastError.current.cors && (
							<Button variant="secondary" onClick={ onConnect }>
								{ __( 'Prepare the bucket', 'blubiq' ) }
							</Button>
						) }
					</div>
				</Collapse>
			</div>
		</Collapse>
	);
}

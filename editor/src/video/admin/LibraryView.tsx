








import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '@wordpress/components';
import { __, _n, sprintf, _x } from '../../i18n';
import { TruncatedText } from '../../ui/CardHead';
import { FilterBar } from '../../ui/FilterBar';
import { Icon } from '../../ui/Icon';
import { LoadingFrame, Skeleton } from '../../ui/Loader';
import { Tooltip } from '../../ui/Tooltip';
import { zzConfirm } from '../../ui/confirm';
import { Card, Pill } from '../../pixels/admin/ui';
import { errorText, videoApi } from './api';
import { EmptyState } from './EmptyState';
import { ALL, statusFilters, withoutOne } from './filters';
import {
	formatDuration,
	formatGigabytes,
	formatMegabytes,
	statusTone,
} from './format';
import type { Video, VideosResponse } from './types';
import { httpStatus, uploadApi } from './upload/api';
import { isVideoFile, VIDEO_ACCEPT } from './upload/files';
import { forgetVideo } from './upload/resume';
import { confirmCancel, UploadRows } from './UploadRows';
import { VideoModal } from './VideoModal';
import { isOpen, type Uploads } from './useUploads';

 
const PER_PAGE = 24;

 
const SEARCH_DELAY = 300;

 
const POLL_EVERY = 10000;






const draggingFiles = ( transfer: DataTransfer | null ) =>
	!! transfer && Array.from( transfer.types ).includes( 'Files' );

export function LibraryView( {
	hasProvider,
	onConnect,
	uploads,
	refresh,
	notify,
}: {
	 
	hasProvider: boolean;
	 
	onConnect: () => void;
	uploads: Uploads;
	 
	refresh: number;
	notify: ( text: string, status?: 'success' | 'error' ) => void;
} ) {
	const [ search, setSearch ] = useState( '' );
	const [ query, setQuery ] = useState( '' );
	
	const [ status, setStatus ] = useState( '' );
	const [ page, setPage ] = useState( 1 );
	const [ data, setData ] = useState< VideosResponse | null >( null );
	const [ loading, setLoading ] = useState( true );
	const [ error, setError ] = useState( '' );
	const [ attempt, setAttempt ] = useState( 0 );
	const [ dragging, setDragging ] = useState( false );
	const [ canceling, setCanceling ] = useState( 0 );
	const [ retrying, setRetrying ] = useState( 0 );
	const [ downloading, setDownloading ] = useState( 0 );
	const [ deleting, setDeleting ] = useState( 0 );
	const [ purging, setPurging ] = useState( false );
	const [ details, setDetails ] = useState< Video | null >( null );
	const depth = useRef( 0 );
	const picker = useRef< HTMLInputElement >( null );
	const resumePicker = useRef< HTMLInputElement >( null );
	const resumeTarget = useRef< Video | null >( null );
	const reload = () => setAttempt( ( value ) => value + 1 );
	
	const chooseStatus = ( key: string ) => {
		setStatus( ALL === key ? '' : key );
		setPage( 1 );
	};

	
	useEffect( () => {
		const timer = window.setTimeout( () => {
			setQuery( search.trim() );
			setPage( 1 );
		}, SEARCH_DELAY );
		return () => window.clearTimeout( timer );
	}, [ search ] );

	useEffect( () => {
		let live = true;
		setLoading( true );
		setError( '' );
		videoApi
			.videos( {
				page,
				perPage: PER_PAGE,
				search: query,
				status,
				counts: true,
			} )
			.then( ( next ) => {
				if ( live ) {
					setData( next );
				}
			} )
			.catch( ( reason ) => {
				if ( live ) {
					setError(
						errorText(
							reason,
							__( 'The videos did not load.', 'blubiq' )
						)
					);
				}
			} )
			.finally( () => {
				if ( live ) {
					setLoading( false );
				}
			} );
		return () => {
			live = false;
		};
	}, [ page, query, status, attempt, refresh ] );

	
	
	const working = !! data?.items.some(
		( video ) =>
			'queued' === video.status ||
			'transcoding' === video.status ||
			
			'preparing' === video.download?.file
	);
	
	const preparing = useRef< Set< number > >( new Set() );
	useEffect( () => {
		for ( const video of data?.items ?? [] ) {
			const file = video.download?.file;
			if ( 'preparing' === file ) {
				preparing.current.add( video.id );
			} else if ( preparing.current.has( video.id ) ) {
				preparing.current.delete( video.id );
				notify(
					'ready' === file
						? sprintf(
								/* translators: %s: Video title. */
								__(
									'The file for “%s” is ready: press Download.',
									'blubiq'
								),
								video.title
							)
						: video.download?.error ||
								__(
									'The downloadable file wasn’t prepared.',
									'blubiq'
								),
					'ready' === file ? 'success' : 'error'
				);
			}
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps -- Solo quando arrivano i dati nuovi.
	}, [ data ] );
	useEffect( () => {
		if ( ! working || error ) {
			return;
		}
		let live = true;
		let busy = false;
		const timer = window.setInterval( () => {
			
			if ( busy || document.hidden ) {
				return;
			}
			busy = true;
			videoApi
				.videos( {
					page,
					perPage: PER_PAGE,
					search: query,
					status,
					counts: true,
				} )
				.then( ( next ) => {
					if ( live ) {
						setData( next );
					}
				} )
				
				.catch( () => undefined )
				.finally( () => {
					busy = false;
				} );
		}, POLL_EVERY );
		return () => {
			live = false;
			window.clearInterval( timer );
		};
	}, [ working, error, page, query, status ] );

	
	useEffect( () => {
		const keep = ( event: DragEvent ) => {
			if ( draggingFiles( event.dataTransfer ) ) {
				event.preventDefault();
			}
		};
		window.addEventListener( 'dragover', keep );
		window.addEventListener( 'drop', keep );
		return () => {
			window.removeEventListener( 'dragover', keep );
			window.removeEventListener( 'drop', keep );
		};
	}, [] );

	




	const addFiles = ( files: File[] ) => {
		if ( 0 === files.length ) {
			return;
		}
		if ( ! hasProvider ) {
			notify( __( 'First choose where videos go.', 'blubiq' ), 'error' );
			onConnect();
			return;
		}
		const refused: string[] = [];
		const twice: string[] = [];
		files.forEach( ( file ) => {
			if ( ! isVideoFile( file ) ) {
				refused.push( file.name );
			} else if ( ! uploads.add( file ) ) {
				twice.push( file.name );
			}
		} );
		if ( refused.length ) {
			notify(
				sprintf(
					/* translators: %s: File names. */
					__( 'These files are not videos: %s.', 'blubiq' ),
					refused.join( ', ' )
				),
				'error'
			);
		} else if ( twice.length ) {
			notify(
				sprintf(
					/* translators: %s: File names. */
					__( 'Already uploading: %s.', 'blubiq' ),
					twice.join( ', ' )
				),
				'error'
			);
		}
	};

	const chooseFiles = () => {
		if ( hasProvider ) {
			picker.current?.click();
		} else {
			onConnect();
		}
	};

	




	const pickResume = ( video: Video ) => {
		resumeTarget.current = video;
		resumePicker.current?.click();
	};

	




	const resumeWith = ( file: File ) => {
		const video = resumeTarget.current;
		resumeTarget.current = null;
		if ( ! video ) {
			return;
		}
		const same =
			file.size === video.size &&
			( ! video.fileName || file.name === video.fileName );
		if ( ! same ) {
			notify(
				sprintf(
					/* translators: 1: File name, 2: Size in MB. */
					__(
						'This is not the video’s file: choose “%1$s” (%2$s).',
						'blubiq'
					),
					video.fileName || video.title,
					formatMegabytes( video.size )
				),
				'error'
			);
			return;
		}
		if ( ! uploads.add( file, video.id, video.provider ) ) {
			notify(
				sprintf(
					/* translators: %s: File name. */
					__( 'Already uploading: %s.', 'blubiq' ),
					file.name
				),
				'error'
			);
		}
	};

	




	const cancelVideo = async ( video: Video ) => {
		setCanceling( video.id );
		try {
			const canceled = await confirmCancel(
				video.fileName || video.title,
				async () => {
					try {
						await uploadApi.abort( video.id );
					} catch ( reason ) {
						
						if ( 404 !== httpStatus( reason ) ) {
							throw reason;
						}
					}
					forgetVideo( video.id );
				}
			);
			if ( canceled ) {
				notify( __( 'Upload canceled.', 'blubiq' ) );
				reload();
			}
		} catch ( reason ) {
			notify(
				errorText(
					reason,
					__( 'The upload was not canceled.', 'blubiq' )
				),
				'error'
			);
		} finally {
			setCanceling( 0 );
		}
	};

	





	const download = async ( video: Video ) => {
		setDownloading( video.id );
		try {
			const reply = await videoApi.download( video.id );
			if ( 'ready' === reply.state && reply.url ) {
				
				if ( reply.inline ) {
					window.open( reply.url, '_blank', 'noopener' );
				} else {
					window.location.assign( reply.url );
				}
				notify( __( 'The download started.', 'blubiq' ) );
			} else {
				notify(
					reply.message,
					'preparing' === reply.state ? 'success' : 'error'
				);
				if ( 'preparing' === reply.state ) {
					reload();
				}
			}
		} catch ( reason ) {
			notify(
				errorText(
					reason,
					__( 'The download did not start.', 'blubiq' )
				),
				'error'
			);
		} finally {
			setDownloading( 0 );
		}
	};

	




	const retry = async ( video: Video ) => {
		setRetrying( video.id );
		try {
			const next = await videoApi.transcode( video.id );
			setData( ( current ) =>
				current
					? {
							...current,
							items: current.items.map( ( item ) =>
								item.id === next.id ? next : item
							),
						}
					: current
			);
		} catch ( reason ) {
			notify(
				errorText(
					reason,
					__( 'Transcoding did not restart.', 'blubiq' )
				),
				'error'
			);
		} finally {
			setRetrying( 0 );
		}
	};

	




	const removeVideo = async ( video: Video ) => {
		const title = video.title || __( 'Untitled video', 'blubiq' );
		const yes = await zzConfirm( {
			title: sprintf(
				/* translators: %s: Video title. */
				__( 'Delete “%s”?', 'blubiq' ),
				title
			),
			text:
				'transcoding' === video.status
					? __(
							'The transcoding in progress stops. Everything already in storage is deleted, including the original. Pages that show the video will no longer see it.',
							'blubiq'
						)
					: __(
							'All qualities, the cover, thumbnails, subtitles and the original, if there, are deleted from storage. Pages that show the video will no longer see it.',
							'blubiq'
						),
			confirmLabel: __( 'Delete the video', 'blubiq' ),
			cancelLabel: __( 'Back', 'blubiq' ),
			tone: 'danger',
		} );
		if ( ! yes ) {
			return;
		}
		setDeleting( video.id );
		try {
			const result = await videoApi.remove( video.id );
			notify(
				result.message,
				'error' === result.storage ? 'error' : 'success'
			);
			const left = ( data?.items.length ?? 1 ) - 1;
			setData( ( current ) =>
				current
					? {
							...current,
							items: current.items.filter(
								( item ) => item.id !== video.id
							),
							total: Math.max( 0, current.total - 1 ),
							counts: withoutOne( current.counts, video.status ),
							purge: result.purge,
						}
					: current
			);
			
			if ( 0 === left && page > 1 ) {
				setPage( page - 1 );
			}
		} catch ( reason ) {
			notify(
				errorText(
					reason,
					__( 'The video wasn’t deleted.', 'blubiq' )
				),
				'error'
			);
		} finally {
			setDeleting( 0 );
		}
	};

	


	const retryPurge = async () => {
		setPurging( true );
		try {
			const purge = await videoApi.purge();
			setData( ( current ) =>
				current ? { ...current, purge } : current
			);
			if ( 0 === purge.count ) {
				notify( __( 'Files deleted from storage.', 'blubiq' ) );
			} else if ( purge.error ) {
				notify( purge.error, 'error' );
			}
		} catch ( reason ) {
			notify(
				errorText( reason, __( 'I could not retry.', 'blubiq' ) ),
				'error'
			);
		} finally {
			setPurging( false );
		}
	};

	
	const inRows = new Set(
		uploads.entries
			.filter( ( entry ) => isOpen( entry.snapshot ) )
			.map( ( entry ) => entry.snapshot.videoId )
	);
	const pages = data ? Math.max( 1, Math.ceil( data.total / PER_PAGE ) ) : 1;

	let body: React.ReactNode = null;
	if ( error ) {
		body = (
			<Card
				className="bqvideo-error"
				title={ __( 'The library did not load', 'blubiq' ) }
				sub={ error }
				actions={
					<Button
						variant="secondary"
						onClick={ reload }
						icon={ <Icon name="refresh" /> }
					>
						{ __( 'Try again', 'blubiq' ) }
					</Button>
				}
			/>
		);
	} else {
		body = (
			<LoadingFrame
				loading={ loading }
				ready={ !! data }
				skeleton={ <Skeleton shape="cards" count={ 6 } /> }
			>
				{ data && data.items.length > 0 && (
					<>
						<ul className="bqvideo-videos">
							{ data.items.map( ( video ) => (
								<VideoCard
									key={ video.id }
									video={ video }
									statuses={ data.statuses }
									retrying={ retrying === video.id }
									onRetry={ () => void retry( video ) }
									downloading={ downloading === video.id }
									onDownload={
										'ready' === video.status
											? () => void download( video )
											: undefined
									}
									deleting={ deleting === video.id }
									onDetails={
										'ready' === video.status ||
										'error' === video.status
											? () => setDetails( video )
											: undefined
									}
									onDelete={
										'uploading' === video.status
											? undefined
											: () => void removeVideo( video )
									}
									actions={
										'uploading' === video.status &&
										! inRows.has( video.id ) ? (
											<>
												<Button
													variant="secondary"
													size="compact"
													onClick={ () =>
														pickResume( video )
													}
													icon={
														<Icon name="upload" />
													}
												>
													{ __( 'Resume', 'blubiq' ) }
												</Button>
												<Button
													variant="primary"
													size="compact"
													isDestructive
													isBusy={
														canceling === video.id
													}
													disabled={
														canceling === video.id
													}
													onClick={ () =>
														void cancelVideo(
															video
														)
													}
												>
													{ __( 'Cancel', 'blubiq' ) }
												</Button>
											</>
										) : null
									}
								/>
							) ) }
						</ul>
						{ data.total > PER_PAGE && (
							<nav
								className="bqvideo-pages"
								aria-label={ __( 'Library pages', 'blubiq' ) }
							>
								<Button
									variant="secondary"
									disabled={ page <= 1 || loading }
									onClick={ () => setPage( page - 1 ) }
									icon={ <Icon name="chevron-left" /> }
								>
									{ __( 'Previous', 'blubiq' ) }
								</Button>
								<span className="zz-px-muted">
									{ sprintf(
										/* translators: 1: Page, 2: Total pages. */
										__( 'Page %1$d of %2$d', 'blubiq' ),
										page,
										pages
									) }
								</span>
								<Button
									variant="secondary"
									disabled={ page >= pages || loading }
									onClick={ () => setPage( page + 1 ) }
									icon={ <Icon name="chevron-right" /> }
									iconPosition="right"
								>
									{ _x(
										'Next',
										'feminine, library page',
										'blubiq'
									) }
								</Button>
							</nav>
						) }
					</>
				) }
				{ data && 0 === data.items.length && (
					<Empty
						query={ query }
						filtered={ '' !== status }
						onShowAll={ () => chooseStatus( ALL ) }
						hasProvider={ hasProvider }
						onConnect={ onConnect }
						onUpload={ chooseFiles }
					/>
				) }
			</LoadingFrame>
		);
	}

	return (
		<div
			className={ `zz-px-view bqvideo-library${
				dragging ? ' is-dragging' : ''
			}` }
			onDragEnter={ ( event ) => {
				if ( ! draggingFiles( event.dataTransfer ) ) {
					return;
				}
				event.preventDefault();
				depth.current++;
				setDragging( true );
			} }
			onDragOver={ ( event ) => {
				if ( ! draggingFiles( event.dataTransfer ) ) {
					return;
				}
				event.preventDefault();
				event.dataTransfer.dropEffect = 'copy';
			} }
			onDragLeave={ ( event ) => {
				if ( ! draggingFiles( event.dataTransfer ) ) {
					return;
				}
				depth.current = Math.max( 0, depth.current - 1 );
				if ( 0 === depth.current ) {
					setDragging( false );
				}
			} }
			onDrop={ ( event ) => {
				if ( ! draggingFiles( event.dataTransfer ) ) {
					return;
				}
				event.preventDefault();
				depth.current = 0;
				setDragging( false );
				addFiles( Array.from( event.dataTransfer.files ) );
			} }
		>
			<div className="bqvideo-library__bar">
				<FilterBar
					label={ __( 'Videos to show', 'blubiq' ) }
					items={ statusFilters(
						data?.statuses ?? {},
						data?.counts,
						status
					) }
					value={ status || ALL }
					onChange={ chooseStatus }
					search={ {
						label: __( 'Search videos', 'blubiq' ),
						placeholder: __( 'Search by title', 'blubiq' ),
						value: search,
						onChange: setSearch,
					} }
				/>
				<Button
					variant="primary"
					className="bqvideo-library__upload"
					onClick={ chooseFiles }
					icon={ <Icon name="upload" /> }
				>
					{ __( 'Upload videos', 'blubiq' ) }
				</Button>
				<input
					ref={ picker }
					type="file"
					className="bqvideo-file"
					accept={ VIDEO_ACCEPT }
					multiple
					tabIndex={ -1 }
					aria-hidden="true"
					onChange={ ( event ) => {
						const files = Array.from( event.target.files ?? [] );
						event.target.value = '';
						addFiles( files );
					} }
				/>
				<input
					ref={ resumePicker }
					type="file"
					className="bqvideo-file"
					accept={ VIDEO_ACCEPT }
					tabIndex={ -1 }
					aria-hidden="true"
					onChange={ ( event ) => {
						const file = event.target.files?.[ 0 ];
						event.target.value = '';
						if ( file ) {
							resumeWith( file );
						}
					} }
				/>
			</div>
			{ data && data.purge.count > 0 && '' !== data.purge.error && (
				<Card
					className="bqvideo-error"
					title={ __(
						'Deleted video files still in storage',
						'blubiq'
					) }
					sub={ sprintf(
						/* translators: 1: Number of videos, 2: Storage error. */
						_n(
							'The files of %1$d deleted video were not removed: %2$s bqVideo retries on its own every hour.',
							'The files of %1$d deleted videos were not removed: %2$s bqVideo retries on its own every hour.',
							data.purge.count,
							'blubiq'
						),
						data.purge.count,
						data.purge.error
					) }
					actions={
						<Button
							variant="secondary"
							isBusy={ purging }
							disabled={ purging }
							onClick={ () => void retryPurge() }
							icon={ <Icon name="refresh" /> }
						>
							{ __( 'Retry now', 'blubiq' ) }
						</Button>
					}
				/>
			) }
			<UploadRows
				uploads={ uploads }
				notify={ notify }
				onConnect={ onConnect }
				onCanceled={ reload }
			/>
			{ body }
			{ details && (
				<VideoModal
					video={ details }
					notify={ notify }
					onClose={ () => setDetails( null ) }
					onRetry={
						'error' === details.status
							? () => {
									setDetails( null );
									void retry( details );
								}
							: undefined
					}
					onSaved={ ( next ) =>
						setData( ( current ) =>
							current
								? {
										...current,
										items: current.items.map( ( item ) =>
											item.id === next.id ? next : item
										),
									}
								: current
						)
					}
				/>
			) }
			{   }
			<div className="bqvideo-drop" aria-hidden="true">
				<span className="bqvideo-drop__icon">
					<Icon name="upload" size={ 28 } />
				</span>
				<strong>
					{ hasProvider
						? __( 'Drop the videos to upload here', 'blubiq' )
						: __( 'First choose where videos go', 'blubiq' ) }
				</strong>
			</div>
		</div>
	);
}


















function VideoCard( {
	video,
	statuses,
	actions,
	retrying,
	onRetry,
	deleting,
	onDelete,
	onDetails,
	downloading = false,
	onDownload,
}: {
	video: Video;
	statuses: Record< string, string >;
	actions?: React.ReactNode;
	retrying: boolean;
	onRetry: () => void;
	deleting: boolean;
	onDelete?: () => void;
	onDetails?: () => void;
	downloading?: boolean;
	onDownload?: () => void;
} ) {
	const preparingFile = 'preparing' === video.download?.file;
	const title = video.title || __( 'Untitled video', 'blubiq' );
	const waiting = 'queued' === video.status || 'transcoding' === video.status;
	return (
		<li className={ `bqvideo-video is-${ video.status }` }>
			<div className="bqvideo-video__cover">
				{ video.poster ? (
					<img src={ video.poster } alt="" loading="lazy" />
				) : (
					<Icon name="play" size={ 28 } />
				) }
			</div>
			<div className="bqvideo-video__body">
				<h3 className="bqvideo-video__title">
					<TruncatedText text={ title } />
				</h3>
				<div className="bqvideo-video__meta">
					{   }
					{ ! video.badges?.some( ( badge ) => badge.status ) && (
						<Pill tone={ statusTone( video.status ) }>
							{ statuses[ video.status ] ?? video.status }
						</Pill>
					) }
					{   }
					{ video.restricted && (
						<Pill tone="warn">
							{ _x(
								'Private',
								'masculine, library item',
								'blubiq'
							) }
						</Pill>
					) }
					{   }
					{ ( video.badges ?? [] ).map( ( badge ) => (
						<Pill key={ badge.label } tone={ badge.tone }>
							{ badge.label }
						</Pill>
					) ) }
					{ ! waiting && video.duration > 0 && (
						<span>
							<span className="screen-reader-text">
								{ __( 'Duration:', 'blubiq' ) }{ ' ' }
							</span>
							{ formatDuration( video.duration ) }
						</span>
					) }
					{ video.size > 0 && (
						<span>
							<span className="screen-reader-text">
								{ __( 'Size:', 'blubiq' ) }{ ' ' }
							</span>
							{ formatGigabytes( video.size ) }
						</span>
					) }
				</div>
				{ 'queued' === video.status && (
					<p className="bqvideo-video__note">
						{ __( 'Queued for transcoding', 'blubiq' ) }
					</p>
				) }
				{ 'transcoding' === video.status && (
					<TranscodeProgress
						progress={ video.progress }
						title={ title }
					/>
				) }
				{ 'ready' === video.status && video.qualities.length > 0 && (
					<Qualities qualities={ video.qualities } />
				) }
				{ 'ready' === video.status && preparingFile && (
					<p className="bqvideo-video__note">
						{ __( 'Preparing the file to download…', 'blubiq' ) }
					</p>
				) }
				{ 'error' === video.status && (
					<ErrorText
						text={
							video.error || __( 'Transcoding failed.', 'blubiq' )
						}
					/>
				) }
				{ ( actions || onDelete || onDetails ) && (
					<div className="bqvideo-video__actions">
						<div className="bqvideo-video__main-actions">
							{ actions }
							{ onDetails && (
								<Button
									variant="secondary"
									size="compact"
									onClick={ onDetails }
									icon={ <Icon name="play" /> }
								>
									{ __( 'Details', 'blubiq' ) }
								</Button>
							) }
							{ onDownload && (
								<DownloadButton
									video={ video }
									busy={ downloading || preparingFile }
									onDownload={ onDownload }
								/>
							) }
							{   }
							{ ( 'error' === video.status ||
								'queued' === video.status ) && (
								<Button
									variant="secondary"
									size="compact"
									isBusy={ retrying }
									disabled={ retrying || deleting }
									onClick={ onRetry }
									icon={ <Icon name="refresh" /> }
								>
									{ __( 'Try again', 'blubiq' ) }
								</Button>
							) }
						</div>
						{ onDelete && (
							<Tooltip text={ __( 'Delete', 'blubiq' ) }>
								<Button
									variant="primary"
									size="compact"
									isDestructive
									className="bqvideo-video__delete"
									isBusy={ deleting }
									disabled={ deleting || retrying }
									onClick={ onDelete }
									icon={ <Icon name="trash" /> }
									label={ sprintf(
										/* translators: %s: Video title. */
										__( 'Delete “%s”', 'blubiq' ),
										title
									) }
									showTooltip={ false }
								/>
							</Tooltip>
						) }
					</div>
				) }
			</div>
		</li>
	);
}











function DownloadButton( {
	video,
	busy,
	onDownload,
}: {
	video: Video;
	busy: boolean;
	onDownload: () => void;
} ) {
	const supported = video.download?.supported !== false;
	const button = (
		<Button
			variant="secondary"
			size="compact"
			isBusy={ busy }
			disabled={ busy || ! supported }
			accessibleWhenDisabled={ ! supported }
			onClick={ onDownload }
			icon={ <Icon name="download" /> }
		>
			{ __( 'Download', 'blubiq' ) }
		</Button>
	);
	return supported ? (
		button
	) : (
		<Tooltip
			text={ __(
				'With this connection, download will arrive in an upcoming update.',
				'blubiq'
			) }
		>
			{ button }
		</Tooltip>
	);
}








function TranscodeProgress( {
	progress,
	title,
}: {
	progress: number;
	title: string;
} ) {
	const percent = Math.max( 0, Math.min( 100, Math.round( progress ) ) );
	return (
		<div className="bqvideo-transcode">
			<div className="bqvideo-transcode__row">
				<span>{ __( 'Transcoding in progress…', 'blubiq' ) }</span>
				<span className="bqvideo-transcode__percent">{ percent }%</span>
			</div>
			<div
				className="bqvideo-transcode__bar"
				role="progressbar"
				aria-valuemin={ 0 }
				aria-valuemax={ 100 }
				aria-valuenow={ percent }
				aria-label={ sprintf(
					/* translators: %s: Video title. */
					__( 'Transcoding “%s”', 'blubiq' ),
					title
				) }
			>
				<span
					className="bqvideo-transcode__fill"
					style={ { transform: `scaleX(${ percent / 100 })` } }
				/>
			</div>
		</div>
	);
}







function Qualities( { qualities }: { qualities: string[] } ) {
	const sorted = [ ...qualities ].sort(
		( a, b ) => ( parseInt( b, 10 ) || 0 ) - ( parseInt( a, 10 ) || 0 )
	);
	return (
		<ul
			className="bqvideo-qualities"
			aria-label={ __( 'Quality', 'blubiq' ) }
		>
			{ sorted.map( ( quality, index ) => (
				<li
					key={ quality }
					className={ `bqvideo-quality${
						0 === index ? ' is-top' : ''
					}` }
				>
					{ quality }
				</li>
			) ) }
		</ul>
	);
}








function ErrorText( { text }: { text: string } ) {
	const ref = useRef< HTMLSpanElement >( null );
	const [ cut, setCut ] = useState( false );
	useLayoutEffect( () => {
		const el = ref.current;
		if ( ! el ) {
			return undefined;
		}
		const check = () => setCut( el.scrollHeight > el.clientHeight + 1 );
		check();
		const observer = new ResizeObserver( check );
		observer.observe( el );
		return () => observer.disconnect();
	}, [ text ] );
	return (
		<div className="bqvideo-video__errorbox">
			<Tooltip text={ cut ? text : '' } wrap>
				<span ref={ ref } className="bqvideo-video__error">
					{ text }
				</span>
			</Tooltip>
		</div>
	);
}












function Empty( {
	query,
	filtered,
	onShowAll,
	hasProvider,
	onConnect,
	onUpload,
}: {
	query: string;
	filtered: boolean;
	onShowAll: () => void;
	hasProvider: boolean;
	onConnect: () => void;
	onUpload: () => void;
} ) {
	if ( filtered && ! query ) {
		return (
			<EmptyState
				title={ __( 'No videos in this state', 'blubiq' ) }
				text={ __(
					'Videos move from one state to another on their own: in “All” you find them all.',
					'blubiq'
				) }
				action={
					<Button variant="secondary" onClick={ onShowAll }>
						{ __( 'Show all', 'blubiq' ) }
					</Button>
				}
			/>
		);
	}
	let text: string;
	if ( query ) {
		text = __( 'Try another word from the title.', 'blubiq' );
	} else if ( hasProvider ) {
		text = __(
			'Drag video files here or choose “Upload videos”: they show up here, with the transcoding status.',
			'blubiq'
		);
	} else {
		text = __(
			'First choose where videos go: the bqVideo service or your own tools.',
			'blubiq'
		);
	}
	return (
		<EmptyState
			title={
				query
					? sprintf(
							/* translators: %s: Search text. */
							__( 'No videos with “%s”', 'blubiq' ),
							query
						)
					: __( 'There are no videos yet', 'blubiq' )
			}
			text={ text }
			action={
				<>
					{ ! query && ! hasProvider && (
						<Button
							variant="primary"
							onClick={ onConnect }
							icon={ <Icon name="link" /> }
						>
							{ __( 'Choose the connection', 'blubiq' ) }
						</Button>
					) }
					{ ! query && hasProvider && (
						<Button
							variant="secondary"
							onClick={ onUpload }
							icon={ <Icon name="upload" /> }
						>
							{ __( 'Choose files', 'blubiq' ) }
						</Button>
					) }
				</>
			}
		/>
	);
}

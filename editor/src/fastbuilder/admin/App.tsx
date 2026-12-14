




import { useCallback, useEffect, useState } from 'react';
import { Button } from '@wordpress/components';
import { __, sprintf } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { Skeleton } from '../../ui/Loader';
import { Toast, useToast } from '../../ui/Toast';
import { zzConfirm } from '../../ui/confirm';
import { Card, errorText } from '../../pixels/admin/ui';
import { batches, fastBuilderApi, uploadBatch, uploadJob } from './api';
import { JobStatusPill, JobView } from './JobView';
import type {
	FastBuilderConfig,
	Job,
	ProposalChanges,
	StartState,
} from './types';
import { UploadView } from './UploadView';

 
const jobFromHash = (): string => {
	const match = window.location.hash.match( /^#job\/([a-z0-9-]+)/ );
	return match ? match[ 1 ] : '';
};

 
const POLL_MS = 2000;

export function FastBuilderApp( { config }: { config: FastBuilderConfig } ) {
	const [ jobs, setJobs ] = useState< Job[] | null >( null );
	const [ current, setCurrent ] = useState( jobFromHash() );
	const [ job, setJob ] = useState< Job | null >( null );
	const [ busy, setBusy ] = useState( false );
	const [ linkError, setLinkError ] = useState( '' );
	const [ starting, setStarting ] = useState< StartState | null >( null );
	const [ toast, showToast, clearToast ] = useToast();

	
	const open = useCallback( ( id: string, initial: Job | null = null ) => {
		window.location.hash = id ? `job/${ id }` : '';
		setCurrent( id );
		setJob( initial );
	}, [] );

	
	const isStarting = null !== starting;
	useEffect( () => {
		if ( ! isStarting ) {
			return;
		}
		const warn = ( event: BeforeUnloadEvent ) => {
			event.preventDefault();
			event.returnValue = '';
		};
		window.addEventListener( 'beforeunload', warn );
		return () => window.removeEventListener( 'beforeunload', warn );
	}, [ isStarting ] );

	useEffect( () => {
		const onHash = () => setCurrent( jobFromHash() );
		window.addEventListener( 'hashchange', onHash );
		return () => window.removeEventListener( 'hashchange', onHash );
	}, [] );

	useEffect( () => {
		if ( current ) {
			return;
		}
		fastBuilderApi
			.list()
			.then( setJobs )
			.catch( ( error ) => showToast( errorText( error ), 'error' ) );
	}, [ current, showToast ] );

	
	useEffect( () => {
		if ( ! current ) {
			return;
		}
		let stop = false;
		let timer: ReturnType< typeof setTimeout > | undefined;
		const load = () =>
			fastBuilderApi
				.get( current )
				.then( ( next ) => {
					if ( stop ) {
						return;
					}
					setJob( next );
					if ( [ 'queued', 'running' ].includes( next.status ) ) {
						timer = setTimeout( load, POLL_MS );
					}
				} )
				.catch( ( error ) => {
					if ( ! stop ) {
						showToast( errorText( error ), 'error' );
					}
				} );
		load();
		return () => {
			stop = true;
			clearTimeout( timer );
		};
	}, [ current, showToast, job?.status ] );

	const start = ( data: FormData, images: File[], maxImages: number ) => {
		setBusy( true );
		setLinkError( '' );
		
		setStarting( {
			phase: 'check',
			loaded: 0,
			total: 0,
			began: Date.now(),
			uploadAt: 0,
			sentAt: 0,
		} );
		
		const pdfBytes = [ data.get( 'desktop' ), data.get( 'mobile' ) ].reduce(
			( sum: number, file ) =>
				sum + ( file instanceof File ? file.size : 0 ),
			0
		);
		const total =
			images.reduce( ( sum, file ) => sum + file.size, 0 ) + pdfBytes;
		const report = ( done: number, loaded: number ) =>
			setStarting(
				( state ) => state && { ...state, loaded: done + loaded, total }
			);
		const sendImages = async (): Promise< string > => {
			let batch = '';
			let done = 0;
			for ( const group of batches( images, config.limits.upload ) ) {
				const body = new FormData();
				group.forEach( ( file ) => body.append( 'images[]', file ) );
				body.append( 'batch', batch );
				body.append( 'max', String( maxImages ) );
				const sent = done;
				const out = await uploadBatch( config, body, ( loaded ) =>
					report( sent, loaded )
				);
				batch = out.batch;
				done += group.reduce( ( sum, file ) => sum + file.size, 0 );
				report( done, 0 );
				
				if ( out.count >= out.max ) {
					break;
				}
			}
			return batch;
		};
		
		fastBuilderApi
			.ready()
			.then( async ( ready ) => {
				if ( ! ready.ok ) {
					setLinkError( ready.message );
					return;
				}
				setStarting(
					( state ) =>
						state && {
							...state,
							phase: 'upload',
							uploadAt: Date.now(),
							total,
						}
				);
				const batch = images.length ? await sendImages() : '';
				data.append( 'batch', batch );
				const before = total - pdfBytes;
				const created = await uploadJob(
					config,
					data,
					( loaded ) =>
						report( before, Math.min( loaded, pdfBytes ) ),
					() =>
						setStarting(
							( state ) =>
								state && {
									...state,
									phase: 'prepare',
									loaded: state.total,
									sentAt: Date.now(),
								}
						)
				);
				open( created.id, created );
			} )
			.catch( ( error ) => showToast( errorText( error ), 'error' ) )
			.finally( () => {
				setBusy( false );
				setStarting( null );
			} );
	};

	
	const link = ( tavola: number, post: number ) => {
		if ( ! job ) {
			return;
		}
		setBusy( true );
		fastBuilderApi
			.link( job.id, tavola, post )
			.then( setJob )
			.catch( ( error ) => showToast( errorText( error ), 'error' ) )
			.finally( () => setBusy( false ) );
	};

	
	const review = ( n: number, upload: number ) => {
		if ( ! job ) {
			return;
		}
		setBusy( true );
		fastBuilderApi
			.review( job.id, n, upload )
			.then( ( next ) => {
				setJob( next );
				showToast(
					upload >= 0
						? __( 'Image uploaded to its section.', 'blubiq' )
						: __( 'Done: no image for this photo.', 'blubiq' )
				);
			} )
			.catch( ( error ) => showToast( errorText( error ), 'error' ) )
			.finally( () => setBusy( false ) );
	};

	
	const extra = (
		mode: 'upload' | 'skip',
		names: Record< number, string >
	) => {
		if ( ! job ) {
			return;
		}
		setBusy( true );
		fastBuilderApi
			.extra( job.id, mode, names )
			.then( setJob )
			.catch( ( error ) => showToast( errorText( error ), 'error' ) )
			.finally( () => setBusy( false ) );
	};

	const answer = (
		choice: 'apply' | 'skip',
		changes: ProposalChanges = {}
	) => {
		if ( ! job ) {
			return;
		}
		setBusy( true );
		fastBuilderApi
			.answer( job.id, choice, changes )
			.then( setJob )
			.catch( ( error ) => showToast( errorText( error ), 'error' ) )
			.finally( () => setBusy( false ) );
	};

	
	const pause = () => {
		if ( ! job ) {
			return;
		}
		setBusy( true );
		fastBuilderApi
			.pause( job.id )
			.then( setJob )
			.catch( ( error ) => showToast( errorText( error ), 'error' ) )
			.finally( () => setBusy( false ) );
	};

	const resume = () => {
		if ( ! job ) {
			return;
		}
		setBusy( true );
		fastBuilderApi
			.resume( job.id )
			.then( setJob )
			.catch( ( error ) => showToast( errorText( error ), 'error' ) )
			.finally( () => setBusy( false ) );
	};

	const cancel = async () => {
		if ( ! job ) {
			return;
		}
		const ok = await zzConfirm( {
			title: __( 'Cancel the job?', 'blubiq' ),
			text: __( 'Pages and images already created stay.', 'blubiq' ),
			confirmLabel: __( 'Cancel the job', 'blubiq' ),
			cancelLabel: __( 'Continue', 'blubiq' ),
			tone: 'warning',
		} );
		if ( ok ) {
			fastBuilderApi.cancel( job.id ).then( setJob );
		}
	};

	const remove = async ( item: Job ) => {
		const ok = await zzConfirm( {
			title: __( 'Remove the job from the list?', 'blubiq' ),
			text: __(
				'The PDFs and the job’s files are deleted; the pages, media and templates created stay.',
				'blubiq'
			),
			confirmLabel: __( 'Remove', 'blubiq' ),
			tone: 'danger',
		} );
		if ( ok ) {
			fastBuilderApi
				.remove( item.id )
				.then( () =>
					setJobs( ( list ) =>
						( list ?? [] ).filter( ( j ) => j.id !== item.id )
					)
				)
				.catch( ( error ) => showToast( errorText( error ), 'error' ) );
		}
	};

	return (
		<div className="zz-px zz-fb">
			{ current && ! job && <Skeleton shape="cards" count={ 2 } /> }
			{ current && job && (
				<JobView
					job={ job }
					config={ config }
					busy={ busy }
					onAnswer={ answer }
					onCancel={ cancel }
					onPause={ pause }
					onResume={ resume }
					onExtra={ extra }
					onReview={ review }
					onLink={ link }
					onBack={ () => open( '' ) }
				/>
			) }
			{ ! current && (
				<>
					<UploadView
						config={ config }
						linkError={ linkError }
						busy={ busy }
						starting={ starting }
						onStart={ start }
					/>
					<Card
						title={ __( 'Recent jobs', 'blubiq' ) }
						sub={ __(
							'Including those started from the Telegram bot or the connected chat.',
							'blubiq'
						) }
					>
						{ jobs === null && (
							<Skeleton shape="lines" count={ 3 } />
						) }
						{ jobs && ! jobs.length && (
							<p className="zz-fb-empty">
								{ __( 'No jobs yet.', 'blubiq' ) }
							</p>
						) }
						{ jobs && jobs.length > 0 && (
							<ul className="zz-fb-jobs">
								{ jobs.map( ( item ) => (
									<li key={ item.id }>
										<button
											type="button"
											className="zz-fb-jobs__open"
											onClick={ () => open( item.id ) }
										>
											<strong>
												{ item.title ||
													item.doc.title ||
													__(
														'Site from PDF',
														'blubiq'
													) }
											</strong>
											<span>
												{ sprintf(
													/* translators: 1: Date, 2: Number of artboards. */
													__(
														'%1$s · %2$d artboards',
														'blubiq'
													),
													new Date(
														item.created * 1000
													).toLocaleString(
														document.documentElement
															.lang || undefined
													),
													item.pages.length
												) }
											</span>
										</button>
										<JobStatusPill job={ item } />
										<Button
											variant="tertiary"
											isDestructive
											aria-label={ __(
												'Remove',
												'blubiq'
											) }
											onClick={ () => remove( item ) }
										>
											<Icon name="trash" size={ 14 } />
										</Button>
									</li>
								) ) }
							</ul>
						) }
					</Card>
				</>
			) }
			<Toast toast={ toast } onClose={ clearToast } />
		</div>
	);
}

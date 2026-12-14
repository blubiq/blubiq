














import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@wordpress/components';
import { __, sprintf } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { reducedMotion } from '../../ui/motion';
import { announceSaveBarSource } from '../../ui/savebar-source';
import { Toast, useToast } from '../../ui/Toast';
import { AdobeKits } from './AdobeKits';
import {
	type AssetsHost,
	type CustomFontFile,
	type DetectedFile,
	errorText,
	type FontsAdminConfig,
	type FontsState,
	fontsApi,
} from './api';
import { useFontFaces } from './faces';
import { type Draft, FamilyCard } from './FamilyCard';
import { PreviewProvider } from './FontPreview';
import { Notice } from './parts';
import { UploadZone } from './UploadZone';
import { readWoff2 } from './woff2';
import { Skeleton } from '../../ui/Loader';

 
const PARALLEL = 3;






const foreignHost = ( url: string ): string => {
	try {
		const parsed = new URL( url, window.location.href );
		return parsed.origin === window.location.origin ? '' : parsed.host;
	} catch {
		return '';
	}
};






const unreadWoff2 = ( state: FontsState ): CustomFontFile[] =>
	state.families.flatMap( ( family ) =>
		family.files.filter(
			( file ) =>
				file.format === 'woff2' &&
				( file.detected === 'name' || file.detected === 'none' )
		)
	);






async function readAll(
	files: CustomFontFile[]
): Promise< Map< number, DetectedFile | null > > {
	const out = new Map< number, DetectedFile | null >();
	const queue = [ ...files ];
	const worker = async () => {
		for ( let file = queue.shift(); file; file = queue.shift() ) {
			const meta = await readWoff2( file.url );
			out.set( file.id, meta ? { id: file.id, ...meta } : null );
		}
	};
	await Promise.all(
		Array.from( { length: Math.min( PARALLEL, files.length ) }, worker )
	);
	return out;
}

export function FontsApp( { config }: { config: FontsAdminConfig } ) {
	const [ state, setState ] = useState< FontsState | null >( null );
	const [ failed, setFailed ] = useState( '' );
	
	const [ open, setOpen ] = useState( '' );
	const [ reveal, setReveal ] = useState( '' );
	const [ toast, notify, closeToast ] = useToast();
	const box = useRef< HTMLDivElement >( null );

	const load = useCallback( () => {
		setFailed( '' );
		fontsApi
			.get()
			.then( setState )
			.catch( ( e ) => setFailed( errorText( e ) ) );
	}, [] );
	useEffect( load, [ load ] );

	useFontFaces(
		state?.css,
		( state?.kits ?? [] ).map( ( kit ) => kit.url )
	);

	useEffect( () => {
		if ( ! reveal ) {
			return;
		}
		document.getElementById( `zz-font-${ reveal }` )?.scrollIntoView( {
			behavior: reducedMotion() ? 'auto' : 'smooth',
			block: 'start',
		} );
		setReveal( '' );
	}, [ reveal, state ] );

	

	const drafts = useRef( new Map< string, Draft >() );
	const [ dirtyCount, setDirtyCount ] = useState( 0 );
	
	const announced = useRef( false );
	const onDraft = useCallback( ( id: string, draft: Draft | null ) => {
		if ( draft ) {
			drafts.current.set( id, draft );
		} else {
			drafts.current.delete( id );
		}
		setDirtyCount( drafts.current.size );
	}, [] );
	useEffect( () => {
		if ( ! box.current || ( ! dirtyCount && ! announced.current ) ) {
			return;
		}
		announced.current = true;
		announceSaveBarSource( box.current, {
			id: 'custom-fonts',
			dirty: dirtyCount > 0,
			save: async () => {
				
				for ( const draft of Array.from( drafts.current.values() ) ) {
					if ( ! ( await draft.save() ) ) {
						return false;
					}
				}
				return true;
			},
			reset: () =>
				Array.from( drafts.current.values() ).forEach( ( draft ) =>
					draft.reset()
				),
		} );
	}, [ dirtyCount ] );

	

	const tried = useRef( new Set< number >() );
	const [ reading, setReading ] = useState< number[] >( [] );
	
	const [ readBlocked, setReadBlocked ] = useState( '' );
	useEffect( () => {
		if ( ! state ) {
			return;
		}
		const files = unreadWoff2( state ).filter(
			( file ) => ! tried.current.has( file.id )
		);
		if ( ! files.length ) {
			return;
		}
		const ids = files.map( ( file ) => file.id );
		ids.forEach( ( id ) => tried.current.add( id ) );
		setReading( ( current ) => [ ...current, ...ids ] );
		readAll( files )
			.then( async ( results ) => {
				const found = Array.from( results.values() ).filter(
					( meta ): meta is DetectedFile => meta !== null
				);
				const blocked = files.find(
					( file ) =>
						! results.get( file.id ) && foreignHost( file.url )
				);
				if ( blocked ) {
					setReadBlocked( foreignHost( blocked.url ) );
				}
				if ( found.length ) {
					setState( await fontsApi.detected( found ) );
				}
			} )
			.catch( () => {
				
			} )
			.finally( () =>
				setReading( ( current ) =>
					current.filter( ( id ) => ! ids.includes( id ) )
				)
			);
	}, [ state ] );

	

	const firstUrl =
		state?.families
			.flatMap( ( family ) => family.files )
			.find( ( file ) => file.format !== 'eot' )?.url ?? '';
	const filesHost = firstUrl ? foreignHost( firstUrl ) : '';
	const [ cors, setCors ] = useState< 'ok' | 'blocked' | '' >( '' );
	useEffect( () => {
		setCors( '' );
		if ( ! filesHost ) {
			return;
		}
		let live = true;
		
		fetch( firstUrl, { mode: 'cors', credentials: 'omit' } )
			.then( () => live && setCors( 'ok' ) )
			.catch( () => live && setCors( 'blocked' ) );
		return () => {
			live = false;
		};
	}, [ firstUrl, filesHost ] );

	if ( ! state ) {
		return (
			<div className="zz-fonts" ref={ box }>
				{ failed ? (
					<div
						className="zz-fonts-card zz-fonts__failed"
						role="alert"
					>
						<p>
							{ __( 'I can’t read the custom fonts.', 'blubiq' ) }{ ' ' }
							{ failed }
						</p>
						<Button variant="secondary" onClick={ load }>
							{ __( 'Try again', 'blubiq' ) }
						</Button>
					</div>
				) : (
					<Skeleton
						shape="cards"
						count={ 6 }
						label={ __( 'Loading fonts…', 'blubiq' ) }
					/>
				) }
			</div>
		);
	}

	
	const families = [ ...state.families ].sort(
		( a, b ) => b.created - a.created
	);

	return (
		<PreviewProvider>
			<div className="zz-fonts" ref={ box }>
				<UploadZone
					limits={ state.limits }
					canUpload={ config.canUpload }
					mediaUrl={ config.mediaUrl }
					onState={ setState }
					onUploaded={ ( added ) => {
						setOpen( added[ 0 ] );
						setReveal( added[ 0 ] );
					} }
					notify={ notify }
				/>

				<CdnNotice
					assets={ state.assets }
					host={ filesHost }
					cors={ cors }
					empty={ ! families.length }
				/>

				<section
					className="zz-fonts__section"
					aria-labelledby="zz-fonts-families-title"
				>
					<div className="zz-fonts__section-head">
						<h3
							id="zz-fonts-families-title"
							className="zz-fonts__title"
						>
							{ __( 'Uploaded families', 'blubiq' ) }
						</h3>
						{ families.length > 0 && (
							<span className="zz-fonts__count">
								{ families.length }
							</span>
						) }
					</div>
					{ families.length ? (
						<div className="zz-fonts__list">
							{ families.map( ( family, index ) => (
								<FamilyCard
									key={ family.id }
									family={ family }
									index={ index }
									open={ open === family.id }
									onToggle={ () =>
										setOpen( ( current ) =>
											current === family.id
												? ''
												: family.id
										)
									}
									onState={ setState }
									onDraft={ onDraft }
									notify={ notify }
									reading={ family.files.some( ( file ) =>
										reading.includes( file.id )
									) }
									brotli={ state.limits.brotli }
									blockedHost={ readBlocked }
								/>
							) ) }
						</div>
					) : (
						<div className="zz-fonts-empty zz-view-in">
							<Icon name="type" size={ 22 } />
							<p>
								{ __(
									'You haven’t uploaded any fonts yet. Drag them into the area above or use “Choose files”: then you pick them in the editor and in the site configuration, with the “C” badge.',
									'blubiq'
								) }
							</p>
						</div>
					) }
				</section>

				<AdobeKits
					kits={ state.kits }
					onState={ setState }
					notify={ notify }
				/>

				<Toast toast={ toast } onClose={ closeToast } />
			</div>
		</PreviewProvider>
	);
}












function CdnNotice( {
	assets,
	host,
	cors,
	empty,
}: {
	assets: AssetsHost;
	host: string;
	cors: 'ok' | 'blocked' | '';
	empty: boolean;
} ) {
	const where = host || ( assets.external ? assets.host : '' );
	if ( ! where ) {
		return null;
	}
	const label = assets.provider
		? sprintf(
				/* translators: 1: Domain, 2: CDN name (e.g. Cloudflare). */
				__( '%1$s (%2$s)', 'blubiq' ),
				where,
				assets.provider
			)
		: where;
	if ( cors === 'blocked' ) {
		return (
			<Notice
				tone="warn"
				title={ __(
					'Fonts come from another domain, without CORS permission',
					'blubiq'
				) }
			>
				<p>
					{ sprintf(
						/* translators: %s: Domain the files come from, with the CDN. */
						__(
							'The files are served from %s, not from the site’s domain, and the server doesn’t allow browsers to use them as fonts: the site and the preview show the fallback font.',
							'blubiq'
						),
						label
					) }{ ' ' }
					{ __(
						'In the CDN panel (or the plugin that moves media) add the Access-Control-Allow-Origin header with the site address for .woff2, .woff, .ttf, .otf and .eot files, then reload this page.',
						'blubiq'
					) }
				</p>
			</Notice>
		);
	}
	if ( cors === 'ok' ) {
		return (
			<Notice
				tone="ok"
				title={ __( 'Fonts served from a CDN', 'blubiq' ) }
			>
				<p>
					{ sprintf(
						/* translators: %s: Domain the files come from, with the CDN. */
						__(
							'The files come from %s and the server allows using them as fonts (CORS headers present).',
							'blubiq'
						),
						label
					) }
				</p>
			</Notice>
		);
	}
	if ( ! empty ) {
		
		return null;
	}
	return (
		<Notice tone="info" title={ __( 'Files on a CDN', 'blubiq' ) }>
			<p>
				{ sprintf(
					/* translators: %s: Domain the files come from, with the CDN. */
					__(
						'Media library files are served from %s, a different domain from the site: fonts only work if the CDN sends CORS headers (Access-Control-Allow-Origin). After the first upload, blubiq checks this and warns you.',
						'blubiq'
					),
					label
				) }
			</p>
		</Notice>
	);
}

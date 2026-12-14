






import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, Notice, TextControl } from '@wordpress/components';
import { __, _n, sprintf, _x } from '../../i18n';
import { Choice, SearchField } from '../../ui/controls';
import { Icon } from '../../ui/Icon';
import { Select, type SelectOption } from '../../ui/Select';
import { Card, Pill, SaveBar, errorText } from '../../pixels/admin/ui';
import { imagesApi } from './api';
import { ago, ask, bytes, number, useDraft, useSave, whole } from './common';
import { OPTIMIZATIONS } from './explain';
import { DiskCard } from './ImagesDisk';
import { ExcludeField } from './ImagesExclude';
import { InfoTip, Progress, Toggle, useNotify } from './ui';
import type {
	ImageItem,
	ImageList,
	ImagePreview,
	ImageSettings,
	ImagesState,
	ViewProps,
} from './types';
import { LoadingPill, Skeleton } from '../../ui/Loader';
import { DataTable } from '../../ui/DataTable';
import { usePerPage, useSelection } from '../../ui/TableTools';

 
const PRESETS = (): { value: number; label: string; help: string }[] => [
	{
		value: 60,
		label: __( 'Maximum compression', 'blubiq' ),
		help: __( 'Tiny files, visible on photos with gradients.', 'blubiq' ),
	},
	{
		value: 82,
		label: __( 'Balanced', 'blubiq' ),
		help: __(
			'The recommended one: the difference isn’t visible to the eye.',
			'blubiq'
		),
	},
	{
		value: 90,
		label: __( 'High quality', 'blubiq' ),
		help: __( 'For photographers and portfolios.', 'blubiq' ),
	},
];

 
const WIDTHS = [ 0, 1920, 2048, 2560, 3000 ];

type Draft = Omit< ImageSettings, 'quality' | 'maxWidth' > & {
	quality: number;
	maxWidth: string;
};







const saved = ( before: number, after: number ): number =>
	before > 0 ? Math.round( ( 1 - after / before ) * 100 ) : 0;

export function ImagesView( { state, onState, onDirty }: ViewProps ) {
	const notify = useNotify();
	const [ images, setImages ] = useState< ImagesState | null >( null );
	const [ loadError, setLoadError ] = useState( '' );
	const [ list, setList ] = useState< ImageList | null >( null );
	const [ filter, setFilter ] = useState( 'all' );
	const [ search, setSearch ] = useState( '' );
	const [ page, setPage ] = useState( 1 );
	const [ perPage, setPerPage ] = usePerPage( 'cache-images' );
	const [ previewId, setPreviewId ] = useState( 0 );
	const [ rowBusy, setRowBusy ] = useState( 0 );
	
	const [ rowAction, setRowAction ] = useState( '' );
	
	const [ bulkBusy, setBulkBusy ] = useState( '' );
	const [ customWidth, setCustomWidth ] = useState(
		! WIDTHS.includes( state.settings.images.maxWidth )
	);
	const previewRef = useRef< HTMLDivElement >( null );
	const running = useRef( false );

	const initial = useMemo(
		(): Draft => ( {
			...state.settings.images,
			maxWidth: String( state.settings.images.maxWidth ),
		} ),
		[ state ]
	);
	const [ draft, setDraft, dirty ] = useDraft( initial, onDirty );
	const settings = useSave(
		onState,
		__(
			'Image choices saved. Images already optimized with other choices can be reoptimized below.',
			'blubiq'
		)
	);
	const set = ( changes: Partial< Draft > ) =>
		setDraft( { ...draft, ...changes } );

	
	const [ many, setMany ] = useState< {
		done: number;
		total: number;
		label: string;
	} | null >( null );
	const selection = useSelection< string | number >( [
		filter,
		search,
		perPage,
	] );

	const reload = useCallback( () => {
		imagesApi
			.get()
			.then( setImages )
			.catch( ( error ) => setLoadError( errorText( error ) ) );
	}, [] );
	
	const lists = useRef( new Map< string, ImageList >() );
	const asked = useRef( 0 );
	const [ listBusy, setListBusy ] = useState( false );
	const fetchList = useCallback(
		( f: string, p: number, s: string, n: number ) =>
			imagesApi.list( f, p, s, n ).then( ( next ) => {
				lists.current.set( `${ f }|${ p }|${ s }|${ n }`, next );
				return next;
			} ),
		[]
	);
	const reloadList = useCallback( () => {
		const cached = lists.current.get(
			`${ filter }|${ page }|${ search }|${ perPage }`
		);
		if ( cached ) {
			setList( cached );
		}
		const request = ++asked.current;
		setListBusy( true );
		fetchList( filter, page, search, perPage )
			.then( ( next ) => {
				if ( request !== asked.current ) {
					return;
				}
				setList( next );
				setPreviewId(
					( current ) => current || next.items[ 0 ]?.id || 0
				);
			} )
			.catch( ( error ) => notify( errorText( error ), 'error' ) )
			.finally( () => request === asked.current && setListBusy( false ) );
	}, [ filter, page, search, perPage, notify, fetchList ] );
	
	const forgetLists = useCallback( () => lists.current.clear(), [] );
	
	const refreshAll = useCallback( () => {
		forgetLists();
		reload();
	}, [ forgetLists, reload ] );

	useEffect( reload, [ reload, state.settings.images ] );
	useEffect( forgetLists, [ forgetLists, state.settings.images ] );
	useEffect( () => {
		
		const timer = window.setTimeout( reloadList, search ? 300 : 0 );
		return () => window.clearTimeout( timer );
	}, [ reloadList, search ] );
	
	const prefetched = useRef( false );
	useEffect( () => {
		if ( ! list || prefetched.current ) {
			return;
		}
		prefetched.current = true;
		[ 'all', 'optimized', 'pending', 'outdated', 'errors' ]
			.filter( ( one ) => one !== filter )
			.forEach( ( one ) => {
				fetchList( one, 1, '', perPage ).catch( () => undefined );
			} );
	}, [ list, filter, perPage, fetchList ] );

	
	useEffect( () => {
		if ( ! images?.bulk.running || running.current ) {
			return;
		}
		running.current = true;
		let alive = true;
		const loop = async () => {
			try {
				let next = await imagesApi.run();
				while ( alive && next.bulk.running ) {
					setImages( next );
					next = await imagesApi.run();
				}
				if ( alive ) {
					setImages( next );
					notify(
						'restore' === next.bulk.mode
							? __( 'Originals restored.', 'blubiq' )
							: sprintf(
									/* translators: 1: Images, 2: Space saved. */
									__(
										'Done: %1$s images, %2$s saved. The page cache was purged to use the copies.',
										'blubiq'
									),
									number( next.bulk.done ),
									bytes( next.bulk.saved )
								)
					);
					forgetLists();
					reloadList();
				}
			} catch ( error ) {
				if ( alive ) {
					notify( errorText( error ), 'error' );
				}
			} finally {
				running.current = false;
			}
		};
		void loop();
		return () => {
			alive = false;
		};
	}, [ images?.bulk.running, notify, reloadList, forgetLists ] );

	const bulk = async (
		action: 'optimize' | 'reoptimize' | 'restore' | 'stop'
	) => {
		if (
			'restore' === action &&
			! ( await ask(
				__(
					'Put back the originals of all images and remove the WebP and AVIF copies? The page cache is purged.',
					'blubiq'
				),
				{ confirmLabel: __( 'Put back the originals', 'blubiq' ) }
			) )
		) {
			return;
		}
		setBulkBusy( action );
		imagesApi
			.bulk( action )
			.then( ( next ) => {
				setImages( next );
				if ( 'stop' === action ) {
					notify(
						__(
							'Stopped: images already done stay done.',
							'blubiq'
						)
					);
				}
			} )
			.catch( ( error ) => notify( errorText( error ), 'error' ) )
			.finally( () => setBulkBusy( '' ) );
	};

	const row = ( item: ImageItem, action: 'optimize' | 'restore' ) => {
		setRowBusy( item.id );
		setRowAction( action );
		( 'optimize' === action
			? imagesApi.optimize( item.id )
			: imagesApi.restore( item.id )
		)
			.then( ( response ) => {
				forgetLists();
				setList( ( current ) =>
					current
						? {
								...current,
								items: current.items.map( ( one ) =>
									one.id === item.id ? response.item : one
								),
							}
						: current
				);
				setImages( ( current ) =>
					current ? { ...current, stats: response.stats } : current
				);
				refreshAll();
				notify(
					'optimize' === action
						? sprintf(
								/* translators: 1: Image, 2: Percentage. */
								__( '“%1$s” optimized: −%2$s%%.', 'blubiq' ),
								item.title,
								number(
									saved(
										response.item.before,
										response.item.after
									)
								)
							)
						: sprintf(
								/* translators: %s: Image. */
								__( '“%s” as it was before.', 'blubiq' ),
								item.title
							),
					response.item.errors.length ? 'error' : 'success'
				);
			} )
			.catch( ( error ) => notify( errorText( error ), 'error' ) )
			.finally( () => {
				setRowBusy( 0 );
				setRowAction( '' );
			} );
	};

	






	const runMany = async (
		chosen: ImageItem[],
		action: 'optimize' | 'restore'
	) => {
		if (
			'restore' === action &&
			! ( await ask(
				sprintf(
					/* translators: %s: Images. */
					__(
						'Put back the originals of %s images and remove their WebP and AVIF copies?',
						'blubiq'
					),
					number( chosen.length )
				),
				{ confirmLabel: __( 'Put back the originals', 'blubiq' ) }
			) )
		) {
			return;
		}
		let errors = 0;
		for ( let i = 0; i < chosen.length; i++ ) {
			const item = chosen[ i ];
			setMany( { done: i, total: chosen.length, label: item.title } );
			try {
				const response = await ( 'optimize' === action
					? imagesApi.optimize( item.id )
					: imagesApi.restore( item.id ) );
				if ( response.item.errors.length ) {
					errors++;
				}
				setList( ( current ) =>
					current
						? {
								...current,
								items: current.items.map( ( one ) =>
									one.id === item.id ? response.item : one
								),
							}
						: current
				);
				
				setImages( ( current ) =>
					current ? { ...current, stats: response.stats } : current
				);
			} catch {
				errors++;
			}
		}
		setMany( null );
		selection.clear();
		refreshAll();
		notify(
			errors
				? sprintf(
						/* translators: 1: Images done, 2: Errors. */
						__( 'Done: %1$s images, %2$s with errors.', 'blubiq' ),
						number( chosen.length - errors ),
						number( errors )
					)
				: sprintf(
						/* translators: %s: Images. */
						_n(
							'Done: %s image.',
							'Done: %s images.',
							chosen.length,
							'blubiq'
						),
						number( chosen.length )
					),
			errors ? 'error' : 'success'
		);
	};

	const engine = images?.engine;
	const stats = images?.stats;

	
	useEffect( () => {
		if ( stats ) {
			document
				.querySelectorAll( '[data-zz-ab="images-pending"]' )
				.forEach( ( node ) => {
					node.textContent = number( stats.pending );
				} );
		}
	}, [ stats ] );
	const status = images?.bulk;
	const explain = OPTIMIZATIONS().images;

	return (
		<div className="zz-px-view">
			{ loadError && (
				<Notice status="error" isDismissible={ false }>
					<p>{ loadError }</p>
				</Notice>
			) }
			<Card
				className="zz-cache-hero"
				title={ __( 'Optimized images', 'blubiq' ) }
				sub={ __(
					'Library images become WebP or AVIF and are compressed, with the quality you choose. The copies sit next to the originals, pages use them instead, and the originals are kept to go back.',
					'blubiq'
				) }
				actions={
					<Pill tone={ state.settings.images.enabled ? 'ok' : 'off' }>
						{ state.settings.images.enabled
							? _x( 'On', 'status, feminine', 'blubiq' )
							: __( 'Off', 'blubiq' ) }
					</Pill>
				}
			>
				{ ! images && ! loadError && (
					<Skeleton
						shape="tiles"
						count={ 4 }
						label={ __(
							'Checking the server and the library…',
							'blubiq'
						) }
					/>
				) }
				{ stats && (
					<div className="zz-cache-kpis">
						<div>
							<span>{ __( 'Optimized', 'blubiq' ) }</span>
							<strong>
								{ number( stats.optimized ) }
								<small> / { number( stats.total ) }</small>
							</strong>
							<em>{ __( 'JPEG and PNG images', 'blubiq' ) }</em>
						</div>
						<div>
							<span>{ __( 'Space saved', 'blubiq' ) }</span>
							<strong>{ bytes( stats.saved ) }</strong>
							<em>
								{ sprintf(
									/* translators: %s: Percentage. */
									__( '−%s%% on those done', 'blubiq' ),
									number( stats.percent )
								) }
							</em>
						</div>
						<div>
							<span>{ __( 'To do', 'blubiq' ) }</span>
							<strong>{ number( stats.pending ) }</strong>
							<em>
								{ stats.outdated
									? sprintf(
											/* translators: %s: Images. */
											__(
												'+ %s with old choices',
												'blubiq'
											),
											number( stats.outdated )
										)
									: __( 'never optimized', 'blubiq' ) }
							</em>
						</div>
						<div>
							<span>{ __( 'Errors', 'blubiq' ) }</span>
							<strong className={ stats.errors ? 'is-warn' : '' }>
								{ number( stats.errors ) }
							</strong>
							<em>{ __( '“Errors” filter below', 'blubiq' ) }</em>
						</div>
					</div>
				) }
				{ engine && (
					<div className="zz-cache-engine">
						<Pill tone={ engine.library ? 'ok' : 'error' }>
							{ engine.version || __( 'No library', 'blubiq' ) }
						</Pill>
						<Pill tone={ engine.webp ? 'ok' : 'warn' }>
							{ engine.webp
								? __( 'WebP yes', 'blubiq' )
								: __( 'WebP no', 'blubiq' ) }
						</Pill>
						<Pill tone={ engine.avif ? 'ok' : 'off' }>
							{ engine.avif
								? __( 'AVIF yes', 'blubiq' )
								: __( 'AVIF no', 'blubiq' ) }
						</Pill>
						<span className="zz-px-muted">
							{ sprintf(
								/* translators: %s: PHP memory. */
								__( 'PHP memory: %s', 'blubiq' ),
								engine.memory
							) }
						</span>
						<InfoTip
							label={ __( 'What Imagick and GD are', 'blubiq' ) }
							text={ __(
								'They are server programs that open, resize and convert images: PHP uses them through the Imagick extension (which relies on ImageMagick) or GD. ImageMagick is the most complete (AVIF, color profiles); GD is simpler. The number is the version installed by the hosting: blubiq uses whatever is available.',
								'blubiq'
							) }
						/>
					</div>
				) }
				{ engine && ! engine.webp && (
					<Notice status="warning" isDismissible={ false }>
						<p>
							{ __(
								'The server can’t write WebP: JPEG and PNG compression stays. Ask your hosting for Imagick, or GD with WebP support.',
								'blubiq'
							) }
						</p>
					</Notice>
				) }
				<Toggle
					label={ __( 'Optimize images', 'blubiq' ) }
					explain={ explain }
					checked={ draft.enabled }
					onChange={ ( enabled ) => set( { enabled } ) }
				/>
			</Card>

			<Card
				title={ __( 'Format and quality', 'blubiq' ) }
				sub={ __(
					'Try the choices in the preview below before saving them: you see them right away, on one of your images.',
					'blubiq'
				) }
			>
				<Choice
					label={ __( 'Format', 'blubiq' ) }
					variant="segmented"
					allowUnset={ false }
					value={ draft.format }
					options={ [
						{ value: 'webp', label: __( 'WebP', 'blubiq' ) },
						{ value: 'avif', label: __( 'AVIF + WebP', 'blubiq' ) },
						{
							value: 'original',
							label: __( 'Compression only', 'blubiq' ),
						},
					] }
					onChange={ ( format ) =>
						set( { format: format as Draft[ 'format' ] } )
					}
				/>
				<p className="zz-px-muted">
					{ formatNote( draft.format, !! engine && ! engine.avif ) }
				</p>
				<div className="zz-quality">
					<div className="zz-quality__head">
						<span className="zz-field__label">
							{ __( 'Quality', 'blubiq' ) }
						</span>
						<strong>{ draft.quality }</strong>
					</div>
					<input
						type="range"
						min={ 30 }
						max={ 100 }
						step={ 1 }
						value={ draft.quality }
						aria-label={ __( 'Quality', 'blubiq' ) }
						onChange={ ( event ) =>
							set( { quality: Number( event.target.value ) } )
						}
					/>
					<div className="zz-quality__presets">
						{ PRESETS().map( ( preset ) => (
							<button
								key={ preset.value }
								type="button"
								className={ `zz-quality__preset${
									draft.quality === preset.value
										? ' is-active'
										: ''
								}` }
								onClick={ () =>
									set( { quality: preset.value } )
								}
							>
								<strong>
									{ preset.label } · { preset.value }
								</strong>
								<span>{ preset.help }</span>
							</button>
						) ) }
					</div>
				</div>
				<div className="zz-cache-toggles">
					<Toggle
						label={ __(
							'Also compress original JPEG and PNG',
							'blubiq'
						) }
						// eslint-disable-next-line @wordpress/i18n-translator-comments -- il «%» è scritto nel testo, non è un segnaposto.
						info={ __(
							'Besides the WebP or AVIF copies, the original files are recompressed in place: they weigh less even where originals are used (emails, shares). They are kept only if they weigh at least 2% less.',
							'blubiq'
						) }
						checked={ draft.compress }
						onChange={ ( compress ) => set( { compress } ) }
					/>
					<Toggle
						label={ __( 'Strong PNG compression', 'blubiq' ) }
						// eslint-disable-next-line @wordpress/i18n-translator-comments -- il «%» è scritto nel testo, non è un segnaposto.
						info={ __(
							'PNGs are reduced to 256 colors, like TinyPNG does: they can weigh up to 70% less. It’s a real loss: on a logo you can’t see it, on a photo saved as PNG you see banding.',
							'blubiq'
						) }
						checked={ draft.strong }
						onChange={ ( strong ) => set( { strong } ) }
					/>
					<Toggle
						label={ __( 'Keep originals', 'blubiq' ) }
						info={ __(
							'Before recompressing a file, a copy is saved in wp-content/blubiq-originals, closed to the browser: “Restore” puts it back. Without it, recompression can’t be undone.',
							'blubiq'
						) }
						checked={ draft.backup }
						onChange={ ( backup ) => set( { backup } ) }
					/>
					<Toggle
						label={ __( 'Remove camera data', 'blubiq' ) }
						info={ __(
							'EXIF data is removed (model, date, sometimes the GPS location): lighter files and no personal data. The color profile stays, and the photo is straightened first.',
							'blubiq'
						) }
						checked={ draft.exif }
						onChange={ ( exif ) => set( { exif } ) }
					/>
					<Toggle
						label={ __( 'Optimize new images', 'blubiq' ) }
						info={ __(
							'As soon as it’s uploaded, an image optimizes itself after a few seconds: uploading stays fast even with AVIF.',
							'blubiq'
						) }
						checked={ draft.onUpload }
						onChange={ ( onUpload ) => set( { onUpload } ) }
					/>
					<Toggle
						label={ __( 'Use the copies in pages', 'blubiq' ) }
						info={ __(
							'In pages, image addresses become those of the WebP copies (and AVIF with WebP as a fallback), including backgrounds. When off, the copies exist but aren’t used.',
							'blubiq'
						) }
						checked={ draft.serve }
						onChange={ ( serve ) => set( { serve } ) }
					/>
				</div>
				<div className="zz-cache-row">
					<Choice
						label={ __(
							'Maximum long side of uploaded images',
							'blubiq'
						) }
						variant="chips"
						allowUnset={ false }
						value={ customWidth ? 'custom' : draft.maxWidth }
						options={ [
							...WIDTHS.map( ( width ) => ( {
								value: String( width ),
								label:
									0 === width
										? __( 'Like WordPress', 'blubiq' )
										: `${ width } px`,
							} ) ),
							{ value: 'custom', label: __( 'More', 'blubiq' ) },
						] }
						onChange={ ( value ) => {
							if ( 'custom' === value ) {
								setCustomWidth( true );
								return;
							}
							setCustomWidth( false );
							set( { maxWidth: value } );
						} }
					/>
					{ customWidth && (
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							type="number"
							min={ 640 }
							max={ 10000 }
							className="zz-cache-narrow"
							label={ __( 'Pixels', 'blubiq' ) }
							value={ draft.maxWidth }
							onChange={ ( maxWidth ) => set( { maxWidth } ) }
						/>
					) }
				</div>
				<p className="zz-px-muted">
					{ __(
						'It applies only to images you upload from now on: WordPress keeps the original and makes a copy reduced to this size (“-scaled”), which it uses across the site. Images already in the library don’t change size, and optimization doesn’t shrink them: it compresses them and makes WebP and AVIF copies. A phone photo is 4000 pixels wide; for a site 1920–2560 is enough.',
						'blubiq'
					) }
				</p>
				<ExcludeField
					ids={ draft.excludeIds }
					known={ images?.excluded ?? [] }
					pieces={ draft.exclude }
					onIds={ ( excludeIds ) => set( { excludeIds } ) }
					onPieces={ ( exclude ) => set( { exclude } ) }
				/>
			</Card>
			<SaveBar
				onReset={ () => setDraft( initial ) }
				label={ __( 'Save', 'blubiq' ) }
				busy={ settings.busy }
				dirty={ dirty }
				result={ settings.result }
				onSave={ () =>
					void settings.save( {
						images: {
							...draft,
							maxWidth: whole( draft.maxWidth, 0, 10000 ),
						},
					} )
				}
			/>

			<div ref={ previewRef }>
				<PreviewCard
					items={ list?.items ?? [] }
					id={ previewId }
					onPick={ setPreviewId }
					settings={ draft }
				/>
			</div>

			<Card
				title={ __( 'Bulk optimization', 'blubiq' ) }
				sub={ __(
					'The whole library, one image after another, in rounds of a few seconds: with this page open it’s faster, if you close it it continues on its own (WP-Cron), one round per minute.',
					'blubiq'
				) }
			>
				{ status?.running && (
					<Progress
						value={ status.done }
						total={ Math.max( status.total, status.done ) }
						label={ sprintf(
							/* translators: 1: Done, 2: Total, 3: Image. */
							__( '%1$s of %2$s · %3$s', 'blubiq' ),
							number( status.done ),
							number( Math.max( status.total, status.done ) ),
							status.current || '…'
						) }
					/>
				) }
				{ status && ! status.running && status.finished > 0 && (
					<p className="zz-px-muted">
						{ sprintf(
							/* translators: 1: When, 2: Images, 3: Savings, 4: Errors. */
							__(
								'Last job %1$s: %2$s images, %3$s saved, %4$s errors.',
								'blubiq'
							),
							ago( status.finished ),
							number( status.done ),
							bytes( status.saved ),
							number( status.errors )
						) }
					</p>
				) }
				<div className="zz-px-actions">
					{ status?.running ? (
						<Button
							variant="secondary"
							isBusy={ 'stop' === bulkBusy }
							onClick={ () => bulk( 'stop' ) }
						>
							{ __( 'Stop', 'blubiq' ) }
						</Button>
					) : (
						<>
							<Button
								variant="primary"
								disabled={
									! stats?.pending ||
									! state.settings.images.enabled
								}
								isBusy={ 'optimize' === bulkBusy }
								onClick={ () => bulk( 'optimize' ) }
							>
								{   }
								<Icon
									name={
										stats && ! stats.pending
											? 'check'
											: 'sparkles'
									}
									size={ 16 }
								/>
								{ stats && ! stats.pending
									? __( 'All optimized', 'blubiq' )
									: sprintf(
											/* translators: %s: Images. */
											__(
												'Optimize %s images',
												'blubiq'
											),
											number( stats?.pending ?? 0 )
										) }
							</Button>
							<Button
								variant="secondary"
								disabled={
									! stats?.outdated ||
									! state.settings.images.enabled
								}
								isBusy={ 'reoptimize' === bulkBusy }
								onClick={ () => bulk( 'reoptimize' ) }
							>
								{ sprintf(
									/* translators: %s: Images. */
									__(
										'Redo %s with the new choices',
										'blubiq'
									),
									number( stats?.outdated ?? 0 )
								) }
							</Button>
							<Button
								variant="tertiary"
								isDestructive
								disabled={ ! stats?.optimized }
								isBusy={ 'restore' === bulkBusy }
								onClick={ () => bulk( 'restore' ) }
							>
								{ __( 'Restore all originals', 'blubiq' ) }
							</Button>
						</>
					) }
				</div>
				{ ! state.settings.images.enabled && (
					<p className="zz-px-muted">
						{ __(
							'Turn on “Optimize images” and save to start.',
							'blubiq'
						) }
					</p>
				) }
				{ !! status?.log.length && (
					<ul className="zz-cache-log">
						{ status.log.map( ( entry ) => (
							<li key={ `${ entry.id }-${ entry.after }` }>
								<span>{ entry.title }</span>
								{ entry.error ? (
									<em className="is-error">
										{ entry.error }
									</em>
								) : (
									<em>
										{ entry.before > 0
											? sprintf(
													/* translators: 1: Before, 2: After, 3: Percentage. */
													__(
														'%1$s → %2$s (−%3$s%%)',
														'blubiq'
													),
													bytes( entry.before ),
													bytes( entry.after ),
													number(
														saved(
															entry.before,
															entry.after
														)
													)
												)
											: __( 'restored', 'blubiq' ) }
									</em>
								) }
							</li>
						) ) }
					</ul>
				) }
			</Card>

			{ images && (
				<DiskCard
					cached={ images.disk }
					paused={ images.bulk.running }
				/>
			) }

			<Card
				title={ __( 'Library', 'blubiq' ) }
				sub={ __(
					'JPEG and PNG images, starting from the most recently uploaded. Optimize or restore a single image, or compare it in the preview.',
					'blubiq'
				) }
			>
				<div className="zz-cache-library-bar">
					<Choice
						label={ __( 'Show', 'blubiq' ) }
						variant="chips"
						allowUnset={ false }
						value={ filter }
						options={ [
							{
								value: 'all',
								label: _x( 'All', 'feminine plural', 'blubiq' ),
							},
							{
								value: 'optimized',
								label: _x(
									'Done',
									'feminine plural, images',
									'blubiq'
								),
							},
							{
								value: 'pending',
								label: __( 'To do', 'blubiq' ),
							},
							{
								value: 'outdated',
								label: __( 'Old', 'blubiq' ),
							},
							{
								value: 'errors',
								label: __( 'Errors', 'blubiq' ),
							},
						] }
						onChange={ ( value ) => {
							setFilter( value );
							setPage( 1 );
						} }
					/>
					<SearchField
						className="zz-search--inline"
						label={ __( 'Search', 'blubiq' ) }
						placeholder={ __( 'Image title…', 'blubiq' ) }
						value={ search }
						onChange={ ( value ) => {
							setSearch( value );
							setPage( 1 );
						} }
					/>
				</div>
				{ ! list && <Skeleton shape="cards" count={ 6 } /> }
				{ list && listBusy && <LoadingPill /> }
				{ list && ! list.items.length && (
					<p className="zz-px-muted">
						{ __( 'No images here.', 'blubiq' ) }
					</p>
				) }
				{ list && list.total > 0 && (
					<DataTable< ImageItem >
						id="cache-images"
						label={ __( 'Library images', 'blubiq' ) }
						className="zz-images-table"
						rows={ list.items }
						rowKey={ ( item ) => item.id }
						rowLabel={ ( item ) => item.title }
						loading={ listBusy }
						selection={ selection }
						server={ {
							page: list.page,
							total: list.total,
							perPage,
							onPage: setPage,
							onPerPage: ( next ) => {
								setPerPage( next );
								setPage( 1 );
							},
						} }
						actions={ ( chosen ) => {
							const todo = chosen.filter(
								( item ) => 'pending' === item.status
							);
							const again = chosen.filter(
								( item ) => 'pending' !== item.status
							);
							return [
								...( todo.length
									? [
											{
												key: 'optimize',
												label: sprintf(
													/* translators: %s: Images. */
													__(
														'Optimize (%s)',
														'blubiq'
													),
													number( todo.length )
												),
												icon: 'sparkles',
												disabled:
													!! many ||
													! state.settings.images
														.enabled,
												onClick: () =>
													void runMany(
														todo,
														'optimize'
													),
											},
										]
									: [] ),
								...( again.length
									? [
											{
												key: 'redo',
												label: sprintf(
													/* translators: %s: Images. */
													__( 'Redo (%s)', 'blubiq' ),
													number( again.length )
												),
												icon: 'refresh',
												disabled:
													!! many ||
													! state.settings.images
														.enabled,
												onClick: () =>
													void runMany(
														again,
														'optimize'
													),
											},
											{
												key: 'restore',
												label: sprintf(
													/* translators: %s: Images. */
													__(
														'Restore (%s)',
														'blubiq'
													),
													number( again.length )
												),
												icon: 'undo',
												danger: true,
												disabled: !! many,
												onClick: () =>
													void runMany(
														again,
														'restore'
													),
											},
										]
									: [] ),
							];
						} }
						columns={ [
							{
								key: 'title',
								label: __( 'Image', 'blubiq' ),
								sortable: false,
								value: ( item ) => item.title,
								render: ( item ) => (
									<span className="zz-images__file">
										<img
											src={ item.thumb }
											alt=""
											loading="lazy"
										/>
										<span className="zz-images__info">
											<strong>{ item.title }</strong>
											<span className="zz-px-muted">
												{ item.width }×{ item.height } ·{ ' ' }
												{ item.mime
													.replace( 'image/', '' )
													.toUpperCase() }{ ' ' }
												·{ ' ' }
												{ sprintf(
													/* translators: %s: Dimensions. */
													__( '%s sizes', 'blubiq' ),
													number( item.sizes )
												) }
											</span>
											{ item.errors.length > 0 && (
												<span className="zz-px-error">
													{ item.errors[ 0 ] }
												</span>
											) }
											{ ! item.errors.length &&
												item.notes.length > 0 && (
													<span className="zz-px-muted">
														{ item.notes[ 0 ] }
													</span>
												) }
										</span>
									</span>
								),
							},
							{
								key: 'status',
								label: __( 'Status', 'blubiq' ),
								sortable: false,
								value: ( item ) => item.status,
								render: ( item ) => (
									<ImageStatus item={ item } />
								),
							},
							{
								key: 'weight',
								label: __( 'Size', 'blubiq' ),
								numeric: true,
								sortable: false,
								value: ( item ) => item.after || item.before,
								render: ( item ) =>
									item.before > 0 ? (
										<>
											{ bytes( item.before ) } →{ ' ' }
											{ bytes( item.after ) }
											<strong className="zz-images__saved">
												−
												{ saved(
													item.before,
													item.after
												) }
												%
											</strong>
										</>
									) : (
										<span className="zz-px-muted">—</span>
									),
							},
							{
								key: 'formats',
								label: __( 'Copies', 'blubiq' ),
								sortable: false,
								render: ( item ) => (
									<span className="zz-images__formats">
										{ item.formats.webp > 0 && (
											<Pill tone="ok">WebP</Pill>
										) }
										{ item.formats.avif > 0 && (
											<Pill tone="ok">AVIF</Pill>
										) }
										{ ! item.formats.webp &&
											! item.formats.avif && (
												<span className="zz-px-muted">
													—
												</span>
											) }
									</span>
								),
							},
							{
								key: 'actions',
								label: __( 'Actions', 'blubiq' ),
								hideLabel: true,
								actions: true,
								render: ( item ) => (
									<>
										<Button
											variant="secondary"
											size="compact"
											isBusy={
												rowBusy === item.id &&
												'optimize' === rowAction
											}
											disabled={
												!! rowBusy ||
												!! many ||
												! state.settings.images.enabled
											}
											onClick={ () =>
												row( item, 'optimize' )
											}
										>
											{ 'pending' === item.status
												? __( 'Optimize', 'blubiq' )
												: _x(
														'Redo',
														'images, repeat the operation',
														'blubiq'
													) }
										</Button>
										<Button
											variant="tertiary"
											size="compact"
											onClick={ () => {
												setPreviewId( item.id );
												previewRef.current?.scrollIntoView(
													{
														behavior: 'smooth',
														block: 'start',
													}
												);
											} }
										>
											{ __( 'Compare', 'blubiq' ) }
										</Button>
										{ 'pending' !== item.status && (
											<Button
												variant="tertiary"
												size="compact"
												isDestructive
												isBusy={
													rowBusy === item.id &&
													'restore' === rowAction
												}
												disabled={
													!! rowBusy || !! many
												}
												onClick={ () =>
													row( item, 'restore' )
												}
											>
												{ __( 'Reset', 'blubiq' ) }
											</Button>
										) }
									</>
								),
							},
						] }
					/>
				) }
				{ many && (
					<Progress
						value={ many.done }
						total={ many.total }
						label={ sprintf(
							/* translators: 1: Image, 2: Done, 3: Total. */
							__( '%1$s (%2$s of %3$s)', 'blubiq' ),
							many.label,
							number( many.done + 1 ),
							number( many.total )
						) }
					/>
				) }
			</Card>
		</div>
	);
}







function formatNote( format: ImageSettings[ 'format' ], noAvif: boolean ) {
	if ( 'avif' === format && noAvif ) {
		return __(
			'The server can’t write AVIF: only WebP copies will be made.',
			'blubiq'
		);
	}
	if ( 'avif' === format ) {
		return __(
			'AVIF weighs even less than WebP; browsers that can’t open it get the WebP. New images take a few seconds longer.',
			'blubiq'
		);
	}
	if ( 'webp' === format ) {
		return __(
			'It weighs much less than JPEG and PNG for the same quality, with transparency. All of today’s browsers open it.',
			'blubiq'
		);
	}
	return __(
		'No new formats: JPEG and PNG are recompressed in place.',
		'blubiq'
	);
}







function ImageStatus( { item }: { item: ImageItem } ) {
	const map: Record<
		ImageItem[ 'status' ],
		[ 'ok' | 'warn' | 'error' | 'off', string ]
	> = {
		optimized: [
			'ok',
			_x( 'Done', 'feminine, image or cleanup task', 'blubiq' ),
		],
		pending: [ 'off', __( 'To do', 'blubiq' ) ],
		outdated: [ 'warn', __( 'Old choices', 'blubiq' ) ],
		error: [ 'error', __( 'Error', 'blubiq' ) ],
	};
	const [ tone, label ] = map[ item.status ];
	return <Pill tone={ tone }>{ label }</Pill>;
}











function PreviewCard( {
	items,
	id,
	onPick,
	settings,
}: {
	items: ImageItem[];
	id: number;
	onPick: ( id: number ) => void;
	settings: Pick< ImageSettings, 'format' | 'quality' | 'strong' | 'exif' >;
} ) {
	const [ preview, setPreview ] = useState< ImagePreview | null >( null );
	
	const [ shownFor, setShownFor ] = useState( 0 );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( '' );
	const [ split, setSplit ] = useState( 50 );
	const { format, quality, strong, exif } = settings;

	useEffect( () => {
		if ( ! id ) {
			return undefined;
		}
		let alive = true;
		
		setBusy( true );
		setError( '' );
		const timer = window.setTimeout( () => {
			imagesApi
				.preview( id, { format, quality, strong, exif } )
				.then( ( next ) => {
					if ( alive ) {
						setPreview( next );
						setShownFor( id );
					}
				} )
				.catch( ( e ) => alive && setError( errorText( e ) ) )
				.finally( () => alive && setBusy( false ) );
		}, 500 );
		return () => {
			alive = false;
			window.clearTimeout( timer );
		};
	}, [ id, format, quality, strong, exif ] );

	const options: SelectOption[] = items.map( ( item ) => ( {
		value: String( item.id ),
		label: item.title,
		image: item.thumb || undefined,
	} ) );
	if ( id && ! items.some( ( item ) => item.id === id ) ) {
		options.unshift( {
			value: String( id ),
			label: preview?.title ?? `#${ id }`,
		} );
	}

	return (
		<Card
			title={ __( 'Preview', 'blubiq' ) }
			sub={ __(
				'The chosen image actually encoded with the choices above, even before saving them. Drag the slider to compare before and after.',
				'blubiq'
			) }
		>
			{ ! items.length && ! id ? (
				<p className="zz-px-muted">
					{ __(
						'Upload a JPEG or PNG image to the media library to try.',
						'blubiq'
					) }
				</p>
			) : (
				<Select
					label={ __( 'Image', 'blubiq' ) }
					value={ String( id ) }
					options={ options }
					onChange={ ( value ) => onPick( Number( value ) ) }
				/>
			) }
			{ error && (
				<Notice status="error" isDismissible={ false }>
					<p>{ error }</p>
				</Notice>
			) }
			{ !! id && busy && shownFor !== id && (
				<LoadingPill
					center
					label={ __( 'Preparing the preview…', 'blubiq' ) }
				/>
			) }
			{ busy && preview && shownFor === id && (
				<LoadingPill label={ __( 'Updating…', 'blubiq' ) } />
			) }
			{ preview && shownFor === id && (
				<>
					<div
						className={ `zz-compare${ busy ? ' is-busy' : '' }` }
						style={
							{
								'--zz-split': `${ split }%`,
							} as React.CSSProperties
						}
					>
						<img
							src={ preview.before.src }
							alt={ __( 'Before', 'blubiq' ) }
						/>
						<img
							className="zz-compare__after"
							src={ preview.after.src }
							alt={ __( 'After', 'blubiq' ) }
						/>
						<span className="zz-compare__line" aria-hidden="true" />
						<span className="zz-compare__tag is-before">
							{ __( 'Before', 'blubiq' ) } ·{ ' ' }
							{ preview.before.format.toUpperCase() }
						</span>
						<span className="zz-compare__tag is-after">
							{ __( 'After', 'blubiq' ) } ·{ ' ' }
							{ preview.after.format.toUpperCase() }
						</span>
						<input
							type="range"
							min={ 0 }
							max={ 100 }
							step={ 0.5 }
							value={ split }
							aria-label={ __(
								'Compare before and after',
								'blubiq'
							) }
							onChange={ ( event ) =>
								setSplit( Number( event.target.value ) )
							}
						/>
					</div>
					<div className="zz-cache-kpis is-compact">
						<div>
							<span>{ __( 'Before', 'blubiq' ) }</span>
							<strong>{ bytes( preview.before.size ) }</strong>
							<em>
								{ preview.before.width }×
								{ preview.before.height }
							</em>
						</div>
						<div>
							<span>{ __( 'After', 'blubiq' ) }</span>
							<strong>{ bytes( preview.after.size ) }</strong>
							<em>{ preview.after.format.toUpperCase() }</em>
						</div>
						<div>
							<span>{ __( 'Savings', 'blubiq' ) }</span>
							<strong
								className={
									preview.saved > 0 ? 'is-ok' : 'is-warn'
								}
							>
								{ preview.saved > 0
									? `−${ preview.saved }%`
									: `+${ Math.abs( preview.saved ) }%` }
							</strong>
							<em>
								{ preview.saved > 0
									? __( 'at this size', 'blubiq' )
									: __(
											'it weighs more: the original will stay',
											'blubiq'
										) }
							</em>
						</div>
					</div>
				</>
			) }
		</Card>
	);
}

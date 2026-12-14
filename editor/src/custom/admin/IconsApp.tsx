










import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, TextControl } from '@wordpress/components';
import { __, _n, sprintf } from '../../i18n';
import { errorText } from '../../fonts/admin/api';
import { Notice, Pill } from '../../fonts/admin/parts';
import type { Notify } from '../../fonts/admin/FamilyCard';
import {
	type CustomIcon,
	type IconSetDetail,
	type IconSetPreview,
	type IconSetSource,
	normalize,
	searchSetIcons,
	type SetIcon,
	type SvgUploadState,
	titleFromFile,
	usageText,
} from '../../inspector/icons';
import { zzConfirm } from '../../ui/confirm';
import { SearchField } from '../../ui/controls';
import { CopyTip, useCopied } from '../../ui/CopyButton';
import { Icon } from '../../ui/Icon';
import { ToggleControl } from '../../ui/Switch';
import { Toast, useToast } from '../../ui/Toast';
import { Tooltip } from '../../ui/Tooltip';
import { type CustomAdminConfig, iconsApi, type SetsState } from './api';
import { Skeleton } from '../../ui/Loader';

 
const sourceLabel = ( source: IconSetSource ): string =>
	( {
		icomoon: 'IcoMoon',
		fontello: 'Fontello',
		fontastic: 'Fontastic',
		iconify: 'Iconify',
		svgfont: __( 'SVG fonts', 'blubiq' ),
		svg: 'SVG',
	} )[ source ] ?? 'SVG';

 
const nameFromFile = ( file: string ): string =>
	file
		.replace( /\.(zip|json)$/i, '' )
		.replace( /[-_]+/g, ' ' )
		.trim()
		.slice( 0, 60 );






const carriesFiles = ( transfer: DataTransfer | null ): boolean =>
	Array.from( transfer?.types ?? [] ).includes( 'Files' );









function IconTile( {
	code,
	children,
}: {
	code: string;
	children: React.ReactNode;
} ) {
	const { copied, failed, copy } = useCopied();
	return (
		<CopyTip
			label={ sprintf(
				/* translators: %s: Icon code. */
				__( '%s · click to copy the code', 'blubiq' ),
				code
			) }
			copied={ copied }
			failed={ failed }
		>
			<button
				type="button"
				className={ `zz-icons-grid__item${ copied ? ' zz-copied' : '' }` }
				onClick={ () => void copy( code ) }
			>
				{ children }
			</button>
		</CopyTip>
	);
}

export function IconsApp( { config }: { config: CustomAdminConfig } ) {
	const [ state, setState ] = useState< SetsState | null >( null );
	const [ single, setSingle ] = useState< CustomIcon[] | null >( null );
	const [ failed, setFailed ] = useState( '' );
	const [ toast, notify, closeToast ] = useToast();

	const load = useCallback( () => {
		setFailed( '' );
		iconsApi
			.sets()
			.then( setState )
			.catch( ( e ) => setFailed( errorText( e ) ) );
		iconsApi
			.single()
			.then( setSingle )
			.catch( () => setSingle( [] ) );
	}, [] );
	useEffect( load, [ load ] );

	const upload: SvgUploadState = state?.upload ?? config.svgUpload;
	const sets = useMemo(
		() =>
			[ ...( state?.sets ?? [] ) ].sort(
				( a, b ) => b.created - a.created
			),
		[ state ]
	);

	if ( ! state ) {
		return (
			<div className="zz-fonts zz-icons">
				{ failed ? (
					<div
						className="zz-fonts-card zz-fonts__failed"
						role="alert"
					>
						<p>
							{ __( 'I can’t read the icons.', 'blubiq' ) }{ ' ' }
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
						label={ __( 'Loading the icons…', 'blubiq' ) }
					/>
				) }
			</div>
		);
	}

	const replaceSets = ( next: IconSetPreview[] ) =>
		setState( ( current ) =>
			current ? { ...current, sets: next } : current
		);

	return (
		<div className="zz-fonts zz-icons">
			{ ! upload.allowed && <SvgOff upload={ upload } /> }

			<SetUpload
				disabled={ ! upload.allowed }
				zip={ state.limits.zip }
				full={ state.sets.length >= state.limits.sets }
				onUploaded={ ( result ) => {
					replaceSets( result.sets );
					notify(
						sprintf(
							/* translators: 1: Set name, 2: Number of icons. */
							_n(
								'Set “%1$s” uploaded: %2$d icon',
								'Set “%1$s” uploaded: %2$d icons',
								result.set.count,
								'blubiq'
							),
							result.set.name,
							result.set.count
						)
					);
				} }
			/>

			<section
				className="zz-fonts__section"
				aria-labelledby="zz-icons-sets-title"
			>
				<div className="zz-fonts__section-head">
					<h3 id="zz-icons-sets-title" className="zz-fonts__title">
						{ __( 'Icon sets', 'blubiq' ) }
					</h3>
					{ sets.length > 0 && (
						<span className="zz-fonts__count">{ sets.length }</span>
					) }
				</div>
				{ sets.length ? (
					<div className="zz-fonts__list">
						{ sets.map( ( set ) => (
							<SetCard
								key={ set.id }
								set={ set }
								canUpload={ upload.allowed }
								onSets={ replaceSets }
								notify={ notify }
							/>
						) ) }
					</div>
				) : (
					<div className="zz-fonts-empty zz-view-in">
						<Icon name="layers" size={ 22 } />
						<p>
							{ __(
								'You haven’t uploaded any icon sets yet. Download your set from Fontello, IcoMoon or Fontastic (the zip, as it is) or put the icons’ SVG files in a zip, then upload it above.',
								'blubiq'
							) }
						</p>
					</div>
				) }
			</section>

			<SingleIcons
				icons={ single }
				canUpload={ upload.allowed }
				onIcons={ setSingle }
				notify={ notify }
			/>

			<Toast toast={ toast } onClose={ closeToast } />
		</div>
	);
}








function SvgOff( { upload }: { upload: SvgUploadState } ) {
	return (
		<Notice
			tone="warn"
			title={
				upload.enabled
					? __( 'Your user can’t upload SVGs', 'blubiq' )
					: __( 'SVG uploads are off', 'blubiq' )
			}
		>
			<p>
				{ upload.enabled
					? __(
							'In Settings › Media and SVG, only administrators upload SVGs. Icons already uploaded stay and can be used.',
							'blubiq'
						)
					: __(
							'Icons are SVGs: to upload them, turn on SVGs in Settings › Media and SVG. Icons already uploaded stay and can be used.',
							'blubiq'
						) }{ ' ' }
				{ upload.settingsUrl && (
					<a href={ upload.settingsUrl } data-zz-open="media">
						{ __( 'Open Media and SVG', 'blubiq' ) }
					</a>
				) }
			</p>
		</Notice>
	);
}











function SetUpload( {
	disabled,
	zip,
	full,
	onUploaded,
}: {
	disabled: boolean;
	zip: boolean;
	full: boolean;
	onUploaded: (
		result: Awaited< ReturnType< typeof iconsApi.upload > >
	) => void;
} ) {
	const input = useRef< HTMLInputElement >( null );
	const depth = useRef( 0 );
	const [ dragging, setDragging ] = useState( false );
	const [ file, setFile ] = useState< File | null >( null );
	const [ name, setName ] = useState( '' );
	const [ color, setColor ] = useState( true );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( '' );
	const [ skipped, setSkipped ] = useState( 0 );
	const enabled = ! disabled && ! full && ! busy;

	const choose = ( list: File[] ) => {
		const chosen = list[ 0 ];
		if ( ! chosen || ! enabled ) {
			return;
		}
		setError( '' );
		setSkipped( 0 );
		if ( ! /\.(zip|json)$/i.test( chosen.name ) ) {
			setError(
				__(
					'Upload the set’s zip (or IcoMoon’s selection.json, or Iconify’s JSON). Standalone SVG icons go in “Other”, below.',
					'blubiq'
				)
			);
			return;
		}
		setFile( chosen );
		setName( nameFromFile( chosen.name ) );
	};
	const send = async () => {
		if ( ! file ) {
			return;
		}
		setBusy( true );
		setError( '' );
		try {
			const result = await iconsApi.upload( file, name.trim(), color );
			setFile( null );
			setName( '' );
			setSkipped( result.skipped );
			onUploaded( result );
		} catch ( e ) {
			setError(
				errorText(
					e,
					__(
						'The server didn’t accept the file: it may be too large.',
						'blubiq'
					)
				)
			);
		} finally {
			setBusy( false );
			if ( input.current ) {
				input.current.value = '';
			}
		}
	};

	return (
		<div className="zz-fonts-upload">
			<div
				className={ `zz-fonts-drop${ dragging ? ' is-dragging' : '' }${
					busy ? ' is-busy' : ''
				}${ enabled ? '' : ' is-disabled' }` }
				aria-busy={ busy }
				onDragEnter={ ( event ) => {
					if ( ! carriesFiles( event.dataTransfer ) || ! enabled ) {
						return;
					}
					event.preventDefault();
					depth.current += 1;
					setDragging( true );
				} }
				onDragOver={ ( event ) => {
					if ( ! carriesFiles( event.dataTransfer ) ) {
						return;
					}
					event.preventDefault();
					event.dataTransfer.dropEffect = enabled ? 'copy' : 'none';
				} }
				onDragLeave={ () => {
					depth.current = Math.max( 0, depth.current - 1 );
					if ( ! depth.current ) {
						setDragging( false );
					}
				} }
				onDrop={ ( event ) => {
					event.preventDefault();
					depth.current = 0;
					setDragging( false );
					choose( Array.from( event.dataTransfer.files ) );
				} }
			>
				<span className="zz-fonts-drop__icon">
					<Icon name="upload" size={ 26 } />
				</span>
				<span className="zz-fonts-drop__title">
					{ dragging
						? __( 'Drop the file here', 'blubiq' )
						: __( 'Drag the icon set’s zip here', 'blubiq' ) }
				</span>
				<span className="zz-fonts-drop__sub">
					{ __(
						'Fontello, IcoMoon, Fontastic, Iconify, or a zip of SVG files (from Figma, from an icon collection…). blubiq recognizes the format by itself.',
						'blubiq'
					) }
				</span>
				<Button
					variant="primary"
					className="zz-fonts-drop__button"
					disabled={ ! enabled }
					onClick={ () => input.current?.click() }
				>
					<Icon name="upload" size={ 16 } />
					{ __( 'Choose the file', 'blubiq' ) }
				</Button>
				<input
					ref={ input }
					type="file"
					hidden
					accept=".zip,.json,application/zip,application/json"
					onChange={ ( event ) =>
						choose( Array.from( event.target.files ?? [] ) )
					}
				/>
			</div>

			{ file && (
				<div className="zz-fonts-card zz-icons-new zz-view-in">
					<p className="zz-icons-new__file">
						<Icon name="file-text" size={ 16 } />
						<span>{ file.name }</span>
					</p>
					<div className="zz-icons-new__fields">
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Set name', 'blubiq' ) }
							help={ __(
								'You see it in the editor, in “Your icons”. You can change it whenever you want.',
								'blubiq'
							) }
							value={ name }
							maxLength={ 60 }
							onChange={ setName }
							onKeyDown={ ( event: React.KeyboardEvent ) => {
								if ( event.key === 'Enter' ) {
									event.preventDefault();
									void send();
								}
							} }
						/>
						<ToggleControl
							label={ __( 'Use the text color', 'blubiq' ) }
							help={ __(
								'Icons take the color of the nearby text. Turn it off for multicolor sets.',
								'blubiq'
							) }
							checked={ color }
							onChange={ setColor }
						/>
					</div>
					<div className="zz-icons-new__actions">
						<Button
							variant="tertiary"
							disabled={ busy }
							onClick={ () => {
								setFile( null );
								setError( '' );
							} }
						>
							{ __( 'Cancel', 'blubiq' ) }
						</Button>
						<Button
							variant="primary"
							isBusy={ busy }
							disabled={ busy }
							onClick={ () => void send() }
						>
							{ busy
								? __( 'Uploading the set…', 'blubiq' )
								: __( 'Upload the set', 'blubiq' ) }
						</Button>
					</div>
				</div>
			) }

			{ error && (
				<p className="zz-fonts__error" role="alert">
					{ error }
				</p>
			) }
			{ skipped > 0 && (
				<p className="zz-fonts__muted" role="status">
					{ sprintf(
						/* translators: %d: Icons not loaded. */
						_n(
							'%d icon in the file couldn’t be used (empty, invalid or over the limits): it was skipped.',
							'%d icons in the file couldn’t be used (empty, invalid or over the limits): they were skipped.',
							skipped,
							'blubiq'
						),
						skipped
					) }
				</p>
			) }

			<ul className="zz-fonts-upload__limits">
				<li>
					{ __(
						'Fontello: “Download webfont”. IcoMoon: “Download” the font (or just selection.json). Fontastic: “Download” the kit. Iconify: the collection’s JSON.',
						'blubiq'
					) }
				</li>
				<li>
					{ __(
						'Up to 15 MB and 2,000 icons per set, 50 sets. Each icon becomes a clean SVG: no scripts, links or images.',
						'blubiq'
					) }
				</li>
				{ ! zip && (
					<li className="is-warning">
						{ __(
							'Zips can’t be uploaded here: the server is missing PHP’s ZipArchive. Upload IcoMoon’s selection.json, Iconify’s JSON or the SVG icons one by one.',
							'blubiq'
						) }
					</li>
				) }
				{ full && (
					<li className="is-warning">
						{ __(
							'You’ve reached the maximum number of sets: delete one to upload another.',
							'blubiq'
						) }
					</li>
				) }
			</ul>
		</div>
	);
}












function SetCard( {
	set,
	canUpload,
	onSets,
	notify,
}: {
	set: IconSetPreview;
	canUpload: boolean;
	onSets: ( sets: IconSetPreview[] ) => void;
	notify: Notify;
} ) {
	const [ renaming, setRenaming ] = useState( false );
	const [ name, setName ] = useState( set.name );
	const [ busy, setBusy ] = useState( '' );
	const [ all, setAll ] = useState< IconSetDetail | null >( null );
	const [ open, setOpen ] = useState( false );
	const [ query, setQuery ] = useState( '' );
	const replace = useRef< HTMLInputElement >( null );

	const icons: SetIcon[] = open && all ? all.icons : set.preview;
	const found = useMemo(
		() => ( open ? searchSetIcons( icons, query ) : icons ),
		[ open, icons, query ]
	);

	const refresh = async () => onSets( ( await iconsApi.sets() ).sets );

	const saveName = async () => {
		const next = name.trim();
		if ( ! next || next === set.name ) {
			setRenaming( false );
			setName( set.name );
			return;
		}
		setBusy( 'rename' );
		try {
			await iconsApi.rename( set.id, next );
			await refresh();
			setRenaming( false );
			notify( __( 'Set name saved', 'blubiq' ) );
		} catch ( e ) {
			notify( errorText( e ), 'error' );
		} finally {
			setBusy( '' );
		}
	};

	const showAll = async () => {
		if ( open ) {
			setOpen( false );
			return;
		}
		if ( ! all ) {
			setBusy( 'all' );
			try {
				setAll( await iconsApi.set( set.id ) );
			} catch ( e ) {
				notify( errorText( e ), 'error' );
				setBusy( '' );
				return;
			}
			setBusy( '' );
		}
		setOpen( true );
	};

	const update = async ( file: File | undefined ) => {
		if ( ! file ) {
			return;
		}
		setBusy( 'replace' );
		try {
			const result = await iconsApi.upload( file, '', set.color, set.id );
			setAll( null );
			setOpen( false );
			onSets( result.sets );
			notify(
				sprintf(
					/* translators: 1: Set name, 2: Number of icons. */
					_n(
						'Set “%1$s” updated: %2$d icon',
						'Set “%1$s” updated: %2$d icons',
						result.set.count,
						'blubiq'
					),
					result.set.name,
					result.set.count
				)
			);
		} catch ( e ) {
			notify( errorText( e ), 'error' );
		} finally {
			setBusy( '' );
			if ( replace.current ) {
				replace.current.value = '';
			}
		}
	};

	const remove = async () => {
		const usage = await iconsApi
			.usage( { set: set.id } )
			.catch( () => null );
		if (
			! ( await zzConfirm( {
				title: sprintf(
					/* translators: %s: Set name. */
					__( 'Delete the set “%s”?', 'blubiq' ),
					set.name
				),
				text: usage
					? usageText( usage, true )
					: __(
							'Where they’re used, its icons will no longer appear.',
							'blubiq'
						),
				confirmLabel: __( 'Delete the set', 'blubiq' ),
				tone: 'danger',
			} ) )
		) {
			return;
		}
		setBusy( 'delete' );
		try {
			await iconsApi.remove( set.id );
			await refresh();
			notify( __( 'Set deleted', 'blubiq' ) );
		} catch ( e ) {
			notify( errorText( e ), 'error' );
			setBusy( '' );
		}
	};

	return (
		<article className="zz-fonts-card zz-icons-set" aria-busy={ !! busy }>
			<header className="zz-icons-set__head">
				<div className="zz-icons-set__title">
					{ renaming ? (
						<div className="zz-icons-set__rename">
							<TextControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={ __( 'Set name', 'blubiq' ) }
								hideLabelFromVision
								value={ name }
								maxLength={ 60 }
								onChange={ setName }
								onKeyDown={ ( event: React.KeyboardEvent ) => {
									if ( event.key === 'Enter' ) {
										event.preventDefault();
										void saveName();
									} else if ( event.key === 'Escape' ) {
										setRenaming( false );
										setName( set.name );
									}
								} }
							/>
							<Button
								variant="primary"
								size="compact"
								isBusy={ busy === 'rename' }
								disabled={ !! busy }
								onClick={ () => void saveName() }
							>
								{ __( 'Save', 'blubiq' ) }
							</Button>
						</div>
					) : (
						<h4 className="zz-fonts__subtitle">{ set.name }</h4>
					) }
					<div className="zz-icons-set__meta">
						<Pill tone="info">{ sourceLabel( set.source ) }</Pill>
						<Pill>
							{ sprintf(
								/* translators: %d: Number of icons. */
								_n(
									'%d icon',
									'%d icons',
									set.count,
									'blubiq'
								),
								set.count
							) }
						</Pill>
						<Tooltip
							text={ __(
								'The code of its icons: it doesn’t change if you rename the set.',
								'blubiq'
							) }
						>
							<code>{ `${ set.prefix }:…` }</code>
						</Tooltip>
					</div>
				</div>
				<div className="zz-icons-set__actions">
					{ ! renaming && (
						<Tooltip text={ __( 'Rename', 'blubiq' ) }>
							<button
								type="button"
								className="zz-fonts-icon-button"
								aria-label={ sprintf(
									/* translators: %s: Set name. */
									__( 'Rename the set %s', 'blubiq' ),
									set.name
								) }
								disabled={ !! busy }
								onClick={ () => setRenaming( true ) }
							>
								<Icon name="pencil" size={ 16 } />
							</button>
						</Tooltip>
					) }
					<Tooltip
						text={
							canUpload
								? __(
										'Update: upload the new version of the zip. Icons with the same name stay where they are.',
										'blubiq'
									)
								: __(
										'To update it you need SVGs turned on in Media and SVG.',
										'blubiq'
									)
						}
					>
						<button
							type="button"
							className={ `zz-fonts-icon-button${
								'replace' === busy ? ' zz-is-loading' : ''
							}` }
							aria-label={ sprintf(
								/* translators: %s: Set name. */
								__( 'Update the set %s', 'blubiq' ),
								set.name
							) }
							disabled={ !! busy || ! canUpload }
							onClick={ () => replace.current?.click() }
						>
							{ busy !== 'replace' && (
								<Icon name="refresh" size={ 16 } />
							) }
						</button>
					</Tooltip>
					<Tooltip text={ __( 'Delete', 'blubiq' ) }>
						<button
							type="button"
							className="zz-fonts-icon-button is-danger"
							aria-label={ sprintf(
								/* translators: %s: Set name. */
								__( 'Delete the set %s', 'blubiq' ),
								set.name
							) }
							disabled={ !! busy }
							onClick={ () => void remove() }
						>
							<Icon name="trash" size={ 16 } />
						</button>
					</Tooltip>
					<input
						ref={ replace }
						type="file"
						hidden
						accept=".zip,.json,application/zip,application/json"
						onChange={ ( event ) =>
							void update( event.target.files?.[ 0 ] )
						}
					/>
				</div>
			</header>

			{ open && (
				<div className="zz-icons-set__search">
					<SearchField
						value={ query }
						onChange={ setQuery }
						label={ __(
							'Search for an icon in the set',
							'blubiq'
						) }
						placeholder={ __( 'Search by name…', 'blubiq' ) }
					/>
				</div>
			) }
			{ found.length ? (
				<div className="zz-icons-grid">
					{ found.map( ( icon ) => (
						<IconTile key={ icon.code } code={ icon.code }>
							<span
								className="zz-icons-grid__svg"
								dangerouslySetInnerHTML={ {
									__html: icon.svg,
								} }
							/>
							<span className="zz-icons-grid__name">
								{ icon.name }
							</span>
						</IconTile>
					) ) }
				</div>
			) : (
				<p className="zz-fonts__muted">
					{ __( 'No icons found.', 'blubiq' ) }
				</p>
			) }
			{ set.count > set.preview.length && (
				<div className="zz-icons-set__more">
					<Button
						variant="secondary"
						isBusy={ busy === 'all' }
						disabled={ busy === 'all' }
						onClick={ () => void showAll() }
					>
						{ open
							? __( 'Show less', 'blubiq' )
							: sprintf(
									/* translators: %d: Number of icons. */
									__( 'Show all and search (%d)', 'blubiq' ),
									set.count
								) }
					</Button>
				</div>
			) }
			{ set.count <= set.preview.length && ! open && set.count > 8 && (
				<div className="zz-icons-set__more">
					<Button variant="tertiary" onClick={ () => void showAll() }>
						{ __( 'Search the set', 'blubiq' ) }
					</Button>
				</div>
			) }
		</article>
	);
}












function SingleIcons( {
	icons,
	canUpload,
	onIcons,
	notify,
}: {
	icons: CustomIcon[] | null;
	canUpload: boolean;
	onIcons: ( icons: CustomIcon[] ) => void;
	notify: Notify;
} ) {
	const input = useRef< HTMLInputElement >( null );
	const [ color, setColor ] = useState( true );
	const [ busy, setBusy ] = useState( 0 );
	const [ errors, setErrors ] = useState< string[] >( [] );
	const [ query, setQuery ] = useState( '' );
	const found = useMemo( () => {
		const words = normalize( query ).split( /\s+/ ).filter( Boolean );
		return ( icons ?? [] ).filter( ( icon ) => {
			const text = normalize( `${ icon.title } ${ icon.name }` );
			return words.every( ( word ) => text.includes( word ) );
		} );
	}, [ icons, query ] );

	const add = async ( files: File[] ) => {
		const svgs = files.filter( ( file ) => /\.svg$/i.test( file.name ) );
		if ( ! svgs.length || ! canUpload ) {
			return;
		}
		setBusy( svgs.length );
		const failed: string[] = [];
		let added = 0;
		for ( const file of svgs ) {
			try {
				await iconsApi.addSingle( {
					title: titleFromFile( file.name ),
					svg: await file.text(),
					currentColor: color,
				} );
				added++;
			} catch ( e ) {
				failed.push( `${ file.name }: ${ errorText( e ) }` );
			}
		}
		setErrors( failed );
		setBusy( 0 );
		if ( input.current ) {
			input.current.value = '';
		}
		onIcons( await iconsApi.single().catch( () => icons ?? [] ) );
		if ( added ) {
			notify(
				sprintf(
					/* translators: %d: Number of icons. */
					_n(
						'%d icon uploaded',
						'%d icons uploaded',
						added,
						'blubiq'
					),
					added
				)
			);
		}
	};

	const remove = async ( icon: CustomIcon ) => {
		const usage = await iconsApi
			.usage( { code: icon.name } )
			.catch( () => null );
		if (
			! ( await zzConfirm( {
				title: sprintf(
					/* translators: %s: Icon name. */
					__( 'Delete the icon “%s”?', 'blubiq' ),
					icon.title
				),
				text: usage
					? usageText( usage )
					: __(
							'Where it’s used, it will no longer appear.',
							'blubiq'
						),
				confirmLabel: __( 'Delete', 'blubiq' ),
				tone: 'danger',
			} ) )
		) {
			return;
		}
		try {
			await iconsApi.removeSingle( icon.name );
			onIcons( ( icons ?? [] ).filter( ( item ) => item !== icon ) );
			notify( __( 'Icon deleted', 'blubiq' ) );
		} catch ( e ) {
			notify( errorText( e ), 'error' );
		}
	};

	return (
		<section
			className="zz-fonts__section"
			aria-labelledby="zz-icons-single-title"
		>
			<div className="zz-fonts__section-head">
				<h3 id="zz-icons-single-title" className="zz-fonts__title">
					{ __( 'Other: single icons', 'blubiq' ) }
				</h3>
				{ !! icons?.length && (
					<span className="zz-fonts__count">{ icons.length }</span>
				) }
			</div>
			<div className="zz-fonts-card zz-icons-single">
				<p className="zz-fonts__muted">
					{ __(
						'SVG icons uploaded one by one: in the editor they’re in “Your icons › Other”, together with those uploaded from there with “Upload SVG”.',
						'blubiq'
					) }
				</p>
				<div className="zz-icons-single__upload">
					<Button
						variant="secondary"
						isBusy={ busy > 0 }
						disabled={ ! canUpload || busy > 0 }
						onClick={ () => input.current?.click() }
					>
						<Icon name="upload" size={ 16 } />
						{ busy > 0
							? sprintf(
									/* translators: %d: Number of files. */
									_n(
										'Uploading %d icon…',
										'Uploading %d icons…',
										busy,
										'blubiq'
									),
									busy
								)
							: __( 'Upload SVG', 'blubiq' ) }
					</Button>
					<ToggleControl
						label={ __( 'Use the text color', 'blubiq' ) }
						checked={ color }
						onChange={ setColor }
						disabled={ ! canUpload }
					/>
					<input
						ref={ input }
						type="file"
						hidden
						multiple
						accept=".svg,image/svg+xml"
						onChange={ ( event ) =>
							void add( Array.from( event.target.files ?? [] ) )
						}
					/>
				</div>
				{ errors.length > 0 && (
					<ul className="zz-fonts__error zz-icons-single__errors">
						{ errors.map( ( error ) => (
							<li key={ error }>{ error }</li>
						) ) }
					</ul>
				) }
				{ icons === null && (
					<Skeleton
						shape="cards"
						count={ 6 }
						label={ __( 'Loading the icons…', 'blubiq' ) }
					/>
				) }
				{ !! icons?.length && icons.length > 8 && (
					<SearchField
						value={ query }
						onChange={ setQuery }
						label={ __( 'Search for an icon', 'blubiq' ) }
						placeholder={ __( 'Search by name…', 'blubiq' ) }
					/>
				) }
				{ !! icons?.length && (
					<div className="zz-icons-grid is-deletable">
						{ found.map( ( icon ) => (
							<div
								key={ icon.name }
								className="zz-icons-grid__cell"
							>
								<IconTile code={ icon.name }>
									<span
										className="zz-icons-grid__svg"
										dangerouslySetInnerHTML={ {
											__html: icon.svg,
										} }
									/>
									<span className="zz-icons-grid__name">
										{ icon.title }
									</span>
								</IconTile>
								<button
									type="button"
									className="zz-icons-grid__delete"
									aria-label={ sprintf(
										/* translators: %s: Icon name. */
										__( 'Delete %s', 'blubiq' ),
										icon.title
									) }
									onClick={ () => void remove( icon ) }
								>
									<Icon name="trash" size={ 13 } />
								</button>
							</div>
						) ) }
					</div>
				) }
				{ icons?.length === 0 && (
					<p className="zz-fonts__muted">
						{ __( 'No single icons uploaded.', 'blubiq' ) }
					</p>
				) }
			</div>
		</section>
	);
}

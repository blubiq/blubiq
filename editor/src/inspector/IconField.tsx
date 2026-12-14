










import { createElement, useEffect, useMemo, useState } from 'react';
import { Button } from '../ui/Button';
import { FormFileUpload } from '../ui/Links';
import { Modal } from '../ui/Modal';
import { Notice } from '../ui/Notice';
import { TextControl } from '../ui/TextControl';
import { ToggleControl } from '../ui/Switch';
import { __, _n, sprintf, _x } from '../i18n';
import { Choice, SearchField, Tabs } from '../ui/controls';
import { zzConfirm } from '../ui/confirm';
import { Icon } from '../ui/Icon';
import { Select } from '../ui/Select';
import { Tooltip } from '../ui/Tooltip';
import {
	addCustomIcon,
	type CustomIcon,
	deleteCustomIcon,
	FA_SETS,
	type FaIcon,
	faIcon,
	type FaProResponse,
	type FaSet,
	type FontAwesomeCatalog,
	type IconSetDetail,
	type IconSetSummary,
	iconExists,
	type IconNodes,
	iconUsage,
	type IconifyResponse,
	isFaProSet,
	isFaSet,
	isIconifySet,
	isRemoteSet,
	isUploadedSet,
	listCustomIcons,
	listIconSets,
	loadFontAwesome,
	loadIconSet,
	loadLucide,
	type LucideCatalog,
	normalize,
	remoteSvgs,
	searchFontAwesomePro,
	searchIconify,
	searchIcons,
	searchSetIcons,
	type SvgUploadState,
	titleFromFile,
	usageText,
} from './icons';
import { editorConfig } from '../config';
import './icon-picker.css';
import { Skeleton } from '../ui/Loader';

 
const PAGE = 240;

let customCache: Promise< CustomIcon[] > | null = null;
const listeners = new Set< ( icons: CustomIcon[] ) => void >();

 
function useCustomIcons(): [ CustomIcon[] | null, () => void ] {
	const [ icons, setIcons ] = useState< CustomIcon[] | null >( null );
	useEffect( () => {
		let active = true;
		const update = ( next: CustomIcon[] ) => active && setIcons( next );
		listeners.add( update );
		customCache ??= listCustomIcons().catch( () => {
			customCache = null;
			return [];
		} );
		customCache.then( update );
		return () => {
			active = false;
			listeners.delete( update );
		};
	}, [] );
	const reload = () => {
		customCache = listCustomIcons().catch( () => [] );
		customCache.then( ( next ) =>
			listeners.forEach( ( listener ) => listener( next ) )
		);
	};
	return [ icons, reload ];
}

let setsCache: Promise< IconSetSummary[] > | null = null;






function useIconSets(): IconSetSummary[] {
	const [ sets, setSets ] = useState< IconSetSummary[] >(
		() => editorConfig()?.iconSets ?? []
	);
	useEffect( () => {
		let active = true;
		setsCache ??= listIconSets()
			.then( ( response ) => response.sets )
			.catch( () => {
				setsCache = null;
				return editorConfig()?.iconSets ?? [];
			} );
		setsCache.then( ( next ) => active && setSets( next ) );
		return () => {
			active = false;
		};
	}, [] );
	return sets;
}







function useRemoteSvg( value: string ): string | undefined {
	const [ svg, setSvg ] = useState< { code: string; svg?: string } >( {
		code: value,
	} );
	useEffect( () => {
		if ( ! value || ! isRemoteSet( value.split( ':' )[ 0 ] ) ) {
			return;
		}
		let active = true;
		remoteSvgs( [ value ] ).then(
			( found ) =>
				active && setSvg( { code: value, svg: found[ value ] } )
		);
		return () => {
			active = false;
		};
	}, [ value ] );
	return svg.code === value ? svg.svg : undefined;
}

 
const svgUpload = (): SvgUploadState =>
	editorConfig()?.svgUpload ?? {
		enabled: false,
		allowed: false,
		settingsUrl: '',
	};

 
function useCatalog< T >( load: () => Promise< T >, needed = true ): T | null {
	const [ catalog, setCatalog ] = useState< T | null >( null );
	useEffect( () => {
		if ( ! needed ) {
			return;
		}
		let active = true;
		load()
			.then( ( loaded ) => active && setCatalog( loaded ) )
			.catch( () => {} );
		return () => {
			active = false;
		};
	}, [ load, needed ] );
	return catalog;
}

function LucideSvg( { nodes }: { nodes: IconNodes } ) {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={ 2 }
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
			focusable="false"
		>
			{ nodes.map( ( [ tag, attributes ], index ) =>
				createElement( tag, { key: index, ...attributes } )
			) }
		</svg>
	);
}

 
function FaSvg( { icon }: { icon: FaIcon } ) {
	return (
		<svg
			viewBox={ `0 0 ${ icon[ 0 ] } 512` }
			fill="currentColor"
			aria-hidden="true"
			focusable="false"
			
			overflow="visible"
		>
			<path d={ icon[ 1 ] } />
		</svg>
	);
}

 
function CustomSvg( { icon }: { icon: Pick< CustomIcon, 'svg' > } ) {
	return (
		<span
			className="zz-icon-preview__custom"
			dangerouslySetInnerHTML={ { __html: icon.svg } }
		/>
	);
}

function IconPreview( {
	name,
	lucide,
	fontAwesome,
	custom,
	remote,
}: {
	name: string;
	lucide: LucideCatalog | null;
	fontAwesome: FontAwesomeCatalog | null;
	custom: CustomIcon[] | null;
	 
	remote?: string;
} ) {
	const [ set, id ] = name.split( ':' );
	const nodes = set === 'lucide' ? lucide?.nodes[ id ] : undefined;
	const fa =
		isFaSet( set ) && fontAwesome
			? faIcon( fontAwesome, set, id )
			: undefined;
	const icon =
		set === 'custom'
			? custom?.find( ( item ) => item.name === name )
			: undefined;
	return (
		<span className="zz-icon-preview">
			{ nodes && <LucideSvg nodes={ nodes } /> }
			{ fa && <FaSvg icon={ fa } /> }
			{ icon && <CustomSvg icon={ icon } /> }
			{ remote && isRemoteSet( set ) && (
				<CustomSvg icon={ { svg: remote } } />
			) }
		</span>
	);
}

interface PickerProps {
	value: string;
	lucide: LucideCatalog | null;
	custom: CustomIcon[] | null;
	reloadCustom: () => void;
	onPick: ( name: string ) => void;
	onClose: () => void;
}

 
interface GridIcon {
	code: string;
	name: string;
	svg: string;
}











function SvgGrid( {
	icons,
	value,
	query,
	onPick,
}: {
	icons: GridIcon[];
	value: string;
	query: string;
	onPick: ( code: string ) => void;
} ) {
	const [ shown, setShown ] = useState( PAGE );
	useEffect( () => setShown( PAGE ), [ query ] );
	const list = useMemo( () => {
		const chosen = icons.find( ( icon ) => icon.code === value );
		return ! query.trim() && chosen
			? [ chosen, ...icons.filter( ( icon ) => icon !== chosen ) ]
			: icons;
	}, [ icons, value, query ] );
	return (
		<>
			<div className="zz-icon-picker__grid">
				{ list.slice( 0, shown ).map( ( icon ) => (
					<Tooltip key={ icon.code } text={ icon.code } contents>
						<button
							type="button"
							className="zz-icon-picker__item"
							aria-pressed={ value === icon.code }
							onClick={ () => onPick( icon.code ) }
						>
							<CustomSvg icon={ icon } />
							<span>{ icon.name }</span>
						</button>
					</Tooltip>
				) ) }
			</div>
			{ list.length > shown && (
				<Button
					variant="secondary"
					className="zz-icon-picker__more"
					onClick={ () => setShown( shown + PAGE ) }
				>
					{ sprintf(
						/* translators: %d: Icons not shown yet. */
						__( 'Show more (%d)', 'blubiq' ),
						list.length - shown
					) }
				</Button>
			) }
		</>
	);
}







function FoundCount( { count }: { count: number } ) {
	return (
		<p className="zz-icon-picker__count" aria-live="polite">
			{ sprintf(
				/* translators: %d: Number of icons found. */
				_n( '%d icon', '%d icons', count, 'blubiq' ),
				count
			) }
		</p>
	);
}

function LucideTab( {
	value,
	lucide,
	onPick,
}: Pick< PickerProps, 'value' | 'lucide' | 'onPick' > ) {
	const [ query, setQuery ] = useState( '' );
	const [ shown, setShown ] = useState( PAGE );
	const names = useMemo(
		() => ( lucide ? Object.keys( lucide.nodes ) : [] ),
		[ lucide ]
	);
	
	const current = value.startsWith( 'lucide:' ) ? value.slice( 7 ) : '';
	const found = useMemo( () => {
		if ( ! lucide ) {
			return [];
		}
		const list = searchIcons( names, lucide.tags, query );
		return ! query.trim() && current in lucide.nodes
			? [ current, ...list.filter( ( name ) => name !== current ) ]
			: list;
	}, [ names, lucide, query, current ] );
	useEffect( () => setShown( PAGE ), [ query ] );

	if ( ! lucide ) {
		return (
			<Skeleton
				shape="tiles"
				count={ 6 }
				label={ __( 'Loading icons…', 'blubiq' ) }
			/>
		);
	}
	return (
		<>
			<div className="zz-icon-picker__bar">
				<SearchField
					value={ query }
					onChange={ setQuery }
					label={ __( 'Search for an icon', 'blubiq' ) }
					placeholder={ __( 'Search: star, cart, arrow…', 'blubiq' ) }
				/>
				<p className="zz-icon-picker__count" aria-live="polite">
					{ sprintf(
						/* translators: %d: Number of icons found. */
						_n( '%d icon', '%d icons', found.length, 'blubiq' ),
						found.length
					) }
				</p>
			</div>
			{ found.length ? (
				<div className="zz-icon-picker__grid">
					{ found.slice( 0, shown ).map( ( name ) => (
						<Tooltip
							key={ name }
							text={ `lucide:${ name }` }
							contents
						>
							<button
								type="button"
								className="zz-icon-picker__item"
								aria-pressed={ value === `lucide:${ name }` }
								onClick={ () => onPick( `lucide:${ name }` ) }
							>
								<LucideSvg nodes={ lucide.nodes[ name ] } />
								<span>{ name }</span>
							</button>
						</Tooltip>
					) ) }
				</div>
			) : (
				<p className="zz-icon-picker__empty">
					{ __( 'No icons found. Try an English word.', 'blubiq' ) }
				</p>
			) }
			{ found.length > shown && (
				<Button
					variant="secondary"
					className="zz-icon-picker__more"
					onClick={ () => setShown( shown + PAGE ) }
				>
					{ sprintf(
						/* translators: %d: Icons not shown yet. */
						__( 'Show more (%d)', 'blubiq' ),
						found.length - shown
					) }
				</Button>
			) }
		</>
	);
}

 
type FaFilter = 'all' | FaSet;

 
const faStyleLabel = ( set: FaSet ): string =>
	( {
		'fa-solid': __( 'solid', 'blubiq' ),
		'fa-regular': __( 'line', 'blubiq' ),
		'fa-brands': __( 'brand', 'blubiq' ),
	} )[ set ];

function FontAwesomeTab( {
	value,
	onPick,
}: Pick< PickerProps, 'value' | 'onPick' > ) {
	const catalog = useCatalog( loadFontAwesome );
	const [ query, setQuery ] = useState( '' );
	const [ filter, setFilter ] = useState< FaFilter >( 'all' );
	const [ shown, setShown ] = useState( PAGE );
	const sets = useMemo(
		() =>
			filter === 'all'
				? ( Object.keys( FA_SETS ) as FaSet[] )
				: [ filter ],
		[ filter ]
	);
	
	const found = useMemo( () => {
		if ( ! catalog ) {
			return [];
		}
		const names = [
			...new Set(
				sets.flatMap( ( set ) =>
					Object.keys( catalog.icons[ FA_SETS[ set ] ] )
				)
			),
		].sort();
		const codes = searchIcons( names, catalog.tags, query ).flatMap(
			( name ) =>
				sets
					.filter(
						( set ) => name in catalog.icons[ FA_SETS[ set ] ]
					)
					.map( ( set ) => `${ set }:${ name }` )
		);
		
		return ! query.trim() && codes.includes( value )
			? [ value, ...codes.filter( ( code ) => code !== value ) ]
			: codes;
	}, [ catalog, sets, query, value ] );
	useEffect( () => setShown( PAGE ), [ query, filter ] );

	if ( ! catalog ) {
		return (
			<Skeleton
				shape="tiles"
				count={ 6 }
				label={ __( 'Loading icons…', 'blubiq' ) }
			/>
		);
	}
	return (
		<>
			<div className="zz-icon-picker__bar">
				<SearchField
					value={ query }
					onChange={ setQuery }
					label={ __( 'Search for an icon', 'blubiq' ) }
					placeholder={ __(
						'Search: star, instagram, arrow…',
						'blubiq'
					) }
				/>
				<Choice
					label={ __( 'Style', 'blubiq' ) }
					variant="segmented"
					allowUnset={ false }
					options={ [
						{
							value: 'all',
							label: _x( 'All', 'feminine plural', 'blubiq' ),
						},
						{
							value: 'fa-solid',
							label: _x(
								'Solid',
								'feminine plural, icons',
								'blubiq'
							),
						},
						{
							value: 'fa-regular',
							label: __( 'Line', 'blubiq' ),
						},
						{
							value: 'fa-brands',
							label: __( 'Brands', 'blubiq' ),
						},
					] }
					value={ filter }
					onChange={ ( next ) => setFilter( next as FaFilter ) }
				/>
				<p className="zz-icon-picker__count" aria-live="polite">
					{ sprintf(
						/* translators: %d: Number of icons found. */
						_n( '%d icon', '%d icons', found.length, 'blubiq' ),
						found.length
					) }
				</p>
			</div>
			{ found.length ? (
				<div className="zz-icon-picker__grid">
					{ found.slice( 0, shown ).map( ( code ) => {
						const [ set, name ] = code.split( ':' ) as [
							FaSet,
							string,
						];
						return (
							<Tooltip key={ code } text={ code } contents>
								<button
									type="button"
									className="zz-icon-picker__item"
									aria-pressed={ value === code }
									onClick={ () => onPick( code ) }
								>
									<FaSvg
										icon={
											catalog.icons[ FA_SETS[ set ] ][
												name
											]
										}
									/>
									{ filter === 'all' && (
										<span className="screen-reader-text">
											{ `${ faStyleLabel( set ) }: ` }
										</span>
									) }
									<span>{ name }</span>
								</button>
							</Tooltip>
						);
					} ) }
				</div>
			) : (
				<p className="zz-icon-picker__empty">
					{ __( 'No icons found. Try an English word.', 'blubiq' ) }
				</p>
			) }
			{ found.length > shown && (
				<Button
					variant="secondary"
					className="zz-icon-picker__more"
					onClick={ () => setShown( shown + PAGE ) }
				>
					{ sprintf(
						/* translators: %d: Icons not shown yet. */
						__( 'Show more (%d)', 'blubiq' ),
						found.length - shown
					) }
				</Button>
			) }
			<p className="zz-icon-picker__note">
				{ __(
					'Font Awesome Free icons by Fonticons, Inc., licensed CC BY 4.0: drawn by the site, without loading fonts or external services.',
					'blubiq'
				) }
			</p>
		</>
	);
}








function SvgOffNotice( { upload }: { upload: SvgUploadState } ) {
	return (
		<div className="zz-icon-picker__svg-off" role="note">
			<Icon name="triangle-alert" size={ 16 } />
			<p>
				{ upload.enabled
					? __(
							"Your user can't upload SVGs: in Settings › Media and SVG only administrators can upload them.",
							'blubiq'
						)
					: __(
							'SVG uploads are off in Settings › Media and SVG.',
							'blubiq'
						) }
				{ upload.settingsUrl && (
					<>
						{ ' ' }
						<a
							href={ upload.settingsUrl }
							target="_blank"
							rel="noreferrer"
						>
							{ __( 'Open Media and SVG', 'blubiq' ) }
						</a>
					</>
				) }
			</p>
		</div>
	);
}









function UploadForm( { onAdded }: { onAdded: ( icon: CustomIcon ) => void } ) {
	const upload = svgUpload();
	const [ svg, setSvg ] = useState< string | null >( null );
	const [ file, setFile ] = useState( '' );
	const [ title, setTitle ] = useState( '' );
	const [ currentColor, setCurrentColor ] = useState( true );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState< string | null >( null );

	const choose = async ( event: React.ChangeEvent< HTMLInputElement > ) => {
		const chosen = event.target.files?.[ 0 ];
		event.target.value = '';
		if ( ! chosen ) {
			return;
		}
		setError( null );
		setFile( chosen.name );
		setTitle( titleFromFile( chosen.name ) );
		setSvg( await chosen.text() );
	};
	const send = async () => {
		if ( ! svg ) {
			return;
		}
		setBusy( true );
		setError( null );
		try {
			const icon = await addCustomIcon( { title, svg, currentColor } );
			setSvg( null );
			setFile( '' );
			setTitle( '' );
			onAdded( icon );
		} catch ( e ) {
			setError( ( e as Error ).message );
		} finally {
			setBusy( false );
		}
	};

	return (
		<section className="zz-icon-picker__upload">
			<h3>{ __( 'Upload SVG', 'blubiq' ) }</h3>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			<FormFileUpload
				accept=".svg,image/svg+xml"
				onChange={ choose }
				render={ ( { openFileDialog } ) => (
					<Button
						__next40pxDefaultSize
						variant="secondary"
						icon={ <Icon name="upload" /> }
						disabled={ ! upload.allowed }
						onClick={ openFileDialog }
					>
						{ file || __( 'Choose the file…', 'blubiq' ) }
					</Button>
				) }
			/>
			{ ! upload.allowed && <SvgOffNotice upload={ upload } /> }
			{ svg !== null && upload.allowed && (
				<>
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Name', 'blubiq' ) }
						value={ title }
						onChange={ setTitle }
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Use the text color', 'blubiq' ) }
						help={ __(
							'The icon takes the color of the nearby text, like Lucide icons. Turn it off for multicolor logos.',
							'blubiq'
						) }
						checked={ currentColor }
						onChange={ setCurrentColor }
					/>
					<Button
						variant="primary"
						isBusy={ busy }
						disabled={ busy }
						onClick={ send }
					>
						{ __( 'Upload and use', 'blubiq' ) }
					</Button>
				</>
			) }
			<p className="zz-icon-picker__note">
				{ __(
					'Only shapes and colors are accepted: scripts, links and images inside the SVG are removed. 100 KB maximum.',
					'blubiq'
				) }
			</p>
		</section>
	);
}











function OtherTab( {
	value,
	custom,
	reloadCustom,
	onPick,
}: Pick< PickerProps, 'value' | 'custom' | 'reloadCustom' | 'onPick' > ) {
	const canManage = !! editorConfig()?.canIcons;
	const [ error, setError ] = useState< string | null >( null );
	const [ query, setQuery ] = useState( '' );
	const found = useMemo( () => {
		const words = normalize( query ).split( /\s+/ ).filter( Boolean );
		return ( custom ?? [] ).filter( ( icon ) => {
			const text = normalize( `${ icon.title } ${ icon.name }` );
			return words.every( ( word ) => text.includes( word ) );
		} );
	}, [ custom, query ] );

	const remove = async ( icon: CustomIcon ) => {
		const usage = await iconUsage( { code: icon.name } ).catch(
			() => null
		);
		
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
		setError( null );
		try {
			await deleteCustomIcon( icon.name );
			reloadCustom();
		} catch ( e ) {
			setError( ( e as Error ).message );
		}
	};

	return (
		<>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			{ custom === null && (
				<Skeleton
					shape="tiles"
					count={ 6 }
					label={ __( 'Loading icons…', 'blubiq' ) }
				/>
			) }
			{ custom?.length === 0 && (
				<p className="zz-icon-picker__empty">
					{ __( 'No icons uploaded so far.', 'blubiq' ) }
				</p>
			) }
			{ !! custom?.length && (
				<div className="zz-icon-picker__bar">
					<SearchField
						value={ query }
						onChange={ setQuery }
						label={ __( 'Search for an icon', 'blubiq' ) }
						placeholder={ __( 'Search by name…', 'blubiq' ) }
					/>
					<FoundCount count={ found.length } />
				</div>
			) }
			{ !! custom?.length && ! found.length && (
				<p className="zz-icon-picker__empty">
					{ __( 'No icons found.', 'blubiq' ) }
				</p>
			) }
			{ found.length > 0 && (
				<div
					className={ `zz-icon-picker__grid${
						canManage ? ' is-deletable' : ''
					}` }
				>
					{ found.map( ( icon ) => (
						<div key={ icon.name } className="zz-icon-picker__cell">
							<Tooltip text={ icon.name } contents>
								<button
									type="button"
									className="zz-icon-picker__item"
									aria-pressed={ value === icon.name }
									onClick={ () => onPick( icon.name ) }
								>
									<CustomSvg icon={ icon } />
									<span>{ icon.title }</span>
								</button>
							</Tooltip>
							{ canManage && (
								<Button
									size="small"
									className="zz-icon-picker__delete"
									icon={ <Icon name="trash" size={ 14 } /> }
									label={ sprintf(
										/* translators: %s: Icon name. */
										__( 'Delete %s', 'blubiq' ),
										icon.title
									) }
									onClick={ () => remove( icon ) }
								/>
							) }
						</div>
					) ) }
				</div>
			) }
			{ canManage ? (
				<UploadForm
					onAdded={ ( icon ) => {
						reloadCustom();
						onPick( icon.name );
					} }
				/>
			) : (
				<p className="zz-icon-picker__note">
					{ __(
						'Icons are uploaded by whoever manages the site’s look.',
						'blubiq'
					) }
				</p>
			) }
		</>
	);
}









function SetTab( {
	id,
	value,
	onPick,
}: { id: string } & Pick< PickerProps, 'value' | 'onPick' > ) {
	const [ set, setSet ] = useState< IconSetDetail | null >( null );
	const [ failed, setFailed ] = useState( '' );
	const [ query, setQuery ] = useState( '' );
	useEffect( () => {
		let active = true;
		loadIconSet( id )
			.then( ( loaded ) => active && setSet( loaded ) )
			.catch(
				( e ) =>
					active &&
					setFailed(
						( e as Error ).message ||
							__(
								'The set couldn’t be uploaded: try again.',
								'blubiq'
							)
					)
			);
		return () => {
			active = false;
		};
	}, [ id ] );
	const found = useMemo(
		() => ( set ? searchSetIcons( set.icons, query ) : [] ),
		[ set, query ]
	);

	if ( failed ) {
		return <p className="zz-icon-picker__empty">{ failed }</p>;
	}
	if ( ! set ) {
		return (
			<Skeleton
				shape="tiles"
				count={ 6 }
				label={ __( 'Loading icons…', 'blubiq' ) }
			/>
		);
	}
	return (
		<>
			<div className="zz-icon-picker__bar">
				<SearchField
					value={ query }
					onChange={ setQuery }
					label={ __( 'Search for an icon', 'blubiq' ) }
					placeholder={ __( 'Search by name…', 'blubiq' ) }
				/>
				<FoundCount count={ found.length } />
			</div>
			{ found.length ? (
				<SvgGrid
					icons={ found }
					value={ value }
					query={ query }
					onPick={ onPick }
				/>
			) : (
				<p className="zz-icon-picker__empty">
					{ __( 'No icons found.', 'blubiq' ) }
				</p>
			) }
		</>
	);
}

 
const OTHER = '_other';







function CustomTab(
	props: Pick< PickerProps, 'value' | 'custom' | 'reloadCustom' | 'onPick' >
) {
	const sets = useIconSets();
	const [ sub, setSub ] = useState( () => {
		const set = props.value.split( ':' )[ 0 ];
		if ( isUploadedSet( set ) ) {
			return set.slice( 3 );
		}
		return set === 'custom'
			? OTHER
			: ( editorConfig()?.iconSets?.[ 0 ]?.id ?? OTHER );
	} );
	const active = sets.some( ( set ) => set.id === sub ) ? sub : OTHER;
	const manageUrl = editorConfig()?.iconsUrl ?? '';
	return (
		<>
			{ sets.length > 0 && (
				<div className="zz-icon-picker__sets">
					<Choice
						label={ __( 'Icon sets', 'blubiq' ) }
						hideLabel
						variant={ sets.length < 4 ? 'segmented' : 'chips' }
						allowUnset={ false }
						options={ [
							...sets.map( ( set ) => ( {
								value: set.id,
								label: set.name,
							} ) ),
							{ value: OTHER, label: __( 'More', 'blubiq' ) },
						] }
						value={ active }
						onChange={ setSub }
					/>
				</div>
			) }
			{ active === OTHER ? (
				<OtherTab { ...props } />
			) : (
				<SetTab
					key={ active }
					id={ active }
					value={ props.value }
					onPick={ props.onPick }
				/>
			) }
			{ manageUrl && (
				<p className="zz-icon-picker__note">
					{ __(
						'Icon sets (Fontello, IcoMoon, Fontastic, SVG zips) are uploaded in',
						'blubiq'
					) }{ ' ' }
					<a href={ manageUrl } target="_blank" rel="noreferrer">
						{ __( 'Settings › Custom elements › Icons', 'blubiq' ) }
					</a>
					.
				</p>
			) }
		</>
	);
}











function FontAwesomeProTab( {
	value,
	onPick,
}: Pick< PickerProps, 'value' | 'onPick' > ) {
	const chosenSet = value.split( ':' )[ 0 ];
	const [ query, setQuery ] = useState( '' );
	const [ search, setSearch ] = useState( '' );
	const [ style, setStyle ] = useState(
		isFaProSet( chosenSet ) ? chosenSet : ''
	);
	const [ styles, setStyles ] = useState< FaProResponse[ 'styles' ] >( [] );
	const [ result, setResult ] = useState< FaProResponse | null >( null );
	const [ error, setError ] = useState( '' );
	const [ busy, setBusy ] = useState( true );

	useEffect( () => {
		const timer = window.setTimeout( () => setSearch( query.trim() ), 350 );
		return () => window.clearTimeout( timer );
	}, [ query ] );

	useEffect( () => {
		const controller = new AbortController();
		setBusy( true );
		searchFontAwesomePro( search, style, controller.signal )
			.then( ( response ) => {
				setResult( response );
				setError( response.error ?? '' );
				if ( response.styles?.length ) {
					setStyles( response.styles );
				}
			} )
			.catch( ( reason: { code?: string; message?: string } ) => {
				if ( controller.signal.aborted ) {
					return;
				}
				setResult( null );
				setError(
					reason?.code === 'rest_no_route'
						? __(
								'Font Awesome Pro search isn’t available on this site: update blubiq.',
								'blubiq'
							)
						: reason?.message ||
								__(
									'Font Awesome Pro isn’t responding: try again shortly.',
									'blubiq'
								)
				);
			} )
			.finally( () => {
				if ( ! controller.signal.aborted ) {
					setBusy( false );
				}
			} );
		return () => controller.abort();
	}, [ search, style ] );

	const icons = useMemo(
		() =>
			( result?.icons ?? [] ).map( ( icon ) => ( {
				code: icon.code,
				name: icon.name,
				svg: icon.svg,
			} ) ),
		[ result ]
	);

	return (
		<>
			<div className="zz-icon-picker__bar">
				<SearchField
					value={ query }
					onChange={ setQuery }
					label={ __( 'Search for an icon', 'blubiq' ) }
					placeholder={ __(
						'Search in English: house, cart, arrow…',
						'blubiq'
					) }
				/>
				{ styles.length > 0 && (
					<Select
						label={ __( 'Style', 'blubiq' ) }
						value={ style }
						options={ [
							{
								value: '',
								label: __( 'Default style', 'blubiq' ),
							},
							...styles.map( ( item ) => ( {
								value: item.key,
								label: item.label,
							} ) ),
						] }
						onChange={ setStyle }
					/>
				) }
				{ ! busy && icons.length > 0 && (
					<FoundCount count={ icons.length } />
				) }
			</div>
			{ error && (
				<Notice status="warning" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			{ busy && ! icons.length && (
				<Skeleton
					shape="tiles"
					count={ 6 }
					label={ __( 'Loading icons…', 'blubiq' ) }
				/>
			) }
			{ icons.length > 0 && (
				<SvgGrid
					icons={ icons }
					value={ value }
					query={ search }
					onPick={ onPick }
				/>
			) }
			{ ! busy && ! error && result?.enabled && ! icons.length && (
				<p className="zz-icon-picker__empty">
					{ search
						? __( 'No icons found. Try an English word.', 'blubiq' )
						: __(
								'Type something to search the Pro icons.',
								'blubiq'
							) }
				</p>
			) }
			<p className="zz-icon-picker__note">
				{ __(
					'Font Awesome Pro icons, with your subscription’s license: the ones found are saved on the site, which draws them without calling Font Awesome.',
					'blubiq'
				) }
			</p>
		</>
	);
}












function IconifyTab( {
	value,
	onPick,
}: Pick< PickerProps, 'value' | 'onPick' > ) {
	const chosenSet = value.split( ':' )[ 0 ];
	const [ query, setQuery ] = useState( '' );
	const [ search, setSearch ] = useState( '' );
	const [ collection, setCollection ] = useState(
		isIconifySet( chosenSet ) ? chosenSet.slice( 4 ) : ''
	);
	const [ collections, setCollections ] = useState<
		IconifyResponse[ 'collections' ]
	>( [] );
	const [ result, setResult ] = useState< IconifyResponse | null >( null );
	const [ error, setError ] = useState( '' );
	const [ busy, setBusy ] = useState( true );

	useEffect( () => {
		const timer = window.setTimeout( () => setSearch( query.trim() ), 350 );
		return () => window.clearTimeout( timer );
	}, [ query ] );

	useEffect( () => {
		const controller = new AbortController();
		setBusy( true );
		searchIconify( search, collection, controller.signal )
			.then( ( response ) => {
				setResult( response );
				setError( response.error ?? '' );
				if ( response.collections?.length ) {
					setCollections( response.collections );
				}
			} )
			.catch( ( reason: { code?: string; message?: string } ) => {
				if ( controller.signal.aborted ) {
					return;
				}
				setResult( null );
				setError(
					reason?.code === 'rest_no_route'
						? __(
								'Iconify search isn’t available on this site: update blubiq.',
								'blubiq'
							)
						: reason?.message ||
								__(
									"Iconify isn't responding: try again shortly.",
									'blubiq'
								)
				);
			} )
			.finally( () => {
				if ( ! controller.signal.aborted ) {
					setBusy( false );
				}
			} );
		return () => controller.abort();
	}, [ search, collection ] );

	const icons = useMemo(
		() =>
			( result?.icons ?? [] ).map( ( icon ) => ( {
				code: icon.code,
				name: icon.name,
				svg: icon.svg,
			} ) ),
		[ result ]
	);
	const byKey = useMemo(
		() => new Map( collections.map( ( item ) => [ item.key, item ] ) ),
		[ collections ]
	);
	
	const shown =
		byKey.get( collection ) ??
		( isIconifySet( chosenSet )
			? byKey.get( chosenSet.slice( 4 ) )
			: undefined );

	return (
		<>
			<div className="zz-icon-picker__bar">
				<SearchField
					value={ query }
					onChange={ setQuery }
					label={ __( 'Search for an icon', 'blubiq' ) }
					placeholder={ __(
						'Search: house, arrow, cart, user…',
						'blubiq'
					) }
				/>
				{ collections.length > 0 && (
					<Select
						label={ __( 'Collection', 'blubiq' ) }
						value={ collection }
						search="on"
						options={ [
							{
								value: '',
								label: __( 'All collections', 'blubiq' ),
							},
							...collections.map( ( item ) => ( {
								value: item.key,
								label: item.label,
								badge: item.license,
							} ) ),
						] }
						onChange={ setCollection }
					/>
				) }
				{ ! busy && icons.length > 0 && (
					<FoundCount count={ icons.length } />
				) }
			</div>
			{ error && (
				<Notice status="warning" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			{ busy && ! icons.length && (
				<Skeleton
					shape="tiles"
					count={ 6 }
					label={ __( 'Loading icons…', 'blubiq' ) }
				/>
			) }
			{ icons.length > 0 && (
				<SvgGrid
					icons={ icons }
					value={ value }
					query={ search }
					onPick={ onPick }
				/>
			) }
			{ ! busy && ! error && result?.enabled && ! icons.length && (
				<p className="zz-icon-picker__empty">
					{ __(
						'No icons found. Try another word, preferably in English.',
						'blubiq'
					) }
				</p>
			) }
			<p className="zz-icon-picker__note">
				{ shown
					? sprintf(
							/* translators: 1: Collection, 2: Author, 3: License. */
							__( '%1$s by %2$s, %3$s license.', 'blubiq' ),
							shown.label,
							shown.author || '—',
							shown.license
						) +
						' ' +
						( shown.attribution
							? __(
									'This license requires crediting the author, for example on the credits page.',
									'blubiq'
								)
							: '' )
					: __(
							'Iconify icons with each collection’s license: the ones found are saved on the site, which draws them without calling Iconify.',
							'blubiq'
						) }
			</p>
		</>
	);
}

type PickerTab = 'lucide' | 'fontawesome' | 'fapro' | 'iconify' | 'custom';

 
const hasFontAwesomePro = (): boolean =>
	editorConfig()?.fontAwesomePro === true;

 
const hasIconify = (): boolean => editorConfig()?.iconify === true;

 
function tabOf( value: string ): PickerTab {
	const set = value.split( ':' )[ 0 ];
	if ( set === 'custom' || isUploadedSet( set ) ) {
		return 'custom';
	}
	if ( isFaProSet( set ) && hasFontAwesomePro() ) {
		return 'fapro';
	}
	if ( isIconifySet( set ) && hasIconify() ) {
		return 'iconify';
	}
	return isFaSet( set ) ? 'fontawesome' : 'lucide';
}

function IconPicker( props: PickerProps ) {
	const [ tab, setTab ] = useState< PickerTab >( tabOf( props.value ) );
	const tabs: [ PickerTab, string ][] = [
		[ 'lucide', __( 'Lucide', 'blubiq' ) ],
		[ 'fontawesome', __( 'Font Awesome', 'blubiq' ) ],
	];
	if ( hasFontAwesomePro() ) {
		tabs.push( [ 'fapro', __( 'Font Awesome Pro', 'blubiq' ) ] );
	}
	if ( hasIconify() ) {
		tabs.push( [ 'iconify', __( 'Iconify', 'blubiq' ) ] );
	}
	tabs.push( [ 'custom', __( 'Your icons', 'blubiq' ) ] );
	return (
		<Modal
			title={ __( 'Choose an icon', 'blubiq' ) }
			onRequestClose={ props.onClose }
			className="zz-icon-picker"
			size="large"
		>
			<Tabs
				label={ __( 'Icon collection', 'blubiq' ) }
				tabs={ tabs }
				value={ tab }
				onChange={ setTab }
			/>
			{ tab === 'lucide' && <LucideTab { ...props } /> }
			{ tab === 'fontawesome' && <FontAwesomeTab { ...props } /> }
			{ tab === 'fapro' && <FontAwesomeProTab { ...props } /> }
			{ tab === 'iconify' && <IconifyTab { ...props } /> }
			{ tab === 'custom' && <CustomTab { ...props } /> }
		</Modal>
	);
}












export function IconPickerModal( {
	value,
	onPick,
	onClose,
}: {
	value: string;
	onPick: ( name: string ) => void;
	onClose: () => void;
} ) {
	const lucide = useCatalog( loadLucide );
	const [ custom, reloadCustom ] = useCustomIcons();
	return (
		<IconPicker
			value={ value }
			lucide={ lucide }
			custom={ custom }
			reloadCustom={ reloadCustom }
			onPick={ onPick }
			onClose={ onClose }
		/>
	);
}








export function BuilderIcon( { name }: { name: string } ) {
	const lucide = useCatalog( loadLucide );
	const fontAwesome = useCatalog(
		loadFontAwesome,
		isFaSet( name.split( ':' )[ 0 ] )
	);
	const [ custom ] = useCustomIcons();
	const remote = useRemoteSvg( name );
	return (
		<IconPreview
			name={ name }
			lucide={ lucide }
			fontAwesome={ fontAwesome }
			custom={ custom }
			remote={ remote }
		/>
	);
}

 
function iconTitle( value: string, custom: CustomIcon[] | null ): string {
	if ( value.startsWith( 'custom:' ) ) {
		return custom?.find( ( icon ) => icon.name === value )?.title ?? value;
	}
	const [ set, name = '' ] = value.split( ':' );
	if ( isUploadedSet( set ) ) {
		const owner = editorConfig()?.iconSets?.find(
			( item ) => item.prefix === set
		);
		return owner
			? sprintf(
					/* translators: 1: Icon, 2: Set name. */
					__( '%1$s (%2$s)', 'blubiq' ),
					name,
					owner.name
				)
			: name;
	}
	return value.replace( /^[a-z0-9-]+:/, '' );
}

export function IconField( {
	label,
	value,
	required,
	onChange,
	codeInput,
}: {
	label: string;
	value: string;
	required?: boolean;
	onChange: ( value: string | undefined ) => void;
	 
	codeInput: React.ReactNode;
} ) {
	const [ open, setOpen ] = useState( false );
	const lucide = useCatalog( loadLucide );
	
	const fontAwesome = useCatalog(
		loadFontAwesome,
		isFaSet( value.split( ':' )[ 0 ] )
	);
	const [ custom, reloadCustom ] = useCustomIcons();
	
	const remote = useRemoteSvg( value );

	return (
		<div className="zz-field zz-field--icon">
			<span className="zz-field__label">{ label }</span>
			<div className="zz-icon-field">
				<button
					type="button"
					className="zz-icon-field__current"
					aria-label={ sprintf(
						/* translators: 1: Field name, 2: Chosen icon. */
						__( '%1$s: %2$s. Change icon', 'blubiq' ),
						label,
						value
							? iconTitle( value, custom )
							: _x( 'none', 'feminine', 'blubiq' )
					) }
					onClick={ () => setOpen( true ) }
				>
					{ value ? (
						<IconPreview
							name={ value }
							lucide={ lucide }
							fontAwesome={ fontAwesome }
							custom={ custom }
							remote={ remote }
						/>
					) : (
						<span className="zz-icon-preview zz-icon-preview--empty">
							<Icon name="plus" />
						</span>
					) }
					<span className="zz-icon-field__name">
						{ value
							? iconTitle( value, custom )
							: __( 'Choose an icon', 'blubiq' ) }
					</span>
				</button>
				{ value && ! required && (
					<Button
						size="small"
						icon={ <Icon name="x" /> }
						label={ __( 'Remove the icon', 'blubiq' ) }
						onClick={ () => onChange( undefined ) }
					/>
				) }
			</div>
			{ value &&
				iconExists( value, lucide, custom, fontAwesome, remote ) ===
					false && (
					<p className="zz-icon-field__missing" role="status">
						{ __(
							'Icon not found: it won’t appear on the page.',
							'blubiq'
						) }
					</p>
				) }
			{ codeInput }
			{ open && (
				<IconPicker
					value={ value }
					lucide={ lucide }
					custom={ custom }
					reloadCustom={ reloadCustom }
					onPick={ ( name ) => {
						onChange( name );
						setOpen( false );
					} }
					onClose={ () => setOpen( false ) }
				/>
			) }
		</div>
	);
}

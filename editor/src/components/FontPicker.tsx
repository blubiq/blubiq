









import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../ui/Button';
import { Dropdown } from '../ui/Popover';
import { Notice } from '../ui/Notice';
import { __, _n, sprintf, _x } from '../i18n';
import {
	categoryLabel,
	customFonts,
	type FontCategory,
	type FontChoice,
	type FontSource,
	fontLabel,
	fontStack,
	type GoogleFont,
	installGoogleFont,
	loadGoogleFonts,
	previewGoogleFont,
	searchFonts,
	SYSTEM_FONTS,
} from '../design/fonts';
import { FONT_CATEGORIES } from '../../../library/lib/googleFonts';
import { SearchField } from '../ui/controls';
import { Icon } from '../ui/Icon';
import { InfoTip } from '../ui/InfoTip';
import { Select } from '../ui/Select';
import { Tooltip } from '../ui/Tooltip';
import { Skeleton } from '../ui/Loader';

 
const PAGE = 60;

export interface PickedFont {
	family: string;
	source: FontSource;
	category: FontCategory;
}

const sourceLabel = ( source: string ): string =>
	( {
		local: __( 'Included', 'blubiq' ),
		google: __( 'Google', 'blubiq' ),
		system: __( 'System', 'blubiq' ),
		custom: __( 'Custom', 'blubiq' ),
	} )[ source ] ?? '';





export function CustomBadge() {
	return (
		<Tooltip text={ _x( 'Custom', 'font source name', 'blubiq' ) } contents>
			<span className="zz-font-badge">
				<span aria-hidden="true">C</span>
				<span className="screen-reader-text">
					{ __( 'Custom font', 'blubiq' ) }
				</span>
			</span>
		</Tooltip>
	);
}

function FontRow( {
	font,
	selected,
	busy,
	onPick,
}: {
	font: FontChoice;
	selected: boolean;
	busy: boolean;
	onPick: () => void;
} ) {
	const item = useRef< HTMLLIElement >( null );
	
	useEffect( () => {
		const node = item.current;
		if ( font.source !== 'google' || ! node ) {
			return;
		}
		if ( typeof IntersectionObserver === 'undefined' ) {
			previewGoogleFont( font.family );
			return;
		}
		const observer = new IntersectionObserver( ( entries ) => {
			if ( entries.some( ( entry ) => entry.isIntersecting ) ) {
				previewGoogleFont( font.family );
				observer.disconnect();
			}
		} );
		observer.observe( node );
		return () => observer.disconnect();
	}, [ font.family, font.source ] );

	return (
		<li ref={ item }>
			<button
				type="button"
				className={ `zz-font-list__item${ busy ? ' is-busy zz-is-loading' : '' }` }
				aria-pressed={ selected }
				aria-busy={ busy }
				disabled={ busy }
				onClick={ onPick }
			>
				<span
					className="zz-font-list__name"
					style={ { fontFamily: fontStack( font.family ) } }
				>
					{ font.label ?? font.family }
				</span>
				{ font.source === 'custom' && <CustomBadge /> }
				<span className="zz-font-list__meta">
					{ busy ? (
						<span className="zz-font-list__loading">
							{ font.source === 'google'
								? __( 'Importing…', 'blubiq' )
								: __( 'Applying…', 'blubiq' ) }
						</span>
					) : (
						categoryLabel( font.category )
					) }
				</span>
			</button>
		</li>
	);
}

export function FontList( {
	value,
	bundled,
	onPick,
}: {
	value: string;
	bundled: FontChoice[];
	onPick: ( font: PickedFont ) => Promise< void >;
} ) {
	const [ google, setGoogle ] = useState< GoogleFont[] | null >( null );
	const [ failed, setFailed ] = useState( false );
	const [ query, setQuery ] = useState( '' );
	const [ category, setCategory ] = useState< FontCategory | '' >( '' );
	const [ shown, setShown ] = useState( PAGE );
	const [ busy, setBusy ] = useState< string | null >( null );
	const [ error, setError ] = useState< string | null >( null );

	useEffect( () => {
		let active = true;
		loadGoogleFonts()
			.then( ( fonts ) => active && setGoogle( fonts ) )
			.catch( () => active && setFailed( true ) );
		return () => {
			active = false;
		};
	}, [] );
	useEffect( () => setShown( PAGE ), [ query, category ] );

	const googleChoices = useMemo(
		() =>
			( google ?? [] )
				
				.filter(
					( font ) =>
						! bundled.some( ( b ) => b.family === font.family )
				)
				.map( ( font ): FontChoice => ( {
					family: font.family,
					category: font.category,
					source: 'google',
				} ) ),
		[ google, bundled ]
	);
	const custom = useMemo( () => customFonts(), [] );
	const mine = searchFonts( custom, query, category );
	const local = searchFonts( bundled, query, category );
	const system = searchFonts( SYSTEM_FONTS, query, category );
	const found = useMemo(
		() => searchFonts( googleChoices, query, category ),
		[ googleChoices, query, category ]
	);
	const typed = query.trim();
	const exact = [
		...custom,
		...bundled,
		...SYSTEM_FONTS,
		...googleChoices,
	].some(
		( font ) =>
			font.family.toLowerCase() === typed.toLowerCase() ||
			font.label?.toLowerCase() === typed.toLowerCase()
	);

	const pick = async ( font: FontChoice ) => {
		setBusy( font.family );
		setError( null );
		try {
			await onPick( font );
		} catch ( e ) {
			setError( ( e as Error ).message );
		} finally {
			setBusy( null );
		}
	};
	const rows = ( fonts: FontChoice[] ) => (
		<ul className="zz-font-list__group">
			{ fonts.map( ( font ) => (
				<FontRow
					key={ `${ font.source }:${ font.family }` }
					font={ font }
					selected={ font.family === value }
					busy={ busy === font.family }
					onPick={ () => pick( font ) }
				/>
			) ) }
		</ul>
	);

	return (
		<div className="zz-font-list">
			<SearchField
				value={ query }
				onChange={ setQuery }
				label={ __( 'Search for a font', 'blubiq' ) }
				placeholder={ __( 'Search nearly 2,000 fonts…', 'blubiq' ) }
			/>
			{   }
			<div className="zz-font-list__filter">
				<Select
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Font type', 'blubiq' ) }
					hideLabelFromVision
					value={ category }
					onChange={ ( next ) =>
						setCategory( next as FontCategory | '' )
					}
					options={ [
						{ value: '', label: __( 'All types', 'blubiq' ) },
						...FONT_CATEGORIES.map( ( key ) => ( {
							value: key,
							label: categoryLabel( key ),
						} ) ),
					] }
				/>
				<InfoTip
					label={ __( 'How Google fonts are delivered', 'blubiq' ) }
					text={ __(
						'Google fonts are downloaded to the site when you choose them: visitors don’t connect to Google. Only the preview of the names, here in the editor, asks Google for the letters of the name.',
						'blubiq'
					) }
				/>
			</div>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			<div className="zz-font-list__scroll">
				{ typed && ! exact && (
					<Button
						variant="secondary"
						className="zz-font-list__typed"
						onClick={ () =>
							pick( {
								family: typed,
								category: 'sans-serif',
								source: 'system',
							} )
						}
					>
						{ sprintf(
							/* translators: %s: Name typed in the search. */
							__( 'Use “%s” (already on the device)', 'blubiq' ),
							typed
						) }
					</Button>
				) }
				{ mine.length > 0 && (
					<>
						<h4>
							{ _x( 'Custom', 'masculine plural', 'blubiq' ) }
						</h4>
						{ rows( mine ) }
					</>
				) }
				{ local.length > 0 && (
					<>
						<h4>{ __( 'Included in the plugin', 'blubiq' ) }</h4>
						{ rows( local ) }
					</>
				) }
				<h4>
					{ __( 'Google Fonts', 'blubiq' ) }
					{ google && (
						<span>
							{ sprintf(
								/* translators: %d: Number of fonts found. */
								_n(
									'%d font',
									'%d fonts',
									found.length,
									'blubiq'
								),
								found.length
							) }
						</span>
					) }
				</h4>
				{ ! google && ! failed && (
					<Skeleton
						shape="table"
						count={ 6 }
						label={ __( 'Loading the catalog…', 'blubiq' ) }
					/>
				) }
				{ failed && (
					<p className="zz-font-list__empty">
						{ __(
							'Catalog not available: rebuild the library (npm run build:library).',
							'blubiq'
						) }
					</p>
				) }
				{ rows( found.slice( 0, shown ) ) }
				{ found.length > shown && (
					<Button
						variant="tertiary"
						className="zz-font-list__more"
						onClick={ () => setShown( shown + PAGE ) }
					>
						{ sprintf(
							/* translators: %d: Fonts not shown yet. */
							_x(
								'Show more (%d)',
								'masculine plural, font picker',
								'blubiq'
							),
							found.length - shown
						) }
					</Button>
				) }
				{ system.length > 0 && (
					<>
						<h4>{ __( 'System', 'blubiq' ) }</h4>
						{ rows( system ) }
					</>
				) }
			</div>
		</div>
	);
}

export function FontPicker( {
	label,
	family,
	fallback,
	source,
	bundled,
	onChange,
	onInstalled,
	onPreview,
	hideLabel = false,
	note,
}: {
	label: string;
	family: string;
	fallback?: string;
	source?: string;
	 
	note?: string;
	bundled: FontChoice[];
	onChange: ( font: PickedFont ) => void;
	 
	onInstalled?: ( family: string ) => void;
	 
	onPreview?: ( font: PickedFont ) => void;
	 
	hideLabel?: boolean;
} ) {
	
	useEffect( () => {
		if ( source === 'google' && family ) {
			installGoogleFont( family ).catch( () => {} );
		}
	}, [ source, family ] );

	return (
		<div className="zz-field zz-font-picker">
			<span
				className={
					hideLabel ? 'screen-reader-text' : 'zz-field__label'
				}
			>
				{ label }
			</span>
			<Dropdown
				
				popoverProps={ {
					placement: 'bottom-start',
					offset: 6,
					flip: true,
					resize: true,
					shift: true,
				} }
				contentClassName="zz-font-picker__popover"
				renderToggle={ ( { isOpen, onToggle } ) => (
					<button
						type="button"
						className="zz-font-picker__toggle"
						aria-expanded={ isOpen }
						aria-label={ sprintf(
							/* translators: 1: Field name, 2: Chosen font. */
							__( '%1$s: %2$s. Change font', 'blubiq' ),
							label,
							fontLabel( family, source )
						) }
						onClick={ onToggle }
					>
						<span
							className="zz-font-picker__sample"
							style={ {
								fontFamily: fontStack( family, fallback ),
							} }
							aria-hidden="true"
						>
							Aa
						</span>
						<span className="zz-font-picker__name">
							<span
								style={ {
									fontFamily: fontStack( family, fallback ),
								} }
							>
								{ fontLabel( family, source ) }
							</span>
							<small>
								{ note ?? sourceLabel( source ?? 'system' ) }
								{ ! note && source === 'custom' && (
									<CustomBadge />
								) }
							</small>
						</span>
						<Icon name="chevron-down" size={ 16 } />
					</button>
				) }
				renderContent={ ( { onClose } ) => (
					<FontList
						value={ family }
						bundled={ bundled }
						onPick={ async ( font ) => {
							onPreview?.( font );
							if ( font.source === 'google' ) {
								await installGoogleFont( font.family );
								onInstalled?.( font.family );
							}
							onChange( font );
							onClose();
						} }
					/>
				) }
			/>
		</div>
	);
}

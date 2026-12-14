








import { useState } from 'react';
import { Button } from '../ui/Button';
import { Dropdown } from '../ui/Popover';
import { __, sprintf } from '../i18n';
import { FontList, FontPicker } from '../components/FontPicker';
import {
	fallbackFor,
	type FontCategory,
	type FontChoice,
	fontStack,
	type FontToken,
	fontTokenFor,
	previewFontInCanvas,
} from '../design/fonts';
import { CORE_FONTS, editableFonts, tokenLabel } from '../design/palette';
import { getEditorStore, useEditorStore } from '../store';
import { Icon } from '../ui/Icon';
import { InfoTip, LabelWithHelp, useHelpTip } from '../ui/InfoTip';
import type { FieldProps } from './Field';
import { editorConfig } from '../config';

type Fonts = Record< string, FontToken >;
type PaletteTokens = Parameters< typeof tokenLabel >[ 0 ];

const fontsOf = ( tokens: unknown ): Fonts =>
	( ( tokens as { typography?: { fonts?: Fonts } } | undefined )?.typography
		?.fonts ?? {} ) as Fonts;





const isSiteFont = ( tokens: unknown, key: string ): boolean =>
	CORE_FONTS.includes( key ) ||
	!! ( tokens as PaletteTokens | undefined )?.labels?.fonts?.[ key ]?.trim();

 
const fontLabel = ( tokens: unknown, key: string ): string =>
	isSiteFont( tokens, key )
		? tokenLabel( tokens as PaletteTokens, 'fonts', key )
		: ( fontsOf( tokens )[ key ]?.family ?? key );








const siteFontWith = (
	tokens: unknown,
	family: string | undefined
): string | undefined => {
	const wanted = family?.trim().toLowerCase();
	if ( ! wanted ) {
		return undefined;
	}
	return editableFonts( tokens as PaletteTokens ).find(
		( key ) =>
			fontsOf( tokens )[ key ]?.family.trim().toLowerCase() === wanted
	);
};













function GlobalFonts( {
	tokens,
	value,
	bundled,
	onPick,
	onEdit,
}: {
	tokens: unknown;
	value: string | undefined;
	bundled: FontChoice[];
	onPick: ( key: string ) => void;
	onEdit: ( key: string, font: FontChoice ) => void | Promise< void >;
} ) {
	const [ editing, setEditing ] = useState< string | null >( null );
	if ( ! tokens ) {
		return null;
	}
	const fonts = fontsOf( tokens );
	const labelOf = ( key: string ) => fontLabel( tokens, key );
	if ( editing ) {
		return (
			<div className="zz-font-globals">
				<div className="zz-color__globals-head">
					<Button
						size="small"
						icon={ <Icon name="arrow-left" size={ 14 } /> }
						label={ __( 'Back to global fonts', 'blubiq' ) }
						onClick={ () => setEditing( null ) }
					/>
					<strong>
						{ sprintf(
							/* translators: %s: Global font name, e.g. Headings. */
							__( 'New font for “%s”', 'blubiq' ),
							labelOf( editing )
						) }
					</strong>
					{   }
					<InfoTip
						text={ __(
							'Changes on all pages that use this font.',
							'blubiq'
						) }
						label={ __(
							'Information about the new font',
							'blubiq'
						) }
					/>
				</div>
				<FontList
					value={ fonts[ editing ]?.family ?? '' }
					bundled={ bundled }
					onPick={ async ( font ) => {
						if ( font.source === 'google' ) {
							void previewFontInCanvas( font.family );
						}
						await onEdit( editing, font );
						setEditing( null );
					} }
				/>
			</div>
		);
	}
	return (
		<div className="zz-font-globals">
			<div className="zz-color__globals-head">
				<strong>{ __( 'Global fonts', 'blubiq' ) }</strong>
				<Button
					size="small"
					icon={ <Icon name="settings" size={ 14 } /> }
					label={ __( 'Manage the site’s fonts', 'blubiq' ) }
					onClick={ () =>
						getEditorStore().getState().openSiteSettings( 'fonts' )
					}
				/>
			</div>
			<ul className="zz-color__global-list">
				{ editableFonts( tokens as PaletteTokens ).map( ( key ) => (
					<li key={ key }>
						<div className="zz-color__global-row">
							<button
								type="button"
								className="zz-color__global-pick"
								aria-pressed={ key === value }
								onClick={ () => onPick( key ) }
							>
								<span
									className="zz-font-globals__sample"
									style={ {
										fontFamily: fontStack(
											fonts[ key ]?.family ?? '',
											fonts[ key ]?.fallback
										),
									} }
									aria-hidden="true"
								>
									Aa
								</span>
								{   }
								<span className="zz-font-globals__text">
									<span className="zz-color__global-name">
										{ labelOf( key ) }
									</span>
									<span
										className="zz-font-globals__family"
										style={ {
											fontFamily: fontStack(
												fonts[ key ]?.family ?? '',
												fonts[ key ]?.fallback
											),
										} }
									>
										{ fonts[ key ]?.family }
									</span>
								</span>
							</button>
							<Button
								size="small"
								className="zz-color__global-edit"
								icon={ <Icon name="pencil" size={ 14 } /> }
								label={ sprintf(
									/* translators: %s: Global font name. */
									__(
										'Change %s for the whole site',
										'blubiq'
									),
									labelOf( key )
								) }
								onClick={ () => setEditing( key ) }
							/>
						</div>
					</li>
				) ) }
			</ul>
		</div>
	);
}

 
const bundledFonts = (): FontChoice[] =>
	( editorConfig()?.fonts ?? [] ).map( ( font ) => ( {
		family: font.family,
		category: font.category as FontCategory,
		source: 'local',
	} ) );







export const editedFont = (
	old: FontToken | undefined,
	font: FontChoice
): FontToken => ( {
	...old,
	family: font.family,
	source: font.source,
	fallback: fallbackFor( font.category, old?.fallback ),
} );



















export function FontChoiceField( {
	label,
	help,
	value,
	tokens,
	inherited,
	inheritedNote,
	required = false,
	onChoose,
	onEditGlobal,
	onPreview,
}: {
	label: string;
	help?: string;
	value: string | undefined;
	tokens: unknown;
	inherited?: string;
	inheritedNote?: string;
	required?: boolean;
	onChoose: (
		key: string | undefined,
		token: FontToken | null
	) => void | Promise< unknown >;
	onEditGlobal: ( key: string, font: FontChoice ) => void | Promise< void >;
	onPreview?: ( value: string | undefined ) => void;
} ) {
	const fonts = fontsOf( tokens );
	const [ busy, setBusy ] = useState( false );
	const tip = useHelpTip();
	const key = value && fonts[ value ] ? value : undefined;
	const bundled = bundledFonts();
	
	const from = key ? undefined : siteFontWith( tokens, inherited );
	const shownKey = key ?? from;
	const shown = shownKey ? fonts[ shownKey ] : undefined;
	
	const isGlobal = ! key || ( !! tokens && isSiteFont( tokens, key ) );

	const choose = async (
		next: string | undefined,
		token: FontToken | null
	) => {
		setBusy( true );
		try {
			await onChoose( next, token );
		} finally {
			setBusy( false );
		}
	};

	
	let note: string;
	if ( key && isGlobal ) {
		note = sprintf(
			/* translators: %s: Global font name, e.g. Headings. */
			__( 'Global: %s', 'blubiq' ),
			tokenLabel( tokens as PaletteTokens, 'fonts', key )
		);
	} else if ( key ) {
		note = __( 'Chosen here', 'blubiq' );
	} else if ( inheritedNote ) {
		note = inheritedNote;
	} else if ( from ) {
		note = sprintf(
			/* translators: %s: Global font name, e.g. Text. */
			__( 'From the site: %s', 'blubiq' ),
			tokenLabel( tokens as PaletteTokens, 'fonts', from )
		);
	} else {
		note = __( 'From the site', 'blubiq' );
	}
	const guide =
		help ??
		__(
			'The globe picks one of the site’s global fonts; below you can take any font, included, Google or device. With no choice, the font of its text style applies.',
			'blubiq'
		);
	return (
		<div className="zz-field zz-font-field" aria-busy={ busy }>
			<div className="zz-color__row">
				<span className="zz-field__label">
					<LabelWithHelp label={ label } help={ guide } />
				</span>
				<div className="zz-color__controls">
					{ key && ! required && (
						<Button
							size="small"
							className="zz-color__clear"
							icon={ <Icon name="x" size={ 14 } /> }
							label={ __( 'Back to the site font', 'blubiq' ) }
							onClick={ () => void choose( undefined, null ) }
						/>
					) }
					<Dropdown
						popoverProps={ {
							placement: 'right-start',
							offset: 12,
						} }
						contentClassName="zz-color__popover zz-font-globals__popover"
						renderToggle={ ( { isOpen, onToggle } ) => (
							<Button
								size="small"
								className={ `zz-color__globe${
									isGlobal ? ' is-active' : ''
								}` }
								icon={ <Icon name="globe" size={ 16 } /> }
								label={ __( 'Global fonts', 'blubiq' ) }
								aria-expanded={ isOpen }
								onClick={ onToggle }
							/>
						) }
						renderContent={ ( { onClose } ) => (
							<GlobalFonts
								tokens={ tokens }
								value={ key }
								bundled={ bundled }
								onPick={ ( chosen ) => {
									onPreview?.( `var(--zz-font-${ chosen })` );
									void choose( chosen, null );
									onClose();
								} }
								onEdit={ onEditGlobal }
							/>
						) }
					/>
				</div>
			</div>
			<FontPicker
				label={ label }
				hideLabel
				family={ shown?.family ?? inherited ?? '' }
				fallback={ shown?.fallback }
				source={ shown?.source ?? 'local' }
				note={ note }
				bundled={ bundled }
				onPreview={ ( picked ) => {
					if ( picked.source === 'google' ) {
						void previewFontInCanvas( picked.family );
					}
					onPreview?.(
						fontStack(
							picked.family,
							fallbackFor( picked.category )
						)
					);
				} }
				onInstalled={ ( family ) =>
					getEditorStore()
						.getState()
						.showNotice(
							sprintf(
								/* translators: %s: Font name. */
								__( '%s imported to the site.', 'blubiq' ),
								family
							),
							3500
						)
				}
				onChange={ ( picked ) => {
					const { key: next, token } = fontTokenFor( fonts, picked );
					void choose( next, token );
				} }
			/>
			{ ! tip && <p className="zz-color__note">{ note }</p> }
		</div>
	);
}












export function FontField( {
	def,
	value,
	onChange,
	onPreview,
	placeholder,
}: FieldProps ) {
	const tokens = useEditorStore( ( s ) => s.library.tokens?.tokens );
	 
	const saveFont = async ( key: string, token: FontToken ) => {
		const state = getEditorStore().getState();
		const all = state.library.tokens?.tokens;
		if ( ! all ) {
			return false;
		}
		return state.saveTokens( {
			...all,
			typography: {
				...all.typography,
				fonts: { ...fontsOf( all ), [ key ]: token },
			},
		} );
	};
	return (
		<FontChoiceField
			label={ def.label }
			help={ def.help }
			value={ typeof value === 'string' ? value : undefined }
			tokens={ tokens }
			inherited={
				typeof placeholder === 'string' ? placeholder : undefined
			}
			onPreview={ onPreview }
			onChoose={ async ( key, token ) => {
				if ( key && token && ! ( await saveFont( key, token ) ) ) {
					return;
				}
				onChange( key );
			} }
			onEditGlobal={ async ( key, font ) => {
				await saveFont(
					key,
					editedFont( fontsOf( tokens )[ key ], font )
				);
			} }
		/>
	);
}

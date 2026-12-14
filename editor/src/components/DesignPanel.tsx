import { useEffect, useState } from 'react';
import { Button } from '../ui/Button';
import { __, sprintf } from '../i18n';
import type { TokensState } from '../api/types';
import { KitChooser } from './KitChooser';
import { DesignColors, isColor } from './DesignColors';
import { DesignFonts } from './DesignFonts';
import { TypeScale } from './TypeScale';
import {
	type FontCategory,
	type FontChoice,
	type FontToken,
	googleFaces,
} from '../design/fonts';
import { withKit } from '../design/kits';
import { useEditorStore } from '../store';
import { tokensToCss, type Tokens } from '../../../schema/tokens-css';
import type { Device } from '../../../schema/breakpoints';
import { ColorControl } from '../inspector/ColorControl';
import { UnitSlider } from '../inspector/Dimensions';
import { ResponsiveSettings } from './ResponsiveSettings';
import { reloadEditor } from './leaveEditor';
import { ResponsiveField } from './DeviceMark';
import { atDevice, type Responsive, withDevice } from './TextLookFields';
import { type Typography, TypographyControl } from './TypographyControl';
import { ThemeStylePanel } from './ThemeStylePanel';
import { THEME_WIDGETS, type ThemeWidgetGroup } from '../design/themeStyle';
import { Choice } from '../ui/controls';
import { Select } from '../ui/Select';
import { LINK_EFFECT_OPTIONS } from '../inspector/styleFields';
import { useThemeCss } from './themeCss';
import { LayoutSettings } from './LayoutSettings';
import { SiteBackground } from './SiteBackground';
import { LightboxSettings } from './LightboxSettings';
import { PageTransitionSettings } from './PageTransitionSettings';
import { setSiteDraft } from './siteDraft';
import {
	VariablesManager,
	variablesInTokens,
} from '../variables/VariablesManager';
import { variableError } from '../variables/variables';
import { editorConfig } from '../config';

type TokenSet = TokensState[ 'tokens' ];
const clone = < T, >( value: T ): T => JSON.parse( JSON.stringify( value ) );

export { isColor };

 
export type DesignSection =
	| 'kits'
	| 'colors'
	| 'fonts'
	| 'scale'
	| 'layout'
	| 'background'
	| 'lightbox'
	| 'transition'
	| 'breakpoints'
	| 'body'
	| 'links'
	| 'buttons'
	| 'images'
	| 'fields'
	| 'variables';






export function DesignPanel( { only }: { only?: DesignSection[] } = {} ) {
	const show = ( section: DesignSection ) =>
		! only || only.includes( section );
	const saved = useEditorStore( ( s ) => s.library.tokens?.tokens );
	const setLive = useEditorStore( ( s ) => s.setLiveTokensCss );
	const save = useEditorStore( ( s ) => s.saveTokens );
	const showNotice = useEditorStore( ( s ) => s.showNotice );
	const [ draft, setDraft ] = useState< TokenSet | null >( null );
	const [ saving, setSaving ] = useState( false );
	const device = useEditorStore( ( s ) => s.device ) as Device;
	
	const [ linkState, setLinkState ] = useState( 'normal' );
	
	const themeCss = useThemeCss();

	
	useEffect( () => {
		setDraft( saved ? clone( saved ) : null );
	}, [ saved ] );
	
	useEffect( () => () => setLive( null ), [ setLive ] );

	const dirty =
		!! draft &&
		!! saved &&
		JSON.stringify( draft ) !== JSON.stringify( saved );
	const invalid =
		!! draft &&
		( Object.values( draft.colors as Record< string, string > ).some(
			( value ) => ! isColor( value )
		) ||
			
			Object.values( draft.variables ?? {} ).some(
				( variable ) => variableError( variable ) !== null
			) );
	 
	const discard = () => {
		themeCss.cancel();
		setDraft( saved ? clone( saved ) : null );
		setLive( null );
	};
	 
	const saveDraft = async (): Promise< boolean > => {
		if ( ! draft || invalid ) {
			return false;
		}
		
		const converts =
			draft.breakpoints?.mode === 'classic' &&
			saved?.breakpoints?.mode !== 'classic';
		setSaving( true );
		const ok = await save( draft );
		setSaving( false );
		if ( converts && ok !== false ) {
			reloadEditor();
		}
		return ok !== false;
	};
	
	useEffect( () => {
		setSiteDraft( dirty ? { save: saveDraft, discard } : null );
		// eslint-disable-next-line react-hooks/exhaustive-deps -- Salva e annulla leggono la bozza di questo giro.
	}, [ dirty, draft ] );
	useEffect( () => () => setSiteDraft( null ), [] );

	if ( ! draft || ! saved ) {
		return null;
	}

	 
	const replace = ( next: TokenSet ) => {
		setDraft( next );
		
		const css = tokensToCss( next as unknown as Tokens ) + googleFaces();
		setLive( css );
		
		themeCss.preview( next, ( theme ) => setLive( theme + googleFaces() ) );
	};
	 
	const updateTheme = (
		group: string,
		mutate: ( values: Record< string, unknown > ) => void
	) =>
		update( ( t ) => {
			const theme = { ...( t.theme ?? {} ) } as Record<
				string,
				Record< string, unknown >
			>;
			const values = { ...( theme[ group ] ?? {} ) };
			mutate( values );
			for ( const [ key, value ] of Object.entries( values ) ) {
				if ( value === undefined ) {
					delete values[ key ];
				}
			}
			if ( Object.keys( values ).length ) {
				theme[ group ] = values;
			} else {
				delete theme[ group ];
			}
			if ( Object.keys( theme ).length ) {
				t.theme = theme as TokenSet[ 'theme' ];
			} else {
				delete t.theme;
			}
		} );
	const themeOf = ( group: string ) =>
		(
			draft.theme as
				Record< string, Record< string, unknown > > | undefined
		 )?.[ group ];
	 
	const bodyText = (
		draft.typography.scale as unknown as Record< string, Typography >
	 ).body;
	const update = ( mutate: ( tokens: TokenSet ) => void ) => {
		const next = clone( draft );
		mutate( next );
		replace( next );
	};
	 
	const withFonts = ( t: TokenSet, fonts: Record< string, FontToken > ) => {
		if ( Object.keys( fonts ).length ) {
			( t.typography as { fonts: Record< string, FontToken > } ).fonts = {
				...( t.typography as { fonts: Record< string, FontToken > } )
					.fonts,
				...fonts,
			};
		}
	};
	 
	const bodyFamily = bodyText?.font
		? (
				draft.typography as unknown as {
					fonts: Record< string, FontToken >;
				}
			 ).fonts[ bodyText.font ]?.family
		: undefined;
	const kits = editorConfig()?.kits ?? [];
	const chooseKit = ( kit: ( typeof kits )[ number ] ) =>
		update( ( t ) => Object.assign( t, withKit( t, kit.tokens ) ) );
	const bundledFonts = ( editorConfig()?.fonts ?? [] ).map(
		( font ): FontChoice => ( {
			family: font.family,
			category: font.category as FontCategory,
			source: 'local',
		} )
	);

	return (
		<div className="zz-design">
			{ show( 'kits' ) && kits.length > 0 && (
				<section className="zz-style__group">
					<KitChooser
						kits={ kits }
						tokens={ draft }
						saved={ saved }
						onChoose={ chooseKit }
						titleClassName="zz-style__title"
						customDescription={ __(
							'Your global colors and fonts: the ones you changed or added compared with the kits. Choosing a kit brings back its values.',
							'blubiq'
						) }
					>
						<p className="zz-design__help">
							{ __(
								'A kit changes the colors and fonts of the whole site: choosing it brings back its own, and the added ones are removed. Type scale, layout, background and the other site settings stay as you chose them. You see it right away on the page; it becomes final with “Save the design system”.',
								'blubiq'
							) }
						</p>
					</KitChooser>
				</section>
			) }

			{ show( 'colors' ) && (
				<DesignColors tokens={ draft } onChange={ replace } />
			) }

			{ show( 'fonts' ) && (
				<DesignFonts
					tokens={ draft }
					bundled={ bundledFonts }
					onChange={ replace }
					onInstalled={ ( family ) =>
						showNotice(
							sprintf(
								/* translators: %s: Font name. */
								__( '%s imported to the site.', 'blubiq' ),
								family
							),
							3500
						)
					}
				/>
			) }

			{   }
			{ show( 'layout' ) && (
				<LayoutSettings
					tokens={ draft }
					device={ device }
					onChange={ update }
				/>
			) }

			{   }
			{ show( 'background' ) && (
				<SiteBackground
					values={ themeOf( 'background' ) }
					onStyle={ ( style ) =>
						updateTheme(
							'background',
							( v ) => ( v.style = style )
						)
					}
					onBrowser={ ( color ) =>
						updateTheme(
							'background',
							( v ) => ( v.browser = color )
						)
					}
				/>
			) }

			{   }
			{ show( 'lightbox' ) && (
				<LightboxSettings
					value={ themeOf( 'lightbox' ) }
					onChange={ ( next ) =>
						updateTheme( 'lightbox', ( v ) =>
							Object.assign( v, next )
						)
					}
				/>
			) }
			{ show( 'transition' ) && (
				<PageTransitionSettings
					values={ {
						transition: themeOf( 'transition' ),
						progressBar: themeOf( 'progressBar' ),
						preload: themeOf( 'preload' ),
					} }
					onChange={ ( part, next ) =>
						updateTheme( part, ( v ) => Object.assign( v, next ) )
					}
				/>
			) }

			{ show( 'breakpoints' ) && (
				<section className="zz-style__group">
					<h3 className="zz-style__title">
						{ __( 'Responsiveness', 'blubiq' ) }
					</h3>
					<ResponsiveSettings
						value={ draft.breakpoints }
						saved={ saved.breakpoints }
						onChange={ ( next ) =>
							update( ( t ) => ( t.breakpoints = next ) )
						}
					/>
				</section>
			) }

			{   }
			{ show( 'body' ) && (
				<section className="zz-style__group">
					<h3 className="zz-style__title">
						{ __( 'Body', 'blubiq' ) }
					</h3>
					{   }
					<ResponsiveField active>
						<ColorControl
							label={ __( 'Text color', 'blubiq' ) }
							help={ __(
								'The text color across the whole site, which can also differ by device; headings have their own in the type scale, further down. In a section with a color scheme, the scheme’s color applies.',
								'blubiq'
							) }
							value={ atDevice(
								themeOf( 'body' )?.color as
									Responsive< string > | undefined,
								device
							) }
							free
							onChange={ ( next ) =>
								updateTheme(
									'body',
									( v ) =>
										( v.color = withDevice(
											v.color as
												| Responsive< string >
												| undefined,
											device,
											next
										) )
								)
							}
						/>
					</ResponsiveField>
					{ bodyText && (
						<TypographyControl
							label={ __( 'Typography', 'blubiq' ) }
							help={ __(
								'The “Paragraph” style of the type scale: it applies to text across the whole site.',
								'blubiq'
							) }
							value={ bodyText }
							tokens={ draft }
							fontRequired
							onFont={ ( key, fonts ) =>
								update( ( t ) => {
									withFonts( t, fonts );
									const scale = t.typography
										.scale as unknown as Record<
										string,
										Record< string, unknown >
									>;
									if ( key ) {
										scale.body = {
											...scale.body,
											font: key,
										};
									}
								} )
							}
							onChange={ ( field, next ) =>
								update( ( t ) => {
									const scale = t.typography
										.scale as unknown as Record<
										string,
										Record< string, unknown >
									>;
									const body = { ...scale.body };
									if ( next === undefined ) {
										delete body[ field ];
									} else {
										body[ field ] = next;
									}
									scale.body = body;
								} )
							}
						/>
					) }
					<ResponsiveField active>
						<UnitSlider
							label={ __( 'Paragraph spacing', 'blubiq' ) }
							help={ __(
								'The space between one paragraph and the next in text. Default 0.75 em.',
								'blubiq'
							) }
							units={ [ 'px', 'em', 'rem' ] }
							ranges={ {
								px: { min: 0, max: 80, step: 1 },
								em: { min: 0, max: 4, step: 0.05 },
								rem: { min: 0, max: 4, step: 0.05 },
							} }
							value={ atDevice(
								themeOf( 'body' )?.paragraphSpacing as
									Responsive< string > | undefined,
								device
							) }
							onChange={ ( next ) =>
								updateTheme(
									'body',
									( v ) =>
										( v.paragraphSpacing = withDevice(
											v.paragraphSpacing as
												| Responsive< string >
												| undefined,
											device,
											next === undefined
												? undefined
												: String( next )
										) )
								)
							}
						/>
					</ResponsiveField>
				</section>
			) }

			{ show( 'links' ) && (
				<section className="zz-style__group">
					<h3 className="zz-style__title">
						{ __( 'Link', 'blubiq' ) }
					</h3>
					<Choice
						label={ __( 'Status', 'blubiq' ) }
						hideLabel
						variant="segmented"
						allowUnset={ false }
						options={ [
							{
								value: 'normal',
								label: __( 'Normal', 'blubiq' ),
							},
							{ value: 'hover', label: __( 'Hover', 'blubiq' ) },
						] }
						value={ linkState }
						onChange={ setLinkState }
					/>
					<ColorControl
						key={ `link-color-${ linkState }` }
						label={ __( 'Color', 'blubiq' ) }
						help={
							linkState === 'hover'
								? __(
										'The color of links in text when the mouse is over them.',
										'blubiq'
									)
								: __( 'The color of links in text.', 'blubiq' )
						}
						value={
							themeOf( 'links' )?.[
								linkState === 'hover' ? 'hover' : 'color'
							]
						}
						free
						onChange={ ( next ) =>
							updateTheme( 'links', ( v ) => {
								v[ linkState === 'hover' ? 'hover' : 'color' ] =
									next;
							} )
						}
					/>
					{   }
					{ linkState === 'normal' ? (
						<Select
							label={ __( 'Effect', 'blubiq' ) }
							help={ __(
								'How link underlines look in text and what they do when the mouse is over them. A widget can pick a different one in Style › Text.',
								'blubiq'
							) }
							value={ String( themeOf( 'links' )?.effect ?? '' ) }
							options={ [
								{
									value: '',
									label: __(
										'Underlined (default)',
										'blubiq'
									),
								},
								...LINK_EFFECT_OPTIONS.filter(
									( o ) => o.value !== 'underline'
								).map( ( o ) => ( {
									value: String( o.value ),
									label: o.label,
								} ) ),
							] }
							onChange={ ( next ) =>
								updateTheme( 'links', ( v ) => {
									v.effect = next || undefined;
								} )
							}
						/>
					) : (
						<UnitSlider
							label={ __( 'Transition duration (ms)', 'blubiq' ) }
							help={ __(
								'How long the color change and the effect last when the mouse enters and leaves the link. Default 200 ms.',
								'blubiq'
							) }
							units={ [ 'none' ] }
							ranges={ { none: { min: 0, max: 3000, step: 50 } } }
							value={
								themeOf( 'links' )?.duration as
									number | undefined
							}
							placeholder="200"
							onChange={ ( next ) =>
								updateTheme( 'links', ( v ) => {
									const ms = Number( next );
									v.duration =
										next === undefined ||
										! Number.isFinite( ms )
											? undefined
											: ms;
								} )
							}
						/>
					) }
					<TypographyControl
						key={ `link-type-${ linkState }` }
						label={ __( 'Typography', 'blubiq' ) }
						value={
							( themeOf( 'links' )?.[
								linkState === 'hover'
									? 'hoverTypography'
									: 'typography'
							] ?? {} ) as Typography
						}
						tokens={ draft }
						inherited={ bodyFamily }
						onFont={ ( key, fonts ) =>
							update( ( t ) => {
								withFonts( t, fonts );
								const theme = ( t.theme ?? {} ) as Record<
									string,
									Record< string, unknown >
								>;
								const links = { ...( theme.links ?? {} ) };
								const field =
									linkState === 'hover'
										? 'hoverTypography'
										: 'typography';
								const typography = {
									...( ( links[ field ] ?? {} ) as Record<
										string,
										unknown
									> ),
								};
								if ( key ) {
									typography.font = key;
								} else {
									delete typography.font;
								}
								if ( Object.keys( typography ).length ) {
									links[ field ] = typography;
								} else {
									delete links[ field ];
								}
								theme.links = links;
								t.theme = theme as TokenSet[ 'theme' ];
							} )
						}
						onChange={ ( field, next ) =>
							updateTheme( 'links', ( v ) => {
								const key =
									linkState === 'hover'
										? 'hoverTypography'
										: 'typography';
								const typography = {
									...( ( v[ key ] ?? {} ) as Record<
										string,
										unknown
									> ),
								};
								if ( next === undefined ) {
									delete typography[ field ];
								} else {
									typography[ field ] = next;
								}
								v[ key ] = Object.keys( typography ).length
									? typography
									: undefined;
							} )
						}
					/>
				</section>
			) }

			{   }
			{ only?.includes( 'variables' ) && (
				<VariablesManager
					variables={ draft.variables ?? {} }
					inTokens={ variablesInTokens(
						draft as unknown as Record< string, unknown >
					) }
					onChange={ ( next ) =>
						update( ( t ) => {
							if ( next ) {
								t.variables = next;
							} else {
								delete t.variables;
							}
						} )
					}
				/>
			) }

			{   }
			{ show( 'scale' ) && (
				<TypeScale tokens={ draft } onChange={ replace } />
			) }

			{   }
			{ ( Object.keys( THEME_WIDGETS ) as ThemeWidgetGroup[] )
				.filter( ( group ) => show( group ) )
				.map( ( group ) => (
					<ThemeStylePanel
						key={ group }
						group={ group }
						values={ themeOf( group ) }
						onChange={ ( style ) =>
							updateTheme( group, ( v ) => {
								
								for ( const key of Object.keys( v ) ) {
									delete v[ key ];
								}
								v.style = style;
							} )
						}
					/>
				) ) }

			<div className="zz-design__actions">
				<Button
					variant="tertiary"
					disabled={ ! dirty || saving }
					onClick={ discard }
				>
					{ __( 'Cancel', 'blubiq' ) }
				</Button>
				<Button
					variant="primary"
					disabled={ ! dirty || saving || invalid }
					isBusy={ saving }
					onClick={ () => void saveDraft() }
				>
					{ __( 'Save the design system', 'blubiq' ) }
				</Button>
			</div>
		</div>
	);
}

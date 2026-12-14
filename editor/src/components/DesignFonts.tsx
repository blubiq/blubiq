











import { useEffect, useId, useState } from 'react';
import { Button } from '../ui/Button';
import { __, _n, sprintf, _x } from '../i18n';
import type { TokensState } from '../api/types';
import {
	fallbackFor,
	fallbackStacks,
	type FontCategory,
	type FontChoice,
} from '../design/fonts';
import {
	addFont,
	editableFonts,
	isCustom,
	removeFont,
	tokenLabel,
	withLabel,
} from '../design/palette';
import { breakpointsFrom, type Device } from '../../../schema/breakpoints';
import { isCustomKey } from '../document/responsive';
import { BASE_TEXT_STYLES, textStyleName } from '../design/textStyles';
import { useEditorStore } from '../store';
import { ColorControl } from '../inspector/ColorControl';
import { UnitSlider } from '../inspector/Dimensions';
import { Collapse } from '../ui/Collapse';
import { HelpTip } from '../ui/InfoTip';
import { Icon } from '../ui/Icon';
import { Select } from '../ui/Select';
import { Tooltip } from '../ui/Tooltip';
import { FontPicker } from './FontPicker';
import { ResponsiveField } from './DeviceMark';
import {
	atDevice,
	type Responsive,
	type TextLook,
	TextLookFields,
	withDevice,
} from './TextLookFields';
import { inheritedAt } from './TypeScale';

type Tokens = TokensState[ 'tokens' ];
type FontToken = TextLook & {
	family: string;
	fallback?: string;
	source?: string;
	 
	size?: Responsive< string >;
	color?: Responsive< string >;
};

type ScaleOf = Record< string, { font: string; size?: Responsive< string > } >;

const scaleOf = ( tokens: Tokens ) =>
	( tokens.typography as unknown as { scale: ScaleOf } ).scale;

 
function stylesOf( tokens: Tokens, name: string ): string[] {
	const scale = scaleOf( tokens );
	return Object.keys( scale ).filter( ( key ) => scale[ key ].font === name );
}








export function withStyleSizes( tokens: Tokens, name: string ): Tokens {
	const size = fontsOf( tokens )[ name ]?.size;
	if ( size === undefined ) {
		return tokens;
	}
	const scale = { ...scaleOf( tokens ) };
	for ( const key of stylesOf( tokens, name ) ) {
		scale[ key ] = {
			...scale[ key ],
			size: typeof size === 'object' ? { ...size } : size,
		};
	}
	return {
		...tokens,
		typography: { ...tokens.typography, scale },
	} as Tokens;
}

const fontsOf = ( tokens: Tokens ) =>
	( tokens.typography as unknown as { fonts: Record< string, FontToken > } )
		.fonts;

 
function withFontToken(
	tokens: Tokens,
	key: string,
	change: ( font: FontToken ) => void
): Tokens {
	const next = JSON.parse( JSON.stringify( tokens ) ) as Tokens;
	change( fontsOf( next )[ key ] );
	return next;
}

function NameInput( {
	value,
	label,
	onCommit,
}: {
	value: string;
	label: string;
	onCommit: ( name: string ) => void;
} ) {
	const [ draft, setDraft ] = useState( value );
	useEffect( () => setDraft( value ), [ value ] );
	return (
		<input
			type="text"
			className="zz-design__name-input zz-design__font-name"
			value={ draft }
			maxLength={ 60 }
			aria-label={ label }
			onChange={ ( event ) => {
				setDraft( event.target.value );
				if ( event.target.value.trim() ) {
					onCommit( event.target.value );
				}
			} }
			onBlur={ () => {
				if ( ! draft.trim() ) {
					onCommit( '' );
					setDraft( value );
				}
			} }
		/>
	);
}

 
function usesOf( tokens: Tokens, name: string, device: Device ): string {
	const scale = (
		tokens.typography as unknown as {
			scale: Record<
				string,
				{ font: string; size: Responsive< string > }
			>;
		}
	 ).scale;
	const bp = breakpointsFrom( tokens.breakpoints );
	return [
		...BASE_TEXT_STYLES.filter( ( key ) => scale[ key ] ),
		...Object.keys( scale ).filter(
			( key ) => ! BASE_TEXT_STYLES.includes( key )
		),
	]
		.filter( ( key ) => scale[ key ].font === name )
		.map( ( key ) => {
			const size =
				atDevice( scale[ key ].size, device ) ??
				inheritedAt( scale[ key ].size, device, bp ) ??
				atDevice( scale[ key ].size, 'desktop' );
			return `${ textStyleName( key ) } ${ size ?? '' }`.trim();
		} )
		.join( ' · ' );
}

function FontCard( {
	tokens,
	name,
	bundled,
	device,
	onChange,
	onInstalled,
}: {
	tokens: Tokens;
	name: string;
	bundled: FontChoice[];
	device: Device;
	onChange: ( tokens: Tokens ) => void;
	onInstalled: ( family: string ) => void;
} ) {
	
	const [ open, setOpen ] = useState( false );
	const id = useId();
	const font = fontsOf( tokens )[ name ];
	const label = tokenLabel( tokens, 'fonts', name );
	const custom = isCustom( 'fonts', name );
	const stacks = fallbackStacks();
	const fallback = font.fallback ?? '';
	const uses = usesOf( tokens, name, device );
	const styleKeys = stylesOf( tokens, name );
	const setLook = ( field: keyof FontToken, next: unknown ) =>
		onChange(
			withFontToken( tokens, name, ( target ) => {
				if ( next === undefined ) {
					delete target[ field ];
				} else {
					( target as unknown as Record< string, unknown > )[
						field
					] = next;
				}
			} )
		);
	const toggleLabel = open
		? sprintf(
				/* translators: %s: Font name, e.g. Headings. */
				__( 'Close “%s”', 'blubiq' ),
				label
			)
		: sprintf(
				/* translators: %s: Font name, e.g. Headings. */
				__( 'Open “%s”', 'blubiq' ),
				label
			);
	return (
		<div
			className={ `zz-design__font${ open ? ' is-open' : '' }` }
			data-zz-token={ `font:${ name }` }
		>
			<div className="zz-design__font-row">
				<span className="zz-design__font-label">{ label }</span>
				<FontPicker
					label={ label }
					hideLabel
					family={ font.family }
					fallback={ font.fallback }
					source={ font.source }
					bundled={ bundled }
					onInstalled={ onInstalled }
					onChange={ ( picked ) =>
						onChange(
							withFontToken( tokens, name, ( target ) => {
								target.family = picked.family;
								target.source = picked.source;
								target.fallback = fallbackFor(
									picked.category as FontCategory,
									target.fallback
								);
							} )
						)
					}
				/>
				<Tooltip text={ toggleLabel }>
					<button
						type="button"
						className="zz-design__font-toggle"
						aria-expanded={ open }
						aria-controls={ id }
						aria-label={ toggleLabel }
						onClick={ () => setOpen( ! open ) }
					>
						<Icon name="chevron-down" size={ 16 } />
					</button>
				</Tooltip>
			</div>
			{ uses && <p className="zz-design__font-uses">{ uses }</p> }
			<Collapse open={ open } id={ id }>
				<div className="zz-design__font-body zz-stagger">
					<div className="zz-design__font-head">
						<span className="zz-field__label">
							{ __( 'Name', 'blubiq' ) }
						</span>
						<NameInput
							value={ label }
							label={ sprintf(
								/* translators: %s: Current font name. */
								__( 'Font name %s', 'blubiq' ),
								label
							) }
							onCommit={ ( next ) =>
								onChange(
									withLabel( tokens, 'fonts', name, next )
								)
							}
						/>
						{ custom && (
							<Tooltip
								text={ sprintf(
									/* translators: %s: Font name. */
									__( 'Delete the font “%s”', 'blubiq' ),
									label
								) }
							>
								<button
									type="button"
									className="zz-design__remove"
									aria-label={ sprintf(
										/* translators: %s: Font name. */
										__( 'Delete the font “%s”', 'blubiq' ),
										label
									) }
									onClick={ () =>
										onChange( removeFont( tokens, name ) )
									}
								>
									<Icon name="trash" size={ 15 } />
								</button>
							</Tooltip>
						) }
					</div>
					<Select
						label={ __(
							'Fallback if the font doesn’t load',
							'blubiq'
						) }
						help={ __(
							'A font every device already has: it shows while the site font loads, or in its place if it doesn’t arrive. Choose a similar one, so the page doesn’t change appearance. Sans-serif are clean letters, like Arial; serif those with strokes at the ends, like Times.',
							'blubiq'
						) }
						value={ fallback }
						options={ [
							...stacks,
							
							...( fallback &&
							! stacks.some( ( s ) => s.value === fallback )
								? [ { value: fallback, label: fallback } ]
								: [] ),
						] }
						onChange={ ( next ) =>
							onChange(
								withFontToken( tokens, name, ( target ) => {
									target.fallback = next;
								} )
							)
						}
					/>
					{   }
					<ResponsiveField
						active
						perDevice={ typeof font.size === 'object' }
					>
						<UnitSlider
							label={ _x(
								'Size',
								'design fonts, type scale',
								'blubiq'
							) }
							help={ __(
								'The size of text styles with this font that don’t have their own. With “Use it in styles” they all take it, also per device.',
								'blubiq'
							) }
							units={ [ 'px', 'rem', 'em', 'vw' ] }
							ranges={ {
								px: { min: 8, max: 160, step: 1 },
								rem: { min: 0.5, max: 10, step: 0.05 },
								em: { min: 0.5, max: 10, step: 0.05 },
								vw: { min: 0.5, max: 15, step: 0.1 },
							} }
							custom
							value={ atDevice( font.size, device ) }
							onChange={ ( next ) =>
								setLook(
									'size',
									withDevice(
										font.size,
										device,
										next === undefined
											? undefined
											: String( next )
									)
								)
							}
						/>
					</ResponsiveField>
					{ font.size !== undefined && styleKeys.length > 0 && (
						<Button
							variant="secondary"
							size="compact"
							className="zz-design__font-apply"
							onClick={ () =>
								onChange( withStyleSizes( tokens, name ) )
							}
						>
							{ sprintf(
								/* translators: %d: Number of text styles. */
								_n(
									'Use it in the %d style with this font',
									'Use it in the %d styles with this font',
									styleKeys.length,
									'blubiq'
								),
								styleKeys.length
							) }
						</Button>
					) }
					<ResponsiveField active>
						<ColorControl
							label={ __( 'Color', 'blubiq' ) }
							help={ __(
								'The color of text styles with this font that don’t have their own (Type scale). A color chosen in the style or widget wins; in a section with a color scheme, the scheme’s applies.',
								'blubiq'
							) }
							value={ atDevice( font.color, device ) }
							free
							onChange={ ( next ) =>
								setLook(
									'color',
									withDevice( font.color, device, next )
								)
							}
						/>
					</ResponsiveField>
					{   }
					<h4 className="zz-style__subtitle zz-design__look-title">
						{ __( 'Text appearance', 'blubiq' ) }
						<HelpTip
							text={ __(
								'They apply to text styles with this font (Heading 1, Paragraph…), if the style doesn’t choose otherwise in the type scale.',
								'blubiq'
							) }
						/>
					</h4>
					<TextLookFields
						value={ font }
						onChange={ ( field, next ) => setLook( field, next ) }
					/>
				</div>
			</Collapse>
		</div>
	);
}










export function DesignFonts( {
	tokens,
	bundled,
	onChange,
	onInstalled,
}: {
	tokens: Tokens;
	bundled: FontChoice[];
	onChange: ( tokens: Tokens ) => void;
	onInstalled: ( family: string ) => void;
} ) {
	const [ added, setAdded ] = useState< string | null >( null );
	const editorDevice = useEditorStore( ( s ) => s.device );
	const device: Device =
		! isCustomKey( editorDevice ) && editorDevice
			? ( editorDevice as Device )
			: 'desktop';
	useEffect( () => {
		if ( ! added ) {
			return;
		}
		
		document
			.querySelector< HTMLButtonElement >(
				`[data-zz-token="${ added }"] .zz-design__font-toggle[aria-expanded="false"]`
			)
			?.click();
		const timer = setTimeout( () => {
			const input = document.querySelector< HTMLInputElement >(
				`[data-zz-token="${ added }"] .zz-design__name-input`
			);
			input?.focus();
			input?.select();
		}, 50 );
		setAdded( null );
		return () => clearTimeout( timer );
	}, [ added ] );
	return (
		<section className="zz-design__section zz-design__fonts">
			<h3 className="zz-style__title">{ __( 'Font', 'blubiq' ) }</h3>
			<div className="zz-design__font-list">
				{ editableFonts( tokens ).map( ( name ) => (
					<FontCard
						key={ name }
						tokens={ tokens }
						name={ name }
						bundled={ bundled }
						device={ device }
						onChange={ onChange }
						onInstalled={ onInstalled }
					/>
				) ) }
			</div>
			<Button
				variant="secondary"
				className="zz-design__add"
				icon={ <Icon name="plus" size={ 16 } /> }
				onClick={ () => {
					const next = addFont( tokens );
					onChange( next.tokens );
					setAdded( `font:${ next.key }` );
				} }
			>
				{ __( 'Add a font', 'blubiq' ) }
			</Button>
		</section>
	);
}

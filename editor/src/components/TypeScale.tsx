












import { Button } from '../ui/Button';
import { __, sprintf, _x } from '../i18n';
import type { TokensState } from '../api/types';
import {
	breakpointsFrom,
	CODES,
	type Device,
	parentOf,
	WIDTHS,
} from '../../../schema/breakpoints';
import { deviceLabel, isCustomKey } from '../document/responsive';
import { ColorControl } from '../inspector/ColorControl';
import { editedFont, FontChoiceField } from '../inspector/FontField';
import { ResponsiveField } from './DeviceMark';
import { fontStack } from '../design/fonts';
import { BASE_TEXT_STYLES, textStyleName } from '../design/textStyles';
import { UnitSlider } from '../inspector/Dimensions';
import { useEditorStore } from '../store';
import { Details } from '../ui/Collapse';
import { zzPrompt } from '../ui/confirm';
import { GuideButton } from '../ui/GuideButton';
import { Icon } from '../ui/Icon';
import { Tooltip } from '../ui/Tooltip';
import { TextStylesGuide } from './TextStylesGuide';
import {
	atDevice,
	RESPONSIVE_LOOK,
	type Responsive,
	type TextLook,
	TextLookFields,
	withDevice,
} from './TextLookFields';

type Tokens = TokensState[ 'tokens' ];
type Style = TextLook & {
	font: string;
	size: Responsive< string >;
	color?: Responsive< string >;
};
type FontToken = TextLook & { family: string; fallback?: string };

const typographyOf = ( tokens: Tokens ) =>
	tokens.typography as unknown as {
		fonts: Record< string, FontToken >;
		scale: Record< string, Style >;
	};









export function inheritedAt< T >(
	value: Responsive< T > | undefined,
	device: Device,
	bp: ReturnType< typeof breakpointsFrom >
): T | undefined {
	for (
		let at: Device | null = parentOf( bp, device );
		at;
		at = parentOf( bp, at )
	) {
		const found = atDevice( value, at );
		if ( found !== undefined ) {
			return found;
		}
	}
	return undefined;
}

 
function ScaleGuide( { tokens }: { tokens: Tokens } ) {
	const bp = breakpointsFrom( tokens.breakpoints );
	return (
		<div className="zz-text-guide">
			<p className="zz-guide-modal__what">
				{ __(
					'The type scale is the list of the site’s text styles. Every heading and paragraph uses one (in widgets’ “Text style”): changing a style here changes all the texts that use it, on all pages.',
					'blubiq'
				) }
			</p>
			<h3>{ __( 'How to set it', 'blubiq' ) }</h3>
			<ul>
				<li>
					{ __(
						'Choose the device with the icon next to the label (or at the top, in the bar): the preview changes too. Then type the size, with the unit you prefer (px, rem, em, vw or a free-form size like clamp()). Same for color, line height and spacing.',
						'blubiq'
					) }
				</li>
				<li>
					{ __(
						'A device with no value uses the value of the nearest device toward desktop: you see it in gray in the field.',
						'blubiq'
					) }
				</li>
				<li>
					{ bp.mode === 'fluid'
						? __(
								'With fluid responsiveness, between two devices with a value the size moves gradually from one to the other: desktop and mobile are enough.',
								'blubiq'
							)
						: __(
								'With classic responsiveness, each device keeps its own value until the next.',
								'blubiq'
							) }
				</li>
				<li>
					{ __(
						'Weight, line height and the other values left empty come from the look of the chosen font (Global fonts).',
						'blubiq'
					) }
				</li>
			</ul>
			<h3>{ __( 'The site’s devices', 'blubiq' ) }</h3>
			<ul className="zz-text-guide__levels">
				{ [ ...bp.active ].reverse().map( ( device ) => (
					<li key={ device }>
						<b>{ CODES[ device ] }</b>
						<span>
							{ sprintf(
								/* translators: 1: Device, 2: Width in px. */
								__( '%1$s, from %2$d px', 'blubiq' ),
								deviceLabel( device ),
								WIDTHS[ device ]
							) }
						</span>
					</li>
				) ) }
			</ul>
			<h3>{ __( 'The styles and when to use them', 'blubiq' ) }</h3>
			<TextStylesGuide intro={ false } />
		</div>
	);
}

function StyleCard( {
	tokens,
	name,
	device,
	onChange,
	onFont,
	onBodyColor,
}: {
	tokens: Tokens;
	name: string;
	device: Device;
	onChange: ( mutate: ( style: Style | null ) => Style | null ) => void;
	 
	onFont: ( key: string, fonts: Record< string, FontToken > ) => void;
	 
	onBodyColor: ( color: Responsive< string > | undefined ) => void;
} ) {
	const typography = typographyOf( tokens );
	const style = typography.scale[ name ];
	const font = typography.fonts[ style.font ];
	const bp = breakpointsFrom( tokens.breakpoints );
	const size = atDevice( style.size, device );
	const shownSize =
		size ??
		inheritedAt( style.size, device, bp ) ??
		atDevice( style.size, 'desktop' );
	
	const body = name === 'body';
	const colors = body
		? ( (
				tokens.theme as
					{ body?: { color?: Responsive< string > } } | undefined
			 )?.body?.color as Responsive< string > | undefined )
		: style.color;
	const color = atDevice( colors, device );
	const inheritedColor =
		device === 'desktop' ? undefined : inheritedAt( colors, device, bp );
	const shownColor = color ?? inheritedColor;
	const custom = ! BASE_TEXT_STYLES.includes( name );
	
	const placeholder: Partial< Record< keyof TextLook, string > > = {};
	for ( const field of RESPONSIVE_LOOK ) {
		const inherited =
			device === 'desktop'
				? undefined
				: inheritedAt(
						style[ field ] as Responsive< string >,
						device,
						bp
					);
		const fromFont = font?.[ field ];
		const shown =
			inherited ??
			( typeof fromFont === 'object' ? undefined : fromFont );
		if ( shown !== undefined ) {
			placeholder[ field ] = String( shown );
		}
	}
	if ( font?.weight ) {
		placeholder.weight = sprintf(
			/* translators: %d: Font weight, e.g. 700. */
			__( 'From the font (%d)', 'blubiq' ),
			font.weight
		);
	}
	return (
		<Details
			defaultOpen={ false }
			className="zz-scale__style"
			summaryClassName="zz-scale__summary"
			chevron
			summary={
				<span
					className="zz-scale__sample"
					style={ {
						fontFamily: font
							? fontStack( font.family, font.fallback )
							: undefined,
						fontWeight: style.weight ?? font?.weight,
						fontStyle: style.style ?? font?.style,
						textTransform: ( style.transform ??
							font?.transform ) as React.CSSProperties[ 'textTransform' ],
					} }
				>
					{ textStyleName( name ) }
					<span className="zz-scale__size">
						{ shownColor && (
							<i
								className="zz-scale__dot"
								style={ {
									background:
										(
											tokens.colors as Record<
												string,
												string
											>
										 )[ shownColor ] ?? shownColor,
								} }
							/>
						) }
						{ String( shownSize ?? '' ) }
					</span>
				</span>
			}
		>
			<div className="zz-scale__fields">
				{   }
				<FontChoiceField
					label={ __( 'Font', 'blubiq' ) }
					value={ style.font }
					tokens={ tokens }
					required
					onChoose={ ( key, token ) => {
						if ( key ) {
							onFont( key, token ? { [ key ]: token } : {} );
						}
					} }
					onEditGlobal={ ( key, picked ) =>
						onFont( style.font, {
							[ key ]: editedFont(
								typography.fonts[ key ],
								picked
							) as FontToken,
						} )
					}
				/>
				<ResponsiveField
					active
					perDevice={ typeof style.size === 'object' }
				>
					<UnitSlider
						label={ _x(
							'Size',
							'design fonts, type scale',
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
						value={ size }
						placeholder={
							device === 'desktop'
								? undefined
								: inheritedAt( style.size, device, bp )
						}
						onChange={ ( next ) =>
							onChange( ( current ) => {
								if ( ! current ) {
									return current;
								}
								const value = withDevice(
									current.size,
									device,
									next === undefined
										? undefined
										: String( next )
								);
								
								return value === undefined ||
									atDevice( value, 'desktop' ) === undefined
									? current
									: { ...current, size: value };
							} )
						}
					/>
				</ResponsiveField>
				<ResponsiveField active>
					<ColorControl
						label={ __( 'Color', 'blubiq' ) }
						help={
							body
								? __(
										'The body text color, the same as Theme style › Typography. In a section with a color scheme, the scheme’s color applies.',
										'blubiq'
									)
								: __(
										'The color of texts with this style, which can also differ by device. A color chosen in the widget wins; in a section with a color scheme, the scheme’s color applies.',
										'blubiq'
									)
						}
						value={ color }
						free
						onChange={ ( next ) => {
							const value = withDevice( colors, device, next );
							if ( body ) {
								onBodyColor( value );
								return;
							}
							onChange( ( current ) => {
								if ( ! current ) {
									return current;
								}
								const copy = { ...current };
								if ( value === undefined ) {
									delete copy.color;
								} else {
									copy.color = value;
								}
								return copy;
							} );
						} }
					/>
				</ResponsiveField>
				<TextLookFields
					value={ style }
					device={ device }
					placeholder={ placeholder }
					onChange={ ( field, next ) =>
						onChange( ( current ) => {
							if ( ! current ) {
								return current;
							}
							const copy = { ...current } as Record<
								string,
								unknown
							>;
							if ( next === undefined ) {
								delete copy[ field ];
							} else {
								copy[ field ] = next;
							}
							return copy as unknown as Style;
						} )
					}
				/>
				{ custom && (
					<Button
						variant="primary"
						isDestructive
						className="zz-scale__remove"
						icon={ <Icon name="trash" size={ 15 } /> }
						onClick={ () => onChange( () => null ) }
					>
						{ __( 'Delete the style', 'blubiq' ) }
					</Button>
				) }
			</div>
		</Details>
	);
}








export function TypeScale( {
	tokens,
	onChange,
}: {
	tokens: Tokens;
	onChange: ( tokens: Tokens ) => void;
} ) {
	
	const editorDevice = useEditorStore( ( s ) => s.device );
	const device: Device =
		! isCustomKey( editorDevice ) && editorDevice
			? ( editorDevice as Device )
			: 'desktop';
	const scale = typographyOf( tokens ).scale;
	const keys = [
		...BASE_TEXT_STYLES.filter( ( key ) => scale[ key ] ),
		...Object.keys( scale ).filter(
			( key ) => ! BASE_TEXT_STYLES.includes( key )
		),
	];
	const change = (
		name: string,
		mutate: ( style: Style | null ) => Style | null
	) => {
		const next = JSON.parse( JSON.stringify( tokens ) ) as Tokens;
		const target = typographyOf( next ).scale;
		const result = mutate( target[ name ] );
		if ( result ) {
			target[ name ] = result;
		} else {
			delete target[ name ];
		}
		onChange( next );
	};
	const add = async () => {
		const label = await zzPrompt(
			{
				title: __( 'New text style', 'blubiq' ),
				text: __(
					'A short name, for example “quote” or “label”: you’ll find it in widgets’ “Text style”.',
					'blubiq'
				),
				confirmLabel: __( 'Add', 'blubiq' ),
				tone: 'info',
			},
			{ label: __( 'Name', 'blubiq' ), value: '' }
		);
		const key = ( label ?? '' )
			.normalize( 'NFD' )
			.replace( /[̀-ͯ]/g, '' )
			.toLowerCase()
			.replace( /[^a-z0-9]+/g, '-' )
			.replace( /^-+|-+$/g, '' )
			.slice( 0, 40 );
		if ( ! key || scale[ key ] ) {
			return;
		}
		const next = JSON.parse( JSON.stringify( tokens ) ) as Tokens;
		const body = typographyOf( next ).scale.body;
		typographyOf( next ).scale[ key ] = body
			? { font: body.font, size: body.size }
			: { font: 'body', size: '1rem' };
		onChange( next );
	};
	return (
		<section className="zz-design__section zz-scale">
			<h3 className="zz-style__title zz-scale__title">
				{ __( 'Type scale', 'blubiq' ) }
				<GuideButton title={ __( 'Type scale', 'blubiq' ) } wide>
					{ () => <ScaleGuide tokens={ tokens } /> }
				</GuideButton>
			</h3>
			<div className="zz-scale__list">
				{ keys.map( ( name ) => (
					<StyleCard
						key={ name }
						tokens={ tokens }
						name={ name }
						device={ device }
						onChange={ ( mutate ) => change( name, mutate ) }
						onFont={ ( key, fonts ) => {
							const next = JSON.parse(
								JSON.stringify( tokens )
							) as Tokens;
							const all = typographyOf( next );
							Object.assign( all.fonts, fonts );
							all.scale[ name ] = {
								...all.scale[ name ],
								font: key,
							};
							onChange( next );
						} }
						onBodyColor={ ( color ) => {
							const next = JSON.parse(
								JSON.stringify( tokens )
							) as Tokens;
							const theme = ( next.theme ?? {} ) as Record<
								string,
								Record< string, unknown >
							>;
							const bodyTheme = { ...( theme.body ?? {} ) };
							if ( color === undefined ) {
								delete bodyTheme.color;
							} else {
								bodyTheme.color = color;
							}
							if ( Object.keys( bodyTheme ).length ) {
								theme.body = bodyTheme;
							} else {
								delete theme.body;
							}
							if ( Object.keys( theme ).length ) {
								next.theme = theme as Tokens[ 'theme' ];
							} else {
								delete next.theme;
							}
							onChange( next );
						} }
					/>
				) ) }
			</div>
			<Tooltip
				text={ __(
					'One more style, for example for quotes or labels',
					'blubiq'
				) }
			>
				<Button
					variant="secondary"
					className="zz-design__add"
					icon={ <Icon name="plus" size={ 16 } /> }
					onClick={ () => void add() }
				>
					{ __( 'Add a style', 'blubiq' ) }
				</Button>
			</Tooltip>
		</section>
	);
}

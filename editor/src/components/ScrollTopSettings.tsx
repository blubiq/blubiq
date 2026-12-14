










import { useEffect, useRef, useState } from 'react';
import { area } from '../api/current';
import { Notice } from '../ui/Notice';
import { TextControl } from '../ui/TextControl';
import { __, sprintf, _x } from '../i18n';
import { ColorControl } from '../inspector/ColorControl';
import {
	DimensionsControl,
	RadiusControl,
	type Side,
	UnitSlider,
} from '../inspector/Dimensions';
import type { NumberUnit } from '../inspector/units';
import { IconField } from '../inspector/IconField';
import { Choice } from '../ui/controls';
import { InfoToggle, LabelWithHelp } from '../ui/InfoTip';
import { Select } from '../ui/Select';
import { ToggleControl } from '../ui/Switch';
import { applyScrollTop, canvasDocument, onCanvasLoad } from './canvasLive';
import { DraftActions, LiveSection, useLiveSettings } from './liveSettings';
import {
	DEFAULT_SCROLL_TOP,
	radiusFrom,
	SCROLL_TOP_ICON,
	SCROLL_TOP_SIZE,
	type ScrollTopCorner,
	type ScrollTopMotion,
	type ScrollTopSettings as Settings,
	type ScrollTopSides,
	type ScrollTopState,
	sidesFrom,
	sizeFrom,
} from './scrollTop';
import './liveSettings.css';

 
const PATH = 'scroll-top';

 
const iconFrom = ( value: unknown ): number => {
	const amount = parseFloat( String( value ?? '' ) );
	return Number.isFinite( amount )
		? Math.round(
				Math.min(
					SCROLL_TOP_ICON.max,
					Math.max( SCROLL_TOP_ICON.min, amount )
				)
			)
		: DEFAULT_SCROLL_TOP.iconSize;
};

 
const SIDE_UNITS: NumberUnit[] = [ 'px', 'rem', 'em', '%', 'vw', 'vh' ];

 
const RADIUS_UNITS: NumberUnit[] = [ 'px', '%', 'em', 'rem' ];

const sameSides = ( sides: ScrollTopSides ) =>
	sides.top === sides.right &&
	sides.top === sides.bottom &&
	sides.top === sides.left;











function SidesField( {
	label,
	help,
	value,
	start,
	onChange,
}: {
	label: string;
	help?: string;
	value: ScrollTopSides;
	start: ScrollTopSides;
	onChange: ( value: ScrollTopSides ) => void;
} ) {
	const [ linked, setLinked ] = useState( () => sameSides( value ) );
	return (
		<DimensionsControl
			label={ label }
			help={ help }
			values={ value }
			defaults={ start }
			tokens={ [] }
			free
			units={ SIDE_UNITS }
			linked={ linked }
			onLink={ ( next ) => {
				if ( next && ! sameSides( value ) ) {
					onChange(
						sidesFrom(
							value,
							{
								right: value.top,
								bottom: value.top,
								left: value.top,
							},
							start
						)
					);
				}
				setLinked( next );
			} }
			onChange={ ( changes ) => {
				if ( linked ) {
					const one = Object.values( changes )[ 0 ];
					onChange(
						sidesFrom(
							value,
							{ top: one, right: one, bottom: one, left: one },
							start
						)
					);
					return;
				}
				onChange(
					sidesFrom(
						value,
						changes as Partial< Record< Side, string > >,
						start
					)
				);
			} }
		/>
	);
}

export function ScrollTopSettings() {
	const svg = useRef< string | undefined >( undefined );
	const latest = useRef< Settings | null >( null );
	const live = useLiveSettings< Settings, ScrollTopState >(
		PATH,
		( state ) => {
			svg.current = state.svg ?? svg.current;
			const doc = canvasDocument();
			if ( doc ) {
				applyScrollTop( doc, latest.current ?? state.settings, {
					svg: state.svg,
				} );
			}
		},
		{
			
			manual: true,
			onDiscard: ( state ) => {
				const doc = canvasDocument();
				if ( doc ) {
					applyScrollTop( doc, state.settings, { svg: state.svg } );
				}
			},
		}
	);
	
	const savedState = useRef< ScrollTopState | null >( null );
	savedState.current = live.state;
	useEffect(
		() => () => {
			const doc = canvasDocument();
			const state = savedState.current;
			if ( doc && state ) {
				applyScrollTop( doc, state.settings, {
					svg: state.svg,
					pin: false,
				} );
			}
		},
		[]
	);
	const { draft } = live;
	latest.current = draft;
	if ( live.state?.svg && ! svg.current ) {
		svg.current = live.state.svg;
	}

	
	const previous = useRef< Settings | null >( null );
	useEffect( () => {
		const doc = canvasDocument();
		if ( ! draft || ! doc ) {
			return;
		}
		const before = previous.current;
		previous.current = draft;
		applyScrollTop( doc, draft, {
			replay:
				!! before &&
				( before.motion !== draft.motion ||
					before.duration !== draft.duration ||
					( ! before.enabled && draft.enabled ) ),
		} );
	}, [ draft ] );

	
	useEffect(
		() =>
			onCanvasLoad( ( doc ) => {
				if ( latest.current ) {
					applyScrollTop( doc, latest.current, { svg: svg.current } );
				}
			} ),
		[]
	);

	if ( live.loadError ) {
		return (
			<Notice status="error" isDismissible={ false }>
				{ live.loadError }
			</Notice>
		);
	}
	if ( ! draft ) {
		return null;
	}

	const set = < K extends keyof Settings >( key: K, value: Settings[ K ] ) =>
		live.set( { [ key ]: value } as Partial< Settings > );
	 
	const preview = ( patch: Partial< Settings > ) => {
		const doc = canvasDocument();
		if ( doc ) {
			applyScrollTop( doc, { ...draft, ...patch } );
		}
	};

	return (
		<div className="zz-live zz-scrolltop-settings">
			<div className="zz-live__head">
				<ToggleControl
					__nextHasNoMarginBottom
					label={ __( 'Enable the button', 'blubiq' ) }
					help={ __(
						'It appears on all pages of the site and here on the page. When off, the other settings are kept.',
						'blubiq'
					) }
					checked={ draft.enabled }
					onChange={ ( enabled ) => set( 'enabled', enabled ) }
				/>
			</div>

			<ScrollTopFields
				draft={ draft }
				set={ set }
				preview={ preview }
				onIcon={ ( icon ) => {
					live.set( { icon } );
					
					void Promise.resolve()
						.then( () => area( 'site' ).scrollTopPreview( icon ) )
						.then( ( state ) => {
							const doc = canvasDocument();
							if ( doc && state.preview && latest.current ) {
								applyScrollTop(
									doc,
									{ ...latest.current, icon },
									{ svg: state.preview }
								);
							}
						} );
				} }
			/>
			<DraftActions live={ live } />
		</div>
	);
}












export function ScrollTopFields( {
	draft,
	set,
	preview,
	onIcon,
}: {
	draft: Settings;
	set: < K extends keyof Settings >( key: K, value: Settings[ K ] ) => void;
	preview: ( patch: Partial< Settings > ) => void;
	onIcon: ( icon: string ) => void;
} ) {
	const [ vertical, horizontal ] = draft.corner.split( '-' ) as [
		'top' | 'bottom',
		'left' | 'center' | 'right',
	];
	return (
		<>
			<LiveSection title={ __( 'Position', 'blubiq' ) }>
				<Choice
					label={ __( 'Side', 'blubiq' ) }
					variant="segmented"
					allowUnset={ false }
					value={ vertical }
					options={ [
						{
							value: 'bottom',
							label: __( 'At the bottom', 'blubiq' ),
						},
						{ value: 'top', label: __( 'At the top', 'blubiq' ) },
					] }
					onChange={ ( next ) =>
						set(
							'corner',
							`${ next === 'top' ? 'top' : 'bottom' }-${
								horizontal
							}` as ScrollTopCorner
						)
					}
				/>
				<Choice
					label={ __( 'Corner', 'blubiq' ) }
					variant="segmented"
					allowUnset={ false }
					value={ horizontal }
					options={ [
						{
							value: 'left',
							label: _x(
								'Left',
								'noun, position label',
								'blubiq'
							),
						},
						{
							value: 'center',
							label: _x(
								'Center',
								'noun, grid position',
								'blubiq'
							),
						},
						{
							value: 'right',
							label: _x(
								'Right',
								'noun, position label',
								'blubiq'
							),
						},
					] }
					onChange={ ( next ) =>
						set(
							'corner',
							`${ vertical }-${ next }` as ScrollTopCorner
						)
					}
				/>
				<SidesField
					label={ __( 'Distance from the edges', 'blubiq' ) }
					help={ __(
						'The sides toward the chosen corner count: at bottom right, Bottom and Right.',
						'blubiq'
					) }
					value={ draft.offsets }
					start={ DEFAULT_SCROLL_TOP.offsets }
					onChange={ ( offsets ) => set( 'offsets', offsets ) }
				/>
			</LiveSection>

			<LiveSection title={ __( 'Appearance', 'blubiq' ) }>
				<IconField
					label={ __( 'Icon', 'blubiq' ) }
					value={ draft.icon }
					required
					codeInput={ null }
					onChange={ ( icon ) =>
						onIcon( icon ?? DEFAULT_SCROLL_TOP.icon )
					}
				/>
				<UnitSlider
					label={ __( 'Icon size', 'blubiq' ) }
					units={ [ 'px' ] }
					ranges={ {
						px: {
							min: SCROLL_TOP_ICON.min,
							max: SCROLL_TOP_ICON.max,
							step: 1,
						},
					} }
					value={ `${ draft.iconSize }px` }
					placeholder={ `${ DEFAULT_SCROLL_TOP.iconSize }px` }
					onPreview={ ( next ) =>
						preview( { iconSize: iconFrom( next ) } )
					}
					onChange={ ( next ) => set( 'iconSize', iconFrom( next ) ) }
				/>
				<UnitSlider
					label={ __( 'Button size', 'blubiq' ) }
					help={ __(
						'The minimum side: the button gets wider if the icon and inner space don’t fit.',
						'blubiq'
					) }
					units={ [ 'px' ] }
					ranges={ {
						px: {
							min: SCROLL_TOP_SIZE.min,
							max: SCROLL_TOP_SIZE.max,
							step: 1,
						},
					} }
					value={ `${ draft.size }px` }
					placeholder={ `${ DEFAULT_SCROLL_TOP.size }px` }
					onPreview={ ( next ) =>
						preview( {
							size: next
								? sizeFrom( next )
								: DEFAULT_SCROLL_TOP.size,
						} )
					}
					onChange={ ( next ) =>
						set(
							'size',
							next === undefined
								? DEFAULT_SCROLL_TOP.size
								: sizeFrom( next )
						)
					}
				/>
				<SidesField
					label={ __( 'Inner space', 'blubiq' ) }
					help={ __(
						'Between the icon and the button’s edge.',
						'blubiq'
					) }
					value={ draft.padding }
					start={ DEFAULT_SCROLL_TOP.padding }
					onChange={ ( padding ) => set( 'padding', padding ) }
				/>
				<RadiusControl
					label={ __( 'Border radius', 'blubiq' ) }
					help={ __(
						'At 0 the corners are sharp; as a percentage, 50 makes a circle.',
						'blubiq'
					) }
					units={ RADIUS_UNITS }
					value={ draft.radius }
					placeholder={ DEFAULT_SCROLL_TOP.radius }
					onChange={ ( next ) => set( 'radius', radiusFrom( next ) ) }
				/>
				<ColorControl
					label={ __( 'Background color', 'blubiq' ) }
					value={ draft.background }
					free
					required
					onPreview={ ( background ) =>
						background && preview( { background } )
					}
					onChange={ ( next ) =>
						set(
							'background',
							next ?? DEFAULT_SCROLL_TOP.background
						)
					}
				/>
				<ColorControl
					label={ __( 'Icon color', 'blubiq' ) }
					value={ draft.color }
					free
					required
					onPreview={ ( color ) => color && preview( { color } ) }
					onChange={ ( next ) =>
						set( 'color', next ?? DEFAULT_SCROLL_TOP.color )
					}
				/>
				<ColorControl
					label={ __( 'Background on hover', 'blubiq' ) }
					value={ draft.hoverBackground || undefined }
					free
					onPreview={ ( hoverBackground ) =>
						hoverBackground && preview( { hoverBackground } )
					}
					onChange={ ( next ) =>
						set( 'hoverBackground', next ?? '' )
					}
				/>
				<ColorControl
					label={ __( 'Icon on hover', 'blubiq' ) }
					value={ draft.hoverColor || undefined }
					free
					onPreview={ ( hoverColor ) =>
						hoverColor && preview( { hoverColor } )
					}
					onChange={ ( next ) => set( 'hoverColor', next ?? '' ) }
				/>
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={
						<LabelWithHelp
							label={ __(
								'Text for screen reader users',
								'blubiq'
							) }
							help={ __(
								'If left empty, the button is called “Back to top”.',
								'blubiq'
							) }
						/>
					}
					value={ draft.label }
					maxLength={ 60 }
					onChange={ ( label ) => set( 'label', label ) }
				/>
			</LiveSection>

			<LiveSection title={ __( 'When it appears', 'blubiq' ) }>
				<Select
					label={ __( 'Moment', 'blubiq' ) }
					value={ draft.trigger }
					search="off"
					options={ [
						{
							value: 'scroll',
							label: __( 'After a certain scroll', 'blubiq' ),
						},
						{
							value: 'first-section',
							label: __(
								'After passing the first section',
								'blubiq'
							),
						},
					] }
					onChange={ ( trigger ) =>
						set(
							'trigger',
							trigger === 'first-section'
								? 'first-section'
								: 'scroll'
						)
					}
				/>
				{ draft.trigger === 'scroll' && (
					<UnitSlider
						label={ __( 'Scroll pixels', 'blubiq' ) }
						units={ [ 'none' ] }
						ranges={ { none: { min: 50, max: 2000, step: 10 } } }
						value={ draft.after }
						placeholder={ String( DEFAULT_SCROLL_TOP.after ) }
						onChange={ ( next ) =>
							set(
								'after',
								next === undefined
									? DEFAULT_SCROLL_TOP.after
									: Number( next )
							)
						}
					/>
				) }
				<Choice
					label={ __( 'Entry and exit movement', 'blubiq' ) }
					variant="segmented"
					allowUnset={ false }
					value={ draft.motion }
					options={ [
						{ value: 'fade', label: __( 'Fade', 'blubiq' ) },
						{
							value: 'slide',
							label: __( 'From the bottom', 'blubiq' ),
						},
						{ value: 'scale', label: __( 'Zoom', 'blubiq' ) },
					] }
					onChange={ ( motion ) =>
						set( 'motion', motion as ScrollTopMotion )
					}
				/>
				<UnitSlider
					label={ __( 'Duration (ms)', 'blubiq' ) }
					units={ [ 'none' ] }
					ranges={ { none: { min: 150, max: 600, step: 10 } } }
					value={ draft.duration }
					placeholder={ String( DEFAULT_SCROLL_TOP.duration ) }
					onChange={ ( next ) =>
						set(
							'duration',
							next === undefined
								? DEFAULT_SCROLL_TOP.duration
								: Number( next )
						)
					}
				/>
			</LiveSection>

			<LiveSection
				title={ __( 'Behavior', 'blubiq' ) }
				info={ __(
					'With the keyboard, the button is reached with Tab and used with Enter or Space; after the click, focus returns to the top of the page.',
					'blubiq'
				) }
			>
				<InfoToggle
					label={ __( 'Smooth scrolling', 'blubiq' ) }
					info={ sprintf(
						/* translators: 1: Operating system setting name, 2: Scroll effect name. */
						__(
							'It goes to the top scrolling slowly. With “%1$s” on in the device, the jump is immediate. With the “%2$s” scroll effect, it goes up with the same movement.',
							'blubiq'
						),
						__( 'Reduce motion', 'blubiq' ),
						__( 'Fluid with inertia', 'blubiq' )
					) }
					checked={ draft.smooth }
					onChange={ ( smooth ) => set( 'smooth', smooth ) }
				/>
			</LiveSection>
		</>
	);
}

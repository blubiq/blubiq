







import { useEffect, useId, useRef } from 'react';
import { Notice } from '../ui/Notice';
import { RangeControl } from '../ui/RangeControl';
import { __, sprintf, _x } from '../i18n';
import { ColorControl } from '../inspector/ColorControl';
import { Choice } from '../ui/controls';
import { InfoToggle, LabelWithHelp } from '../ui/InfoTip';
import { applySmoothScroll, canvasDocument, onCanvasLoad } from './canvasLive';
import { DraftActions, LiveSection, useLiveSettings } from './liveSettings';
import { ProSlot } from '../proSlots';
import { ProLock } from '../ui/ProLock';
import {
	DEFAULT_SCROLLBAR,
	SCROLL_LIMITS,
	type ScrollbarSettings,
	type SmoothMode,
	type SmoothScrollSettings as Settings,
} from './smoothScroll';

 
const PATH = 'smooth-scroll';

 
export interface ScrollMode {
	value: SmoothMode;
	name: string;
	help: string;
}

const modes = (): ScrollMode[] => [
	{
		value: 'standard',
		name: __( 'Standard', 'blubiq' ),
		help: __( 'The browser’s own scrolling.', 'blubiq' ),
	},
	{
		value: 'smooth',
		name: _x( 'Fluid', 'masculine, smooth scroll setting', 'blubiq' ),
		help: __(
			'Links to anchors and “Back to top” scroll slowly. No extra scripts.',
			'blubiq'
		),
	},
];

 
export const inertiaMode = (): ScrollMode => ( {
	value: 'inertia',
	name: __( 'Fluid with inertia', 'blubiq' ),
	help: __(
		'Also the scroll wheel and trackpad: the page glides and slowly comes to a stop.',
		'blubiq'
	),
} );

 
export interface InertiaSlotProps {
	 
	id: string;
	draft: Settings;
	set: < K extends keyof Settings >( key: K, value: Settings[ K ] ) => void;
}










export function ModeRadio( {
	id,
	mode,
	draft,
	set,
}: InertiaSlotProps & { mode: ScrollMode } ) {
	return (
		<label className="zz-live__mode" htmlFor={ `${ id }-${ mode.value }` }>
			<input
				id={ `${ id }-${ mode.value }` }
				type="radio"
				name={ `${ id }-mode` }
				value={ mode.value }
				checked={ draft.mode === mode.value }
				onChange={ () => set( 'mode', mode.value ) }
			/>
			<span className="zz-live__mode-name">{ mode.name }</span>
			<span className="zz-live__mode-help">{ mode.help }</span>
		</label>
	);
}

export function SmoothScrollSettings() {
	const id = useId();
	const latest = useRef< Settings | null >( null );
	
	const live = useLiveSettings< Settings, { settings: Settings } >(
		PATH,
		undefined,
		{ manual: true }
	);
	const { draft } = live;
	latest.current = draft;
	const savedRef = useRef< Settings | null >( null );
	savedRef.current = live.state?.settings ?? null;
	useEffect(
		() => () => {
			const doc = canvasDocument();
			if ( doc && savedRef.current ) {
				applySmoothScroll( doc, savedRef.current );
			}
		},
		[]
	);

	
	useEffect( () => {
		const doc = canvasDocument();
		if ( draft && doc ) {
			applySmoothScroll( doc, draft );
		}
	}, [ draft ] );

	
	useEffect(
		() =>
			onCanvasLoad( ( doc ) => {
				if ( latest.current ) {
					applySmoothScroll( doc, latest.current );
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
	const bar = { ...DEFAULT_SCROLLBAR, ...draft.scrollbar };
	const setBar = ( patch: Partial< ScrollbarSettings > ) =>
		set( 'scrollbar', { ...bar, ...patch } );
	const range = (
		key: 'width' | 'radius' | 'inset' | 'opacity',
		label: string,
		help: string
	) => (
		<RangeControl
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			label={
				(
					<LabelWithHelp label={ label } help={ help } />
				 ) as unknown as string
			}
			min={ SCROLL_LIMITS[ key ].min }
			max={ SCROLL_LIMITS[ key ].max }
			value={ bar[ key ] }
			onChange={ ( next ) =>
				setBar( { [ key ]: next ?? DEFAULT_SCROLLBAR[ key ] } )
			}
		/>
	);

	return (
		<div className="zz-live zz-smooth-settings">
			<div className="zz-live__head">
				<fieldset className="zz-live__modes">
					<legend className="zz-field__label">
						{   }
						<LabelWithHelp
							label={ __( 'Page scrolling', 'blubiq' ) }
							help={ sprintf(
								/* translators: %s: Operating system setting name. */
								__(
									'Try it by scrolling the page next to this. With “%s” on in the device, the browser’s scrolling stays.',
									'blubiq'
								),
								__( 'Reduce motion', 'blubiq' )
							) }
						/>
					</legend>
					{ modes().map( ( mode ) => (
						<ModeRadio
							key={ mode.value }
							id={ id }
							mode={ mode }
							draft={ draft }
							set={ set }
						/>
					) ) }
					{   }
					<ProSlot< InertiaSlotProps >
						name="site.smoothScrollInertia"
						id={ id }
						draft={ draft }
						set={ set }
						fallback={
							<>
								{ draft.mode === 'inertia' && (
									<ModeRadio
										id={ id }
										mode={ inertiaMode() }
										draft={ draft }
										set={ set }
									/>
								) }
								<ProLock
									feature="advanced_effects"
									title={ __(
										'Inertia scrolling',
										'blubiq'
									) }
									text={ __(
										'The page glides and stops gently, even with the mouse wheel.',
										'blubiq'
									) }
									kept={ draft.mode === 'inertia' }
								/>
							</>
						}
					/>
				</fieldset>
			</div>

			<ProSlot< InertiaSlotProps >
				name="site.smoothScrollInertiaFields"
				id={ id }
				draft={ draft }
				set={ set }
				fallback={ null }
			/>

			<LiveSection
				title={ __( 'Scrollbar', 'blubiq' ) }
				info={ __(
					'The bar on the right of the page (and at the bottom, if the page scrolls sideways). Custom in Chrome, Edge and Safari with thickness, corners and margin; in Firefox it takes the colors and the thin or normal thickness.',
					'blubiq'
				) }
			>
				<Choice
					label={ __( 'Bar', 'blubiq' ) }
					variant="segmented"
					allowUnset={ false }
					options={ [
						{
							value: 'browser',
							label: __( 'Browser’s', 'blubiq' ),
						},
						{
							value: 'custom',
							label: _x( 'Custom', 'feminine', 'blubiq' ),
						},
						{
							value: 'hidden',
							label: _x(
								'Hidden',
								'feminine, language or scroll setting',
								'blubiq'
							),
						},
					] }
					value={ bar.mode }
					onChange={ ( mode ) =>
						setBar( { mode: mode as ScrollbarSettings[ 'mode' ] } )
					}
				/>
				{ bar.mode === 'hidden' && (
					<p className="zz-live__note">
						{ __(
							'The page still scrolls with the wheel, finger and keyboard: only the bar is hidden.',
							'blubiq'
						) }
					</p>
				) }
				{ bar.mode === 'custom' && (
					<>
						<ColorControl
							label={ __( 'Thumb color', 'blubiq' ) }
							value={ bar.thumb }
							free
							required
							onChange={ ( thumb ) =>
								setBar( { thumb: thumb ?? 'primary' } )
							}
						/>
						<ColorControl
							label={ __( 'On hover', 'blubiq' ) }
							help={ __( 'Empty: same as the thumb.', 'blubiq' ) }
							value={ bar.thumbHover || undefined }
							free
							onChange={ ( thumbHover ) =>
								setBar( { thumbHover: thumbHover ?? '' } )
							}
						/>
						<ColorControl
							label={ __( 'Track color', 'blubiq' ) }
							help={ __(
								'The background the thumb slides on. Empty: transparent.',
								'blubiq'
							) }
							value={ bar.track || undefined }
							free
							onChange={ ( track ) =>
								setBar( { track: track ?? '' } )
							}
						/>
						{ range(
							'width',
							__( 'Thickness (px)', 'blubiq' ),
							__(
								'Width of the vertical bar and height of the horizontal one.',
								'blubiq'
							)
						) }
						{ range(
							'opacity',
							__( 'Thumb opacity (%)', 'blubiq' ),
							__(
								'The lower it is, the more the thumb lets the page underneath show.',
								'blubiq'
							)
						) }
						{ range(
							'radius',
							__( 'Corners (px)', 'blubiq' ),
							__(
								'Thumb rounding: 0 square, high for a pill.',
								'blubiq'
							)
						) }
						{ range(
							'inset',
							__( 'Space around the thumb (px)', 'blubiq' ),
							__(
								'The thumb detaches from the bar’s edges and looks thinner.',
								'blubiq'
							)
						) }
					</>
				) }
				{ bar.mode !== 'browser' && (
					<InfoToggle
						label={ __( 'Also in scrolling boxes', 'blubiq' ) }
						info={ __(
							'The same bar in menus, tables and boxes with scrolling, not only on the page.',
							'blubiq'
						) }
						checked={ bar.everywhere }
						onChange={ ( everywhere ) => setBar( { everywhere } ) }
					/>
				) }
				<InfoToggle
					label={ __( 'Horizontal bar', 'blubiq' ) }
					info={ __(
						'When off, the page never scrolls sideways: no bar at the bottom even if an element goes off screen.',
						'blubiq'
					) }
					checked={ bar.horizontal }
					onChange={ ( horizontal ) => setBar( { horizontal } ) }
				/>
			</LiveSection>

			<LiveSection title={ __( 'Other effects', 'blubiq' ) }>
				<RangeControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={
						(
							<LabelWithHelp
								label={ __(
									'Space above anchors (px)',
									'blubiq'
								) }
								help={ __(
									'With a fixed header, a link to #contacts stops lower and the heading doesn’t end up under the header.',
									'blubiq'
								) }
							/>
						 ) as unknown as string
					}
					min={ SCROLL_LIMITS.offset.min }
					max={ SCROLL_LIMITS.offset.max }
					value={ draft.offset }
					onChange={ ( next ) => set( 'offset', next ?? 0 ) }
				/>
				<Choice
					label={ __( 'Snap to sections', 'blubiq' ) }
					info={ __(
						'When you stop scrolling, the page aligns to the start of the nearest section, like slides. “Always” shows one at a time: suited to pages with full-screen sections.',
						'blubiq'
					) }
					variant="segmented"
					allowUnset={ false }
					options={ [
						{ value: 'none', label: __( 'No', 'blubiq' ) },
						{
							value: 'proximity',
							label: __( 'If close', 'blubiq' ),
						},
						{ value: 'mandatory', label: __( 'Always', 'blubiq' ) },
					] }
					value={ draft.snap }
					onChange={ ( snap ) =>
						set( 'snap', snap as Settings[ 'snap' ] )
					}
				/>
				<InfoToggle
					label={ __( 'Bounce at the edges', 'blubiq' ) }
					info={ __(
						'The elastic effect at the top and bottom of the page and the “pull to refresh” on phones. When off, the page stops dead.',
						'blubiq'
					) }
					checked={ draft.overscroll }
					onChange={ ( overscroll ) =>
						set( 'overscroll', overscroll )
					}
				/>
			</LiveSection>
			<DraftActions live={ live } />
		</div>
	);
}











import { Notice } from '../ui/Notice';
import { RangeControl } from '../ui/RangeControl';
import { __, _x } from '../i18n';
import { ColorControl } from '../inspector/ColorControl';
import { Choice } from '../ui/controls';
import { GuideButton } from '../ui/GuideButton';
import { InfoToggle, LabelWithHelp } from '../ui/InfoTip';
import { Select } from '../ui/Select';
import { ToggleControl } from '../ui/Switch';
import { type GlowPanelConfig, useCanvasEffect } from './canvasEffects';
import { DraftActions, LiveSection, useLiveSettings } from './liveSettings';
import { ProLock } from '../ui/ProLock';
import { ProSlot } from '../proSlots';

 
const PATH = 'effects';

export interface Cursor {
	enabled: boolean;
	style: 'dot' | 'ring' | 'dot-ring';
	size: number;
	ring: number;
	color: string;
	hover: 'grow' | 'fill' | 'none';
	blend: boolean;
	hideNative: boolean;
	delay: number;
}

export interface ReadingBar {
	enabled: boolean;
	position: 'top' | 'bottom';
	height: number;
	color: string;
	track: string;
	where: 'posts' | 'singular' | 'all';
	 
	glow: boolean;
}

 
export interface Glow extends GlowPanelConfig {
	enabled: boolean;
}

 
export interface Press {
	enabled: boolean;
	scale: number;
}

interface Settings {
	cursor: Cursor;
	readingBar: ReadingBar;
	glow: Glow;
	press: Press;
}

 
export const DEFAULT_CURSOR: Cursor = {
	enabled: false,
	style: 'dot-ring',
	size: 8,
	ring: 36,
	color: 'primary',
	hover: 'grow',
	blend: false,
	hideNative: false,
	delay: 15,
};

export const DEFAULT_READING_BAR: ReadingBar = {
	enabled: false,
	position: 'top',
	height: 4,
	color: 'primary',
	track: '',
	where: 'posts',
	glow: false,
};

export const DEFAULT_GLOW: Glow = {
	enabled: false,
	color: 'primary',
	radius: 220,
	intensity: 24,
	border: true,
	target: 'class',
	className: 'zz-glow',
};

export const DEFAULT_PRESS: Press = {
	enabled: false,
	scale: 0.97,
};

 
export const helpLabel = ( label: string, help: string ) =>
	( <LabelWithHelp label={ label } help={ help } /> ) as unknown as string;








export function Guide( { title, lines }: { title: string; lines: string[] } ) {
	return (
		<GuideButton title={ title }>
			{ () =>
				lines.map( ( line ) => (
					<p key={ line } className="zz-guide-modal__what">
						{ line }
					</p>
				) )
			}
		</GuideButton>
	);
}

 
export function useLiveEffects() {
	
	return useLiveSettings< Settings, { settings: Settings } >(
		PATH,
		undefined,
		{ manual: true }
	);
}

 
export function CursorSettings() {
	return (
		<ProSlot
			name="site.cursor"
			fallback={
				<ProLock
					feature="advanced_effects"
					title={ __( 'Custom cursor', 'blubiq' ) }
					text={ __(
						'A dot and a ring in place of the mouse arrow.',
						'blubiq'
					) }
				/>
			}
		/>
	);
}

 
export function ReadingBarSettings() {
	const live = useLiveEffects();
	useCanvasEffect(
		'readingBar',
		live.draft?.readingBar.enabled ? live.draft.readingBar : null
	);
	if ( live.loadError ) {
		return (
			<Notice status="error" isDismissible={ false }>
				{ live.loadError }
			</Notice>
		);
	}
	if ( ! live.draft ) {
		return null;
	}
	const bar = live.draft.readingBar;
	const set = ( patch: Partial< ReadingBar > ) =>
		live.set( { readingBar: { ...bar, ...patch } } );
	return (
		<div className="zz-live zz-effects-settings">
			<InfoToggle
				label={ __( 'Reading progress bar on the site', 'blubiq' ) }
				extra={
					<Guide
						title={ __( 'Reading progress bar', 'blubiq' ) }
						lines={ [
							__(
								'A thin bar at the top (or bottom) of the screen that fills as you scroll: it shows at a glance how much is left until the end of the page.',
								'blubiq'
							),
							__(
								'It’s useful in posts and long pages; on short pages it fills immediately and says nothing. That’s why you can only choose it for posts.',
								'blubiq'
							),
							__(
								'Each page can turn it on or off for itself in Page settings, even with its own settings. In the editor you see it while this page is open.',
								'blubiq'
							),
						] }
					/>
				}
				checked={ bar.enabled }
				onChange={ ( enabled ) => set( { enabled } ) }
			/>
			<ReadingBarFields bar={ bar } set={ set } />
			<DraftActions live={ live } />
		</div>
	);
}









export function CursorFields( {
	cursor,
	set,
}: {
	cursor: Cursor;
	set: ( patch: Partial< Cursor > ) => void;
} ) {
	return (
		<>
			<LiveSection title={ __( 'Appearance', 'blubiq' ) }>
				<Choice
					label={ __( 'Shape', 'blubiq' ) }
					variant="segmented"
					allowUnset={ false }
					options={ [
						{ value: 'dot', label: __( 'Dot', 'blubiq' ) },
						{ value: 'ring', label: __( 'Ring', 'blubiq' ) },
						{
							value: 'dot-ring',
							label: _x(
								'Both',
								'effects settings, masculine',
								'blubiq'
							),
						},
					] }
					value={ cursor.style }
					onChange={ ( style ) =>
						set( { style: style as Cursor[ 'style' ] } )
					}
				/>
				{ cursor.style !== 'ring' && (
					<RangeControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Dot (px)', 'blubiq' ) }
						min={ 4 }
						max={ 40 }
						value={ cursor.size }
						onChange={ ( size ) => set( { size: size ?? 8 } ) }
					/>
				) }
				{ cursor.style !== 'dot' && (
					<RangeControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Ring (px)', 'blubiq' ) }
						min={ 16 }
						max={ 120 }
						value={ cursor.ring }
						onChange={ ( ring ) => set( { ring: ring ?? 36 } ) }
					/>
				) }
				<ColorControl
					label={ __( 'Color', 'blubiq' ) }
					value={ cursor.color }
					free
					required
					onChange={ ( color ) =>
						set( { color: color ?? 'primary' } )
					}
				/>
				<InfoToggle
					label={ __( 'Blend with background', 'blubiq' ) }
					info={ __(
						'The cursor inverts the colors of what’s under it: it shows up on both light and dark backgrounds.',
						'blubiq'
					) }
					checked={ cursor.blend }
					onChange={ ( blend ) => set( { blend } ) }
				/>
			</LiveSection>
			<LiveSection title={ __( 'Movement', 'blubiq' ) }>
				<Select
					label={ __( 'Over links and buttons', 'blubiq' ) }
					value={ cursor.hover }
					options={ [
						{
							value: 'grow',
							label: __( 'The ring grows', 'blubiq' ),
						},
						{
							value: 'fill',
							label: __( 'The ring fills in', 'blubiq' ),
						},
						{ value: 'none', label: __( 'No change', 'blubiq' ) },
					] }
					onChange={ ( hover ) =>
						set( { hover: hover as Cursor[ 'hover' ] } )
					}
				/>
				{ cursor.style !== 'dot' && (
					<RangeControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ helpLabel(
							__( 'Ring delay', 'blubiq' ),
							__(
								'0: the ring always stays on the pointer. Higher: it chases it more slowly, with a soft trail.',
								'blubiq'
							)
						) }
						min={ 0 }
						max={ 60 }
						value={ cursor.delay }
						onChange={ ( delay ) => set( { delay: delay ?? 15 } ) }
					/>
				) }
				<InfoToggle
					label={ __( 'Hide the mouse arrow', 'blubiq' ) }
					info={ __(
						'Only the blubiq cursor remains. In form fields the text cursor comes back.',
						'blubiq'
					) }
					checked={ cursor.hideNative }
					onChange={ ( hideNative ) => set( { hideNative } ) }
				/>
			</LiveSection>
		</>
	);
}











export function ReadingBarFields( {
	bar,
	set,
	page = false,
}: {
	bar: ReadingBar;
	set: ( patch: Partial< ReadingBar > ) => void;
	page?: boolean;
} ) {
	return (
		<>
			<LiveSection title={ __( 'Where and how', 'blubiq' ) }>
				{ ! page && (
					<Select
						label={ __( 'Where it appears', 'blubiq' ) }
						value={ bar.where }
						options={ [
							{
								value: 'posts',
								label: __( 'Posts only', 'blubiq' ),
							},
							{
								value: 'singular',
								label: __( 'In posts and pages', 'blubiq' ),
							},
							{
								value: 'all',
								label: __( 'Across the whole site', 'blubiq' ),
							},
						] }
						onChange={ ( where ) =>
							set( { where: where as ReadingBar[ 'where' ] } )
						}
					/>
				) }
				<Choice
					label={ __( 'Position', 'blubiq' ) }
					variant="segmented"
					allowUnset={ false }
					options={ [
						{ value: 'top', label: __( 'At the top', 'blubiq' ) },
						{
							value: 'bottom',
							label: __( 'At the bottom', 'blubiq' ),
						},
					] }
					value={ bar.position }
					onChange={ ( position ) =>
						set( {
							position: position as ReadingBar[ 'position' ],
						} )
					}
				/>
				<RangeControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Height (px)', 'blubiq' ) }
					min={ 1 }
					max={ 16 }
					value={ bar.height }
					onChange={ ( height ) => set( { height: height ?? 4 } ) }
				/>
				<ColorControl
					label={ __( 'Bar color', 'blubiq' ) }
					value={ bar.color }
					free
					required
					onChange={ ( color ) =>
						set( { color: color ?? 'primary' } )
					}
				/>
				<ColorControl
					label={ _x(
						'Background color',
						'effects and transitions, background',
						'blubiq'
					) }
					help={ __(
						'The part not yet read. Empty: transparent.',
						'blubiq'
					) }
					value={ bar.track || undefined }
					free
					onChange={ ( track ) => set( { track: track ?? '' } ) }
				/>
				<ToggleControl
					label={ __( 'Glow', 'blubiq' ) }
					help={ __(
						'The bar color spreads around the part already read, like a light, and pulses gently.',
						'blubiq'
					) }
					checked={ bar.glow }
					onChange={ ( glow ) => set( { glow } ) }
				/>
			</LiveSection>
		</>
	);
}

 
export function GlowSettings() {
	return (
		<ProSlot
			name="site.glow"
			fallback={
				<ProLock
					feature="advanced_effects"
					title={ __( 'Light on cards', 'blubiq' ) }
					text={ __(
						'A light that follows the mouse over cards.',
						'blubiq'
					) }
				/>
			}
		/>
	);
}

 
export function PressSettings() {
	return (
		<ProSlot
			name="site.press"
			fallback={
				<ProLock
					feature="advanced_effects"
					title={ __( 'Press on click', 'blubiq' ) }
					text={ __( 'Buttons sink down when pressed.', 'blubiq' ) }
				/>
			}
		/>
	);
}








import { useId, useState } from 'react';
import { __, _x } from '../i18n';
import { FloatingSaveBar } from '../ui/SaveBar';
import { Button, CheckboxControl, Notice } from '@wordpress/components';
import { Choice, radioKeyDown } from '../ui/controls';
import { errorMessage, privacyApi } from './api';
import { toolbarColors } from './appearance';
import { ColorField, CornersField, SiteButton } from './AppearanceControls';
import { IconPicker } from './IconPicker';
import { InfoTip } from '../ui/InfoTip';
import { PIcon } from './icons';
import { OffsetField } from './OffsetField';

import { ToggleControl } from './parts';
import type { ViewProps } from './PrivacyApp';
import { ToolbarPreview } from './ToolbarPreview';
import type { ToolbarColorKey, ToolbarFeature, ToolbarSettings } from './types';
import {
	clearChanged,
	focusFirstError,
	serverErrors,
	validateSettings,
	type FieldErrors,
} from './validate';
import './toolbar.css';

 
const TOGGLE_SIZE: Record< ToolbarSettings[ 'size' ], number > = {
	small: 40,
	medium: 48,
	large: 56,
};










function ToolbarLook( {
	toolbar,
	errors,
	onChange,
}: {
	toolbar: ToolbarSettings;
	errors: FieldErrors;
	onChange: ( toolbar: ToolbarSettings ) => void;
} ) {
	const shown = toolbarColors( toolbar );
	const field = ( key: ToolbarColorKey, label: string ) => (
		<ColorField
			key={ key }
			label={ label }
			value={ toolbar[ key ] }
			shown={ shown[ key ] }
			path={ `toolbar.${ key }` }
			error={ errors[ `toolbar.${ key }` ] }
			onChange={ ( value ) => onChange( { ...toolbar, [ key ]: value } ) }
		/>
	);
	const group = (
		legend: string,
		rows: Array< [ ToolbarColorKey, string ] >
	) => (
		<fieldset className="zz-pv-cgroup">
			<legend>{ legend }</legend>
			<div className="zz-pv-colors">
				{ rows.map( ( [ key, label ] ) => field( key, label ) ) }
			</div>
		</fieldset>
	);
	const bg = __( 'Background', 'blubiq' );
	const text = __( 'Text', 'blubiq' );
	const border = __( 'Border', 'blubiq' );
	const half = TOGGLE_SIZE[ toolbar.size ] / 2;
	return (
		<div className="zz-pv-appearance">
			<div className="zz-pv-colors">
				{ field( 'accent', __( 'Primary color', 'blubiq' ) ) }
			</div>
			{ group( __( 'Fixed button', 'blubiq' ), [
				[ 'toggleBg', bg ],
				[ 'toggleIcon', __( 'Symbol', 'blubiq' ) ],
				[ 'toggleBorder', border ],
			] ) }
			{ group( __( 'Panel', 'blubiq' ), [
				[ 'panelBg', bg ],
				[ 'panelText', text ],
				[ 'panelClose', __( 'X (close)', 'blubiq' ) ],
			] ) }
			{ group( __( 'Panel buttons', 'blubiq' ), [
				[ 'tileBg', bg ],
				[ 'tileText', text ],
				[ 'tileBorder', border ],
			] ) }
			{ group( __( 'Buttons on', 'blubiq' ), [
				[ 'activeBg', bg ],
				[ 'activeText', text ],
				[ 'activeBorder', border ],
			] ) }
			<CornersField
				label={ __( 'Fixed button corners', 'blubiq' ) }
				help={ __( 'Empty: a circle.', 'blubiq' ) }
				value={ toolbar.toggleRadius }
				fallback={ [ half, half, half, half ] }
				max={ 32 }
				reset={ __( 'Back to the circle', 'blubiq' ) }
				onChange={ ( value ) =>
					onChange( { ...toolbar, toggleRadius: value } )
				}
			/>
			<CornersField
				label={ __( 'Panel corners', 'blubiq' ) }
				help={ __( 'Empty: 16 px.', 'blubiq' ) }
				value={ toolbar.panelRadius }
				fallback={ [ 16, 16, 16, 16 ] }
				reset={ __( 'Back to 16 px', 'blubiq' ) }
				onChange={ ( value ) =>
					onChange( { ...toolbar, panelRadius: value } )
				}
			/>
		</div>
	);
}

type Position = ToolbarSettings[ 'position' ];

 
export const TOOLBAR_FEATURES: ToolbarFeature[] = [
	'profiles',
	'textSize',
	'lineHeight',
	'letterSpacing',
	'readableFont',
	'textAlign',
	'contrast',
	'brightness',
	'saturation',
	'hue',
	'grayscale',
	'links',
	'headings',
	'focus',
	'cursor',
	'animations',
	'images',
	'guide',
	'mask',
	'speak',
];

 
const POSITIONS: Position[] = [
	'top-left',
	'top-right',
	'middle-left',
	'middle-right',
	'bottom-left',
	'bottom-right',
];

const positionLabel = ( position: Position ): string =>
	( {
		'top-left': __( 'Top left', 'blubiq' ),
		'top-right': __( 'Top right', 'blubiq' ),
		'middle-left': __( 'On the left, mid-height', 'blubiq' ),
		'middle-right': __( 'On the right, mid-height', 'blubiq' ),
		'bottom-left': __( 'Bottom left', 'blubiq' ),
		'bottom-right': __( 'Bottom right', 'blubiq' ),
	} )[ position ];

 
export const featureLabel = ( feature: ToolbarFeature ): string =>
	( {
		profiles: __( 'Ready profiles', 'blubiq' ),
		textSize: __( 'Text size', 'blubiq' ),
		lineHeight: _x(
			'Line height',
			'accessibility toolbar option',
			'blubiq'
		),
		letterSpacing: __( 'Text spacing', 'blubiq' ),
		readableFont: __( 'Readable font', 'blubiq' ),
		textAlign: __( 'Align left', 'blubiq' ),
		contrast: __( 'Contrast', 'blubiq' ),
		brightness: __( 'Brightness', 'blubiq' ),
		saturation: __( 'Saturation', 'blubiq' ),
		hue: __( 'Hue', 'blubiq' ),
		grayscale: __( 'Black and white', 'blubiq' ),
		links: __( 'Highlight links', 'blubiq' ),
		headings: __( 'Highlight headings', 'blubiq' ),
		focus: __( 'Clear focus', 'blubiq' ),
		cursor: __( 'Large cursor', 'blubiq' ),
		animations: __( 'Stop animations', 'blubiq' ),
		images: __( 'Hide images', 'blubiq' ),
		guide: __( 'Reading guide', 'blubiq' ),
		mask: __( 'Reading mask', 'blubiq' ),
		speak: __( 'Read aloud', 'blubiq' ),
	} )[ feature ];

const featureHelp = ( feature: ToolbarFeature ): string | undefined =>
	(
		( {
			profiles: __(
				'Low vision, Dyslexia, Animations and epilepsy, Focus, Keyboard navigation: each turns on some of the features active below.',
				'blubiq'
			),
			textSize: __( 'From 100% to 200%.', 'blubiq' ),
			letterSpacing: __(
				'Up to the values of WCAG criterion 1.4.12.',
				'blubiq'
			),
			readableFont: __( 'A system font, nothing to download.', 'blubiq' ),
			contrast: __(
				'Dark or light high contrast, or inverted colors.',
				'blubiq'
			),
			animations: __(
				'Also autoplaying videos and GIFs, where possible.',
				'blubiq'
			),
			images: __( 'The alt text stays.', 'blubiq' ),
			speak: __(
				'With the browser’s voice, in the site’s language: no external service. It doesn’t appear in browsers that don’t have it.',
				'blubiq'
			),
		} ) as Partial< Record< ToolbarFeature, string > >
	 )[ feature ];

const GROUPS: Array< { title: string; features: ToolbarFeature[] } > = [
	{
		title: __( 'Profiles', 'blubiq' ),
		features: [ 'profiles' ],
	},
	{
		title: __( 'Text', 'blubiq' ),
		features: [
			'textSize',
			'lineHeight',
			'letterSpacing',
			'readableFont',
			'textAlign',
		],
	},
	{
		title: __( 'Colors', 'blubiq' ),
		features: [
			'contrast',
			'brightness',
			'saturation',
			'hue',
			'grayscale',
		],
	},
	{
		title: __( 'Orientation and reading', 'blubiq' ),
		features: [
			'links',
			'headings',
			'focus',
			'cursor',
			'animations',
			'images',
			'guide',
			'mask',
			'speak',
		],
	},
];

 
export function toggleFeature(
	features: ToolbarFeature[],
	feature: ToolbarFeature,
	on: boolean
): ToolbarFeature[] {
	return TOOLBAR_FEATURES.filter( ( item ) =>
		item === feature ? on : features.includes( item )
	);
}







function edgeLabel( position: Position ): string | null {
	if ( position.startsWith( 'top-' ) ) {
		return __( 'from the top', 'blubiq' );
	}
	return position.startsWith( 'bottom-' )
		? __( 'from the bottom', 'blubiq' )
		: null;
}

 
function PositionPicker( {
	value,
	onChange,
}: {
	value: Position;
	onChange: ( position: Position ) => void;
} ) {
	const id = useId();
	return (
		<div className="zz-field zz-pv-placement">
			<span className="zz-field__label" id={ `${ id }-label` }>
				{ __( 'Button position', 'blubiq' ) }
			</span>
			<div
				className="zz-pv-placement__grid zz-pv-toolbar__positions"
				role="radiogroup"
				aria-labelledby={ `${ id }-label` }
			>
				{ POSITIONS.map( ( position, index ) => {
					const checked = position === value;
					return (
						<button
							key={ position }
							type="button"
							role="radio"
							aria-checked={ checked }
							aria-label={ positionLabel( position ) }
							title={ positionLabel( position ) }
							tabIndex={ checked ? 0 : -1 }
							className={ `zz-pv-placement__option${
								checked ? ' is-checked' : ''
							}` }
							onClick={ () => onChange( position ) }
							onKeyDown={ ( event ) =>
								radioKeyDown(
									event,
									index,
									POSITIONS.length,
									( next ) => onChange( POSITIONS[ next ] )
								)
							}
						>
							<span
								className="zz-pv-placement__screen"
								aria-hidden="true"
							>
								<span
									className={ `zz-pv-toolbar__dot is-${ position }` }
								/>
							</span>
						</button>
					);
				} ) }
			</div>
			<p className="zz-field__help">{ positionLabel( value ) }</p>
		</div>
	);
}

export function ToolbarCard( { config, state, setState, notify }: ViewProps ) {
	const saved = state.settings.toolbar;
	const [ toolbar, setToolbar ] = useState< ToolbarSettings >( saved );
	const [ busy, setBusy ] = useState( false );
	const [ errors, setErrors ] = useState< FieldErrors >( {} );
	const dirty = JSON.stringify( toolbar ) !== JSON.stringify( saved );
	const change = ( next: ToolbarSettings ) => {
		setErrors( clearChanged( errors, 'toolbar', toolbar, next ) );
		setToolbar( next );
	};
	const set = < K extends keyof ToolbarSettings >(
		key: K,
		value: ToolbarSettings[ K ]
	) => change( { ...toolbar, [ key ]: value } );
	const invalid = ( found: FieldErrors ) => {
		setErrors( found );
		notify( {
			status: 'error',
			text: __(
				'Accessibility tools not saved: check the fields marked in red.',
				'blubiq'
			),
		} );
		focusFirstError();
	};

	const statement = state.documents.find(
		( doc ) => doc.id === 'accessibility'
	);
	const statementLive =
		state.settings.accessibility.enabled &&
		!! statement?.url &&
		statement.pageStatus === 'publish';

	const save = async () => {
		const found = validateSettings( { toolbar } );
		if ( Object.keys( found ).length ) {
			invalid( found );
			return;
		}
		setBusy( true );
		try {
			const next = await privacyApi.save( { toolbar } );
			setState( next );
			setToolbar( next.settings.toolbar );
			setErrors( {} );
			notify( {
				status: 'success',
				text: __( 'Accessibility tools saved.', 'blubiq' ),
			} );
		} catch ( error ) {
			const fields = serverErrors( error );
			if ( Object.keys( fields ).length ) {
				invalid( fields );
			} else {
				notify( {
					status: 'error',
					text: errorMessage(
						error,
						__( 'Accessibility tools not saved.', 'blubiq' )
					),
				} );
			}
		}
		setBusy( false );
	};

	return (
		<div className="zz-pv-split zz-pv-toolbar">
			<div className="zz-pv-split__panel">
				<section className="zz-stats-card zz-pv-panel">
					<h2>
						<PIcon name="accessibility" size={ 18 } />
						{ __( 'Accessibility tools for visitors', 'blubiq' ) }
					</h2>
					<p className="zz-pv-muted">
						{ __(
							'A fixed button opens a panel where each visitor adjusts how the site reads: larger text, contrast, colors, highlighted links, read aloud. Choices stay in their browser, with no cookies or consent.',
							'blubiq'
						) }
					</p>
					<Notice status="info" isDismissible={ false }>
						{ __(
							'The tools help read the site but don’t make it accessible or compliant with the rules: that depends on how pages, content and theme are built. The panel tells visitors this too.',
							'blubiq'
						) }
					</Notice>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __(
							'Show the accessibility tools on the site',
							'blubiq'
						) }
						checked={ toolbar.enabled }
						onChange={ ( value ) => set( 'enabled', value ) }
					/>
				</section>

				<section className="zz-stats-card zz-pv-panel">
					<h2>{ __( 'Appearance', 'blubiq' ) }</h2>
					<div className="zz-pv-appearance">
						<PositionPicker
							value={ toolbar.position }
							onChange={ ( value ) => set( 'position', value ) }
						/>
						<OffsetField
							label={ __( 'Move the button by hand', 'blubiq' ) }
							value={ toolbar.offset }
							onChange={ ( value ) => set( 'offset', value ) }
							sideLabel={
								toolbar.position.endsWith( '-left' )
									? __( 'from the left', 'blubiq' )
									: __( 'from the right', 'blubiq' )
							}
							edgeLabel={ edgeLabel( toolbar.position ) }
							base="16px"
						/>
						{ toolbar.offset?.custom &&
							state.settings.banner.enabled &&
							state.settings.banner.floating && (
								<p className="zz-pv-offset__note">
									{ __(
										'When moved by hand, the button no longer rises by itself above the “Cookie preferences” one: check on the site that they don’t overlap, on the phone too.',
										'blubiq'
									) }
								</p>
							) }
						<IconPicker
							value={ toolbar.icon }
							onChange={ ( value ) => set( 'icon', value ) }
							options={ [
								{
									value: 'person',
									label: __( 'Person', 'blubiq' ),
								},
								{
									value: 'eye',
									label: __( 'Eye', 'blubiq' ),
								},
								{
									value: 'sliders',
									label: __( 'Adjustments', 'blubiq' ),
								},
							] }
						/>
						<Choice
							label={ __( 'Button size', 'blubiq' ) }
							variant="segmented"
							allowUnset={ false }
							value={ toolbar.size }
							options={ [
								{
									value: 'small',
									label: __( 'Small', 'blubiq' ),
								},
								{
									value: 'medium',
									label: __( 'Medium', 'blubiq' ),
								},
								{
									value: 'large',
									label: __( 'Large', 'blubiq' ),
								},
							] }
							onChange={ ( value ) =>
								set(
									'size',
									value as ToolbarSettings[ 'size' ]
								)
							}
						/>
						{   }
						<h3 className="zz-pv-h3info">
							{ __( 'Colors and corners', 'blubiq' ) }
							<InfoTip
								label={ __( 'Colors and corners', 'blubiq' ) }
								text={ __(
									'Empty: the site’s primary color. It colors the fixed button and the buttons that are on, if you don’t choose their colors below. On a chosen background without text color, the text becomes white or dark, whichever is more readable.',
									'blubiq'
								) }
							/>
						</h3>
						<ToolbarLook
							toolbar={ toolbar }
							errors={ errors }
							onChange={ change }
						/>
					</div>
				</section>

				<section className="zz-stats-card zz-pv-panel">
					<header className="zz-pv-card__head zz-pv-card__head--switch">
						<h2>{ __( 'Features', 'blubiq' ) }</h2>
						<div className="zz-pv-actions">
							<Button
								variant="secondary"
								onClick={ () =>
									set( 'features', [ ...TOOLBAR_FEATURES ] )
								}
							>
								{ _x( 'All', 'feminine plural', 'blubiq' ) }
							</Button>
							<Button
								variant="secondary"
								onClick={ () => set( 'features', [] ) }
							>
								{ _x( 'None', 'feminine', 'blubiq' ) }
							</Button>
						</div>
					</header>
					{ ! toolbar.features.length && (
						<Notice status="warning" isDismissible={ false }>
							{ __(
								'Without features the button doesn’t appear.',
								'blubiq'
							) }
						</Notice>
					) }
					{ GROUPS.map( ( group ) => (
						<fieldset
							key={ group.title }
							className="zz-pv-toolbar__features"
						>
							<legend>{ group.title }</legend>
							{ group.features.map( ( feature ) => (
								<CheckboxControl
									key={ feature }
									__nextHasNoMarginBottom
									label={ featureLabel( feature ) }
									help={ featureHelp( feature ) }
									checked={ toolbar.features.includes(
										feature
									) }
									onChange={ ( on ) =>
										set(
											'features',
											toggleFeature(
												toolbar.features,
												feature,
												on
											)
										)
									}
								/>
							) ) }
						</fieldset>
					) ) }
				</section>

				<section className="zz-stats-card zz-pv-panel">
					<h2>{ __( 'More options', 'blubiq' ) }</h2>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Show on phones too', 'blubiq' ) }
						help={ __(
							'Off: the button appears only on screens at least 782 px wide.',
							'blubiq'
						) }
						checked={ toolbar.mobile }
						onChange={ ( value ) => set( 'mobile', value ) }
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __(
							'Link to the accessibility statement in the panel',
							'blubiq'
						) }
						help={
							statementLive
								? __(
										'It leads to the published statement page.',
										'blubiq'
									)
								: __(
										'It appears when the accessibility statement is active and its page is published.',
										'blubiq'
									)
						}
						checked={ toolbar.statement }
						onChange={ ( value ) => set( 'statement', value ) }
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __(
							'Keyboard shortcut Alt + Shift + A',
							'blubiq'
						) }
						help={ __(
							'Opens and closes the panel from anywhere on the page (on Mac Option + Shift + A). It doesn’t use the combinations of the most common screen readers and browsers; the panel reminds visitors of it.',
							'blubiq'
						) }
						checked={ toolbar.shortcut }
						onChange={ ( value ) => set( 'shortcut', value ) }
					/>
				</section>

				{   }
				<FloatingSaveBar
					dirty={ dirty }
					busy={ busy }
					label={ __( 'Save the tools', 'blubiq' ) }
					onSave={ () => void save() }
					onReset={ () => {
						setToolbar( saved );
						setErrors( {} );
					} }
				/>
			</div>
			<div className="zz-pv-split__preview">
				<div className="zz-pv-preview-head">
					<p className="zz-onboarding__preview-label">
						<PIcon name="eye" size={ 15 } />
						{ __( 'Live preview', 'blubiq' ) }
					</p>
					<SiteButton href={ config.homeUrl } />
				</div>
				<ToolbarPreview toolbar={ toolbar } />
				<p className="zz-pv-note">
					{ __(
						'Visitors’ choices stay in their browser (local storage zz-a11y, already described in the cookie policy as a technical tool): consent isn’t needed.',
						'blubiq'
					) }
				</p>
			</div>
		</div>
	);
}

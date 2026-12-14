





import { type ReactNode, useState } from 'react';
import { __, sprintf, _x } from '../i18n';
import { FloatingSaveBar } from '../ui/SaveBar';
import { Notice, TextControl, TextareaControl } from '@wordpress/components';
import { Choice } from '../ui/controls';
import { Collapse } from '../ui/Collapse';
import { Select } from '../ui/Select';
import { errorMessage, privacyApi } from './api';
import { bannerColors } from './appearance';
import {
	ColorField,
	CornersField,
	PvSwitch,
	SiteButton,
} from './AppearanceControls';
import { BannerPreview, type PreviewView } from './BannerPreview';
import { FieldBox } from './forms';
import { InfoModalButton } from './InfoModal';
import { InfoTip } from '../ui/InfoTip';
import { IconPicker } from './IconPicker';
import { OffsetField } from './OffsetField';
import { PIcon } from './icons';

import { ToggleControl } from './parts';
import { activeLaws, bannerNote } from './laws';
import { PlacementPicker } from './PlacementPicker';
import {
	clearChanged,
	focusFirstError,
	serverErrors,
	validateSettings,
	type FieldErrors,
} from './validate';
import type { ViewProps } from './PrivacyApp';
import { categoryLabel } from './format';
import type {
	BannerColorKey,
	BannerSettings,
	Category,
	CategoryText,
} from './types';

 
function StylePicker( {
	value,
	onChange,
}: {
	value: BannerSettings[ 'style' ];
	onChange: ( value: BannerSettings[ 'style' ] ) => void;
} ) {
	return (
		<Choice
			label={ __( 'Starting colors', 'blubiq' ) }
			variant="segmented"
			allowUnset={ false }
			value={ value }
			options={ [
				{
					value: 'site',
					label: __( 'Site’s', 'blubiq' ),
				},
				{
					value: 'light',
					label: _x( 'Light', 'plural, banner colors', 'blubiq' ),
				},
				{
					value: 'dark',
					label: _x( 'Dark', 'plural, banner colors', 'blubiq' ),
				},
			] }
			onChange={ ( next ) =>
				onChange( next as BannerSettings[ 'style' ] )
			}
		/>
	);
}

 
function PrefsPositionPicker( {
	value,
	onChange,
}: {
	value: BannerSettings[ 'prefsPosition' ];
	onChange: ( value: BannerSettings[ 'prefsPosition' ] ) => void;
} ) {
	return (
		<Choice
			label={ __( 'Preferences window', 'blubiq' ) }
			variant="segmented"
			allowUnset={ false }
			value={ value }
			options={ [
				{
					value: 'center',
					label: __( 'Center', 'blubiq' ),
				},
				{
					value: 'left',
					label: __( 'Left', 'blubiq' ),
				},
				{
					value: 'right',
					label: __( 'Right', 'blubiq' ),
				},
			] }
			onChange={ ( next ) =>
				onChange( next as BannerSettings[ 'prefsPosition' ] )
			}
		/>
	);
}

 
type ColorRow = [ BannerColorKey, string ];

 
function unequal(
	shown: Record< string, string >,
	accept: string,
	reject: string
): boolean {
	return [ 'Bg', 'Text', 'Border' ].some(
		( part ) =>
			shown[ accept + part ].toLowerCase() !==
			shown[ reject + part ].toLowerCase()
	);
}





function BannerLook( {
	banner,
	view,
	errors,
	siteRadius,
	onChange,
}: {
	banner: BannerSettings;
	view: PreviewView;
	errors: FieldErrors;
	siteRadius: number;
	onChange: ( banner: BannerSettings ) => void;
} ) {
	const set = < K extends keyof BannerSettings >(
		key: K,
		value: BannerSettings[ K ]
	) => onChange( { ...banner, [ key ]: value } );
	const shown = bannerColors( banner );
	const prefs = view === 'prefs';
	const empty = prefs ? __( 'As in the banner', 'blubiq' ) : undefined;
	const field = ( [ key, label ]: ColorRow ) => (
		<ColorField
			key={ key }
			label={ label }
			value={ banner[ key ] }
			shown={ shown[ key ] }
			empty={ empty }
			path={ `banner.${ key }` }
			error={ errors[ `banner.${ key }` ] }
			onChange={ ( value ) => set( key, value ) }
		/>
	);
	const group = ( legend: string, rows: ColorRow[] ) => (
		<fieldset className="zz-pv-cgroup">
			<legend>{ legend }</legend>
			<div className="zz-pv-colors">{ rows.map( field ) }</div>
		</fieldset>
	);
	const bg = __( 'Background', 'blubiq' );
	const text = __( 'Text', 'blubiq' );
	const close = __( 'X (close)', 'blubiq' );
	const button = ( prefix: string ): ColorRow[] => [
		[ `${ prefix }Bg` as BannerColorKey, bg ],
		[ `${ prefix }Text` as BannerColorKey, text ],
		[ `${ prefix }Border` as BannerColorKey, __( 'Border', 'blubiq' ) ],
	];
	const named = ( label: string ) =>
		/* translators: %s: Button text, e.g. Accept all. */
		sprintf( __( '“%s” button', 'blubiq' ), label );
	const accept = prefs ? 'prefsAccept' : 'accept';
	const reject = prefs ? 'prefsReject' : 'reject';
	const square = [ siteRadius, siteRadius, siteRadius, siteRadius ];

	return (
		<div className="zz-pv-appearance zz-view-in" key={ view }>
			{ prefs ? (
				<PrefsPositionPicker
					value={ banner.prefsPosition }
					onChange={ ( value ) => set( 'prefsPosition', value ) }
				/>
			) : (
				<PlacementPicker
					value={ banner.placement }
					onChange={ ( value ) => set( 'placement', value ) }
				/>
			) }
			<h3>{ __( 'Colors', 'blubiq' ) }</h3>
			{ prefs ? (
				<p className="zz-field__help">
					{ __(
						'Every empty color is the banner’s (“Save choices” like “Customize”).',
						'blubiq'
					) }
				</p>
			) : (
				<StylePicker
					value={ banner.style }
					onChange={ ( value ) => set( 'style', value ) }
				/>
			) }
			{ prefs
				? group( __( 'Preferences window', 'blubiq' ), [
						[ 'prefsBackground', bg ],
						[ 'prefsText', text ],
						[ 'prefsClose', close ],
					] )
				: group( __( 'Banner', 'blubiq' ), [
						[ 'background', bg ],
						[ 'text', text ],
						[ 'close', close ],
					] ) }
			<div className="zz-pv-colors">
				{ prefs
					? field( [ 'prefsSwitch', __( 'Switches on', 'blubiq' ) ] )
					: field( [
							'accent',
							__( 'Buttons and switches', 'blubiq' ),
						] ) }
			</div>
			{ group( named( __( 'Accept all', 'blubiq' ) ), button( accept ) ) }
			{ group( named( __( 'Reject all', 'blubiq' ) ), button( reject ) ) }
			{ prefs
				? group(
						named( __( 'Save choices', 'blubiq' ) ),
						button( 'prefsSave' )
					)
				: group(
						named( __( 'Customize', 'blubiq' ) ),
						button( 'customize' )
					) }
			{ unequal( shown, accept, reject ) ? (
				<Notice status="warning" isDismissible={ false }>
					{ __(
						'“Accept all” and “Reject all” have different colors: the Garante and the EDPB ask that they have the same prominence.',
						'blubiq'
					) }
				</Notice>
			) : (
				<Notice status="info" isDismissible={ false }>
					{ __(
						'Accept and Reject must have the same prominence: the Garante and the EDPB require it. Without a text color, on a chosen background it becomes white or dark, whichever is more readable.',
						'blubiq'
					) }
				</Notice>
			) }
			<h3>{ __( 'Corners', 'blubiq' ) }</h3>
			{ prefs ? (
				<p className="zz-field__help">
					{ __(
						'The window in the center and its buttons have the banner’s corners: you change them with the preview on “Banner”. On the side, the window is full height, with straight corners.',
						'blubiq'
					) }
				</p>
			) : (
				<>
					<CornersField
						label={ __( 'Window', 'blubiq' ) }
						help={ __(
							'It also applies to the preferences window. Empty: the site’s.',
							'blubiq'
						) }
						value={ banner.radius }
						fallback={ square }
						reset={ __( 'Back to the site’s', 'blubiq' ) }
						onChange={ ( value ) => set( 'radius', value ) }
					/>
					<CornersField
						label={ __( 'Buttons', 'blubiq' ) }
						help={ __(
							'Empty: like the window. With a high number (e.g. 999) the buttons become pill-shaped.',
							'blubiq'
						) }
						value={ banner.buttonRadius }
						fallback={
							banner.radius.length === 4 ? banner.radius : square
						}
						max={ 32 }
						reset={ __( 'Back to like the window', 'blubiq' ) }
						onChange={ ( value ) => set( 'buttonRadius', value ) }
					/>
				</>
			) }
		</div>
	);
}

 
function ConsentModeHelp() {
	return (
		<>
			<h3>{ __( 'What it is', 'blubiq' ) }</h3>
			<p>
				{ __(
					'A Google system that tells its services (Google Analytics 4, Google Ads, Tag Manager, Floodlight) whether the visitor gave consent. It uses four signals: analytics_storage (statistics), ad_storage (advertising cookies), ad_user_data (data sent for advertising) and ad_personalization (personalized advertising). blubiq sends them by itself, based on the choice made on the banner.',
					'blubiq'
				) }
			</p>
			<h3>{ __( 'What it’s for', 'blubiq' ) }</h3>
			<p>
				{ __(
					'Since March 2024 Google requires it from those who use its measurement and advertising services with visitors from the European Economic Area: without the signals, Google Ads doesn’t measure conversions and doesn’t build audiences for remarketing.',
					'blubiq'
				) }
			</p>
			<h3>
				{ __(
					'Basic or advanced: when Google services fire',
					'blubiq'
				) }
			</h3>
			<ul>
				<li>
					<strong>{ __( 'Basic (recommended):', 'blubiq' ) }</strong>{ ' ' }
					{ __(
						'Google services fire only after consent. Before that nothing reaches Google: it is the most cautious choice for the GDPR and the Garante’s guidelines.',
						'blubiq'
					) }
				</li>
				<li>
					<strong>{ __( 'Advanced:', 'blubiq' ) }</strong>{ ' ' }
					{ __(
						'Google services fire immediately but without cookies until consent is given: they send signals without identifiers that let Google estimate the conversions of those who refuse. More data for campaigns, but some technical information (for example the IP address and browser) reaches Google even without consent: choose it only after assessing it with whoever advises you on privacy.',
						'blubiq'
					) }
				</li>
			</ul>
			<h3>
				{ _x(
					'When to turn it on',
					'banner view, masculine',
					'blubiq'
				) }
			</h3>
			<p>
				{ __(
					'Right away, if the site uses Google Analytics 4, Google Ads, Tag Manager or another Google measurement or advertising service: with “Basic” nothing changes for those who refuse, and those who accept are measured correctly.',
					'blubiq'
				) }
			</p>
			<h3>{ __( 'When to leave it off', 'blubiq' ) }</h3>
			<ul>
				<li>
					{ __(
						'The site doesn’t use Google measurement or advertising services (YouTube and Maps don’t need it: the banner blocks them).',
						'blubiq'
					) }
				</li>
				<li>
					{ __(
						'Consent Mode is already sent by another tool, for example a consent template inside Tag Manager: two systems together send contradicting signals.',
						'blubiq'
					) }
				</li>
			</ul>
			<p className="zz-pv-infomodal__note">
				{ __(
					'Even when off, prior blocking keeps Google services stopped until the visitor accepts: only conversion measurement is lost.',
					'blubiq'
				) }
			</p>
		</>
	);
}

 
const CATEGORY_ORDER: Category[] = [
	'necessary',
	'preferences',
	'statistics',
	'marketing',
];






export function errorView( found: FieldErrors ): PreviewView | null {
	const first = Object.keys( found )[ 0 ] ?? '';
	if ( ! first ) {
		return null;
	}
	return /^banner\.prefs(?!Position)/.test( first ) ||
		'banner.saveLabel' === first ||
		first.startsWith( 'banner.categoryTexts.' )
		? 'prefs'
		: 'banner';
}
















export function BannerEditor( {
	config,
	state,
	banner,
	onChange,
	errors,
	view,
	onView,
	lead,
	after,
}: Pick< ViewProps, 'config' | 'state' > & {
	banner: BannerSettings;
	onChange: ( banner: BannerSettings ) => void;
	errors: FieldErrors;
	view: PreviewView;
	onView: ( view: PreviewView ) => void;
	lead?: ReactNode;
	after?: ReactNode;
} ) {
	const prefs = view === 'prefs';
	const needed = state.consent.categories.length > 0;
	const shownColors = bannerColors( banner );
	const lawsNote = bannerNote(
		activeLaws( state.settings.laws, state.settings.owner.country )
	);
	const set = < K extends keyof BannerSettings >(
		key: K,
		value: BannerSettings[ K ]
	) => onChange( { ...banner, [ key ]: value } );
	
	const categories = CATEGORY_ORDER.filter(
		( category ) =>
			'necessary' === category ||
			state.consent.categories.includes( category )
	);
	const setCategory = (
		category: Category,
		key: keyof CategoryText,
		value: string
	) => {
		const current = banner.categoryTexts?.[ category ] ?? {
			title: '',
			text: '',
		};
		set( 'categoryTexts', {
			...( banner.categoryTexts ?? {} ),
			[ category ]: { ...current, [ key ]: value },
		} );
	};
	
	const viewSwitch = (
		<PvSwitch
			items={ [
				[ 'banner', __( 'Banner', 'blubiq' ), 'cookie' ],
				[ 'prefs', __( 'Preferences', 'blubiq' ), 'sliders' ],
			] }
			value={ view }
			onChange={ onView }
			label={ __( 'Banner or preferences', 'blubiq' ) }
		/>
	);
	
	const label = (
		key: 'acceptLabel' | 'rejectLabel' | 'customizeLabel' | 'saveLabel',
		text: string,
		placeholder: string
	) => (
		<FieldBox
			path={ `banner.${ key }` }
			error={ errors[ `banner.${ key }` ] }
		>
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ text }
				placeholder={ placeholder }
				value={ banner[ key ] ?? '' }
				maxLength={ 40 }
				onChange={ ( value ) => set( key, value ) }
			/>
		</FieldBox>
	);

	return (
		<div className="zz-pv-split">
			<div className="zz-pv-split__panel">
				{ lead }
				<section className="zz-stats-card zz-pv-panel">
					<h2>{ __( 'Cookie banner', 'blubiq' ) }</h2>
					<p className="zz-pv-muted">
						{ __(
							'Asks for consent for non-technical services and blocks them until it arrives: Accept all, Reject all and Customize with the same prominence, X that closes without consent, choice remembered and asked again only after the stated period or if you add services.',
							'blubiq'
						) }
					</p>
					{ ! needed && (
						<Notice status="info" isDismissible={ false }>
							{ __(
								'Today the site uses only technical cookies and similar tools: the banner isn’t needed. You can show it anyway, for example to tell visitors which cookies you use.',
								'blubiq'
							) }
						</Notice>
					) }
					{ lawsNote && <p className="zz-pv-note">{ lawsNote }</p> }
					<FieldBox
						path="banner.enabled"
						error={ errors[ 'banner.enabled' ] }
					>
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __(
								'Show the banner and block services until consent',
								'blubiq'
							) }
							checked={ banner.enabled }
							onChange={ ( value ) => set( 'enabled', value ) }
						/>
					</FieldBox>
					{ ! needed && (
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __(
								'Show the banner even with technical cookies only',
								'blubiq'
							) }
							help={ __(
								'The law doesn’t require it: with no services to block, Accept and Reject only record the choice. The switch above must be on too.',
								'blubiq'
							) }
							checked={ !! banner.always }
							onChange={ ( value ) => set( 'always', value ) }
						/>
					) }
				</section>

				<section className="zz-stats-card zz-pv-panel">
					<header className="zz-pv-card__head zz-pv-card__head--switch">
						<h2>{ __( 'Appearance', 'blubiq' ) }</h2>
						{ viewSwitch }
					</header>
					<BannerLook
						banner={ banner }
						view={ view }
						errors={ errors }
						siteRadius={ config.siteRadius ?? 8 }
						onChange={ onChange }
					/>
				</section>

				<section className="zz-stats-card zz-pv-panel">
					<header className="zz-pv-card__head zz-pv-card__head--switch">
						<h2>{ __( 'Texts', 'blubiq' ) }</h2>
						{ viewSwitch }
					</header>
					{ prefs ? (
						<div
							className="zz-pv-appearance zz-view-in"
							key="prefs"
						>
							<FieldBox
								path="banner.prefsTitle"
								error={ errors[ 'banner.prefsTitle' ] }
							>
								<TextControl
									__next40pxDefaultSize
									__nextHasNoMarginBottom
									label={ __( 'Window title', 'blubiq' ) }
									placeholder={ config.prefsTexts?.title }
									help={ __(
										'Empty: the default title.',
										'blubiq'
									) }
									value={ banner.prefsTitle }
									maxLength={ 120 }
									aria-invalid={
										errors[ 'banner.prefsTitle' ]
											? true
											: undefined
									}
									onChange={ ( value ) =>
										set( 'prefsTitle', value )
									}
								/>
							</FieldBox>
							<FieldBox
								path="banner.prefsIntro"
								error={ errors[ 'banner.prefsIntro' ] }
							>
								<TextareaControl
									__nextHasNoMarginBottom
									label={ __(
										'Text before the categories',
										'blubiq'
									) }
									placeholder={ config.prefsTexts?.intro }
									help={ __(
										'Empty: the default text. If you change it, say that necessary cookies are always active and that choices can be changed at any time.',
										'blubiq'
									) }
									value={ banner.prefsIntro }
									aria-invalid={
										errors[ 'banner.prefsIntro' ]
											? true
											: undefined
									}
									onChange={ ( value ) =>
										set( 'prefsIntro', value )
									}
									rows={ 4 }
								/>
							</FieldBox>
							<h3 className="zz-pv-h3info">
								{ __( 'Categories', 'blubiq' ) }
								{   }
								<InfoTip
									label={ __( 'Categories', 'blubiq' ) }
									text={ __(
										'Only the categories of the services found on the site. Empty: default name and description. If you change the description, say what those cookies are for and who uses them.',
										'blubiq'
									) }
								/>
							</h3>
							{ categories.map( ( category ) => {
								const own = banner.categoryTexts?.[ category ];
								const fallback =
									config.prefsTexts?.categories?.[ category ];
								const path = `banner.categoryTexts.${ category }`;
								return (
									<fieldset
										key={ category }
										className="zz-pv-cgroup zz-pv-cattext"
									>
										<legend>
											{ fallback?.title ??
												categoryLabel( category ) }
										</legend>
										<FieldBox
											path={ `${ path }.title` }
											error={
												errors[ `${ path }.title` ]
											}
										>
											<TextControl
												__next40pxDefaultSize
												__nextHasNoMarginBottom
												label={ __( 'Name', 'blubiq' ) }
												placeholder={ fallback?.title }
												value={ own?.title ?? '' }
												maxLength={ 60 }
												onChange={ ( value ) =>
													setCategory(
														category,
														'title',
														value
													)
												}
											/>
										</FieldBox>
										<FieldBox
											path={ `${ path }.text` }
											error={ errors[ `${ path }.text` ] }
										>
											<TextareaControl
												__nextHasNoMarginBottom
												label={ __(
													'Description',
													'blubiq'
												) }
												placeholder={ fallback?.text }
												value={ own?.text ?? '' }
												rows={ 3 }
												onChange={ ( value ) =>
													setCategory(
														category,
														'text',
														value
													)
												}
											/>
										</FieldBox>
									</fieldset>
								);
							} ) }
							<div className="zz-pv-grid2">
								{ label(
									'saveLabel',
									__( '“Save choices” button', 'blubiq' ),
									__( 'Save choices', 'blubiq' )
								) }
							</div>
						</div>
					) : (
						<div
							className="zz-pv-appearance zz-view-in"
							key="banner"
						>
							<FieldBox
								path="banner.title"
								error={ errors[ 'banner.title' ] }
							>
								<TextControl
									__next40pxDefaultSize
									__nextHasNoMarginBottom
									label={ __( 'Title', 'blubiq' ) }
									placeholder={ state.texts.title }
									value={ banner.title }
									maxLength={ 120 }
									aria-invalid={
										errors[ 'banner.title' ]
											? true
											: undefined
									}
									onChange={ ( value ) =>
										set( 'title', value )
									}
								/>
							</FieldBox>
							<FieldBox
								path="banner.message"
								error={ errors[ 'banner.message' ] }
							>
								<TextareaControl
									__nextHasNoMarginBottom
									label={ __( 'Text', 'blubiq' ) }
									placeholder={ state.texts.message }
									help={ __(
										'Empty: the default text, which lists the purposes present on the site. If you change it, say what the cookies are for, that the X closes without consent and where to change your mind.',
										'blubiq'
									) }
									value={ banner.message }
									aria-invalid={
										errors[ 'banner.message' ]
											? true
											: undefined
									}
									onChange={ ( value ) =>
										set( 'message', value )
									}
									rows={ 5 }
								/>
							</FieldBox>
							<div className="zz-pv-grid3">
								{ label(
									'acceptLabel',
									__( '“Accept all” button', 'blubiq' ),
									__( 'Accept all', 'blubiq' )
								) }
								{ label(
									'rejectLabel',
									__( '“Reject all” button', 'blubiq' ),
									__( 'Reject all', 'blubiq' )
								) }
								{ label(
									'customizeLabel',
									__( '“Customize” button', 'blubiq' ),
									__( 'Customize', 'blubiq' )
								) }
							</div>
							<p className="zz-field__help">
								{ __(
									'Empty: the default texts. Accept and Reject also apply in the preferences: keep them clear and the same length, without words that push toward accepting.',
									'blubiq'
								) }
							</p>
						</div>
					) }
				</section>

				<section className="zz-stats-card zz-pv-panel">
					<h2>{ __( 'Behavior', 'blubiq' ) }</h2>
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						type="number"
						min={ 1 }
						max={ 12 }
						label={ __( 'Choice duration, in months', 'blubiq' ) }
						help={ __(
							'The Garante: don’t show the banner again before 6 months.',
							'blubiq'
						) }
						value={ String( banner.months ) }
						onChange={ ( value ) =>
							set( 'months', Number( value ) || 6 )
						}
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __(
							'Choice per single service too',
							'blubiq'
						) }
						help={ __(
							'In the preferences, a switch for every service as well as for every category.',
							'blubiq'
						) }
						checked={ banner.perService }
						onChange={ ( value ) => set( 'perService', value ) }
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __(
							'Fixed button to reopen the preferences',
							'blubiq'
						) }
						help={ __(
							'Remove it only if the footer of all pages has the “Cookie preferences” link (#zz-consent): withdrawing must be as easy as accepting.',
							'blubiq'
						) }
						checked={ banner.floating }
						onChange={ ( value ) => set( 'floating', value ) }
					/>
					<Collapse open={ banner.floating }>
						<div className="zz-pv-float zz-stagger">
							<Choice
								label={ __( 'Button side', 'blubiq' ) }
								variant="segmented"
								allowUnset={ false }
								value={ banner.floatingPosition }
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
										value: 'right',
										label: _x(
											'Right',
											'noun, position label',
											'blubiq'
										),
									},
								] }
								onChange={ ( value ) =>
									set(
										'floatingPosition',
										value as BannerSettings[ 'floatingPosition' ]
									)
								}
							/>
							<OffsetField
								label={ __(
									'Move the button by hand',
									'blubiq'
								) }
								value={ banner.floatingOffset }
								onChange={ ( value ) =>
									set( 'floatingOffset', value )
								}
								sideLabel={
									'right' === banner.floatingPosition
										? __( 'from the right', 'blubiq' )
										: __( 'from the left', 'blubiq' )
								}
								edgeLabel={ __( 'from the bottom', 'blubiq' ) }
								base="1rem"
							/>
							{   }
							<fieldset className="zz-pv-cgroup">
								<legend>
									{ __( 'Button colors', 'blubiq' ) }
								</legend>
								<div className="zz-pv-colors">
									{ (
										[
											[
												'floatBg',
												__( 'Background', 'blubiq' ),
											],
											[
												'floatFg',
												__( 'Icon', 'blubiq' ),
											],
											[
												'floatBorder',
												__( 'Border', 'blubiq' ),
											],
										] as Array< [ BannerColorKey, string ] >
									 ).map( ( [ key, text ] ) => (
										<ColorField
											key={ key }
											label={ text }
											value={ banner[ key ] }
											shown={ shownColors[ key ] }
											path={ `banner.${ key }` }
											error={
												errors[ `banner.${ key }` ]
											}
											onChange={ ( value ) =>
												set( key, value )
											}
										/>
									) ) }
								</div>
							</fieldset>
							{   }
							<IconPicker
								label={ __( 'Button icon', 'blubiq' ) }
								value={ banner.floatingIcon || 'cookie' }
								onChange={ ( value ) =>
									set( 'floatingIcon', value )
								}
								options={ [
									{
										value: 'cookie',
										label: __( 'Cookie', 'blubiq' ),
									},
								] }
							/>
							<ToggleControl
								__nextHasNoMarginBottom
								label={ __(
									'Show the button on phones too',
									'blubiq'
								) }
								help={ __(
									'When off, on phones the preferences reopen only from the “Cookie preferences” link: put it in the footer of all pages.',
									'blubiq'
								) }
								checked={ false !== banner.floatingMobile }
								onChange={ ( value ) =>
									set( 'floatingMobile', value )
								}
							/>
							{ ( banner.floatingOffset?.custom ||
								state.settings.toolbar.offset?.custom ) &&
								state.settings.toolbar.enabled && (
									<p className="zz-pv-offset__note">
										{ __(
											'You moved this button or the accessibility one by hand: check on the site that they don’t overlap, on the phone too.',
											'blubiq'
										) }
									</p>
								) }
						</div>
					</Collapse>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Prior blocking', 'blubiq' ) }
						help={ __(
							'Blocks scripts, iframes and pixels of services until there is consent. Blocked videos and maps show a box with “Accept and show”.',
							'blubiq'
						) }
						checked={ banner.block }
						onChange={ ( value ) => set( 'block', value ) }
					/>
					<div className="zz-pv-labelrow">
						<span className="zz-field__label">
							{ __( 'Google Consent Mode v2', 'blubiq' ) }
						</span>
						<InfoModalButton
							title={ __( 'Google Consent Mode v2', 'blubiq' ) }
						>
							<ConsentModeHelp />
						</InfoModalButton>
					</div>
					<Select
						label={ __( 'Google Consent Mode v2', 'blubiq' ) }
						hideLabelFromVision
						value={ banner.consentMode }
						options={ [
							{
								value: 'basic',
								label: __(
									'Basic: Google services fire only after consent (recommended)',
									'blubiq'
								),
							},
							{
								value: 'advanced',
								label: __(
									'Advanced: they fire immediately, without cookies until consent is given',
									'blubiq'
								),
							},
							{
								value: 'off',
								label: _x(
									'Off',
									'status, masculine',
									'blubiq'
								),
							},
						] }
						onChange={ ( value ) =>
							set(
								'consentMode',
								value as BannerSettings[ 'consentMode' ]
							)
						}
						search="off"
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __(
							'Reload the page when the visitor withdraws consent',
							'blubiq'
						) }
						help={ __(
							'This way scripts that already started stop.',
							'blubiq'
						) }
						checked={ banner.reload }
						onChange={ ( value ) => set( 'reload', value ) }
					/>
				</section>

				<section className="zz-stats-card zz-pv-panel">
					<h2>{ __( 'Consent log', 'blubiq' ) }</h2>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __(
							'Record every choice to prove consent (Art. 7 GDPR)',
							'blubiq'
						) }
						checked={ banner.log }
						onChange={ ( value ) => set( 'log', value ) }
					/>
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						type="number"
						min={ 6 }
						max={ 60 }
						label={ __( 'Log retention, in months', 'blubiq' ) }
						value={ String( banner.logMonths ) }
						onChange={ ( value ) =>
							set( 'logMonths', Number( value ) || 12 )
						}
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __(
							'Also save the IP address, truncated',
							'blubiq'
						) }
						help={ __(
							'It isn’t needed for proof (the consent code is enough): leave it off if you have no reason.',
							'blubiq'
						) }
						checked={ banner.logIp }
						onChange={ ( value ) => set( 'logIp', value ) }
					/>
				</section>
				{ after }
			</div>
			<div className="zz-pv-split__preview">
				<div className="zz-pv-preview-head">
					<p className="zz-onboarding__preview-label">
						<PIcon name="eye" size={ 15 } />
						{ __( 'Live preview', 'blubiq' ) }
					</p>
					<SiteButton href={ config.previewUrl } />
				</div>
				<BannerPreview
					banner={ banner }
					view={ view }
					onView={ onView }
				/>
				<p className="zz-pv-note">
					{ __(
						'To open the preferences from a link or a builder button use the address #zz-consent; in a text, the shortcode [blubiq_cookie_preferences] works too.',
						'blubiq'
					) }
				</p>
			</div>
		</div>
	);
}

export function BannerView( { config, state, setState, notify }: ViewProps ) {
	const [ banner, setBanner ] = useState< BannerSettings >(
		state.settings.banner
	);
	const [ busy, setBusy ] = useState( false );
	const [ errors, setErrors ] = useState< FieldErrors >( {} );
	
	const [ view, setView ] = useState< PreviewView >( 'banner' );
	const dirty =
		JSON.stringify( banner ) !== JSON.stringify( state.settings.banner );
	const change = ( next: BannerSettings ) => {
		setErrors( clearChanged( errors, 'banner', banner, next ) );
		setBanner( next );
	};
	const invalid = ( found: FieldErrors ) => {
		setErrors( found );
		
		const where = errorView( found );
		if ( where ) {
			setView( where );
		}
		notify( {
			status: 'error',
			text: __(
				'Banner not saved: check the fields marked in red.',
				'blubiq'
			),
		} );
		focusFirstError();
	};

	const save = async () => {
		const found = validateSettings( { banner } );
		if ( Object.keys( found ).length ) {
			invalid( found );
			return;
		}
		setBusy( true );
		try {
			const next = await privacyApi.save( { banner } );
			setState( next );
			setBanner( next.settings.banner );
			setErrors( {} );
			notify( {
				status: 'success',
				text: __( 'Banner saved.', 'blubiq' ),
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
						__( 'Banner not saved.', 'blubiq' )
					),
				} );
			}
		}
		setBusy( false );
	};

	return (
		<BannerEditor
			config={ config }
			state={ state }
			banner={ banner }
			onChange={ change }
			errors={ errors }
			view={ view }
			onView={ setView }
			after={
				 
				<FloatingSaveBar
					dirty={ dirty }
					busy={ busy }
					label={ __( 'Save the banner', 'blubiq' ) }
					onSave={ () => void save() }
					onReset={ () => {
						setBanner( state.settings.banner );
						setErrors( {} );
					} }
				/>
			}
		/>
	);
}

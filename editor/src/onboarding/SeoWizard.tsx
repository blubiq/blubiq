







import { useEffect, useState } from 'react';
import apiFetch from '@wordpress/api-fetch';
import {
	Button,
	Notice,
	TextareaControl,
	TextControl,
} from '@wordpress/components';
import { __, sprintf, _x } from '../i18n';
import { chooseMedia } from '../inspector/media';
import { seoApi } from '../seo/api';
import type { ImageRef, OnboardingSeoConfig, SeoEntity } from '../seo/types';
import { Icon } from '../ui/Icon';
import { Select } from '../ui/Select';
import { Switch } from '../ui/Switch';
import {
	type EntityError,
	entityErrors,
	type EntityForm,
	type EntityType,
	formFromEntity,
	mergeEntity,
} from './seoEntity';
import './seo-step.css';
import '../ui/info-tip.css';
import { Skeleton } from '../ui/Loader';
import { ProfilesField, type ProfileNetwork } from './ProfilesField';
import { ShareExamples } from './ShareExamples';
import { SeoConsoleStep } from './SeoConsoleStep';

type Settings = Record< string, unknown >;
type Bag = Record< string, unknown >;

export type SeoWizardStep =
	'who' | 'contacts' | 'google' | 'social' | 'engines' | 'verify';

export const SEO_STEPS: SeoWizardStep[] = [
	'who',
	'contacts',
	'google',
	'social',
	'engines',
	'verify',
];

export const seoStepLabel = ( step: SeoWizardStep ): string =>
	( {
		who: __( 'Who you are', 'blubiq' ),
		contacts: __( 'Contacts', 'blubiq' ),
		google: __( 'On Google', 'blubiq' ),
		social: __( 'Social', 'blubiq' ),
		engines: __( 'Engines and AI', 'blubiq' ),
		verify: __( 'Search Console', 'blubiq' ),
	} )[ step ];





export interface SeoWizardProgress {
	 
	step?: SeoWizardStep;
	 
	done?: SeoWizardStep[];
	 
	finished?: boolean;
}






export function seoStartIndex( progress?: SeoWizardProgress ): number {
	if ( ! progress?.step || progress.finished ) {
		return 0;
	}
	return Math.max( 0, SEO_STEPS.indexOf( progress.step ) );
}









export function seoReachable(
	done: SeoWizardStep[],
	current: SeoWizardStep,
	finished: boolean
): SeoWizardStep[] {
	if ( finished ) {
		return SEO_STEPS;
	}
	const frontier = SEO_STEPS.find( ( item ) => ! done.includes( item ) );
	return SEO_STEPS.filter(
		( item ) =>
			done.includes( item ) || item === current || item === frontier
	);
}

 
function saveWizardProgress( progress: SeoWizardProgress ): Promise< unknown > {
	return apiFetch( {
		path: '/wp/v2/settings',
		method: 'POST',
		data: { blubiq_seo_wizard: progress },
	} );
}







export function homeUrl( siteUrl?: string ): string {
	const url = ( siteUrl || window.location.origin ).trim();
	return url.endsWith( '/' ) ? url : `${ url }/`;
}

 
export const SEPARATORS = [ '-', '–', '—', '|', '·', '•', '/', ':', '»' ];

 
const STEP_ERRORS: Partial< Record< SeoWizardStep, EntityError[] > > = {
	who: [ 'name', 'businessType' ],
	contacts: [ 'country', 'email', 'sameAs' ],
};

 
export function twitterHandle( value: string ): string {
	const text = value
		.trim()
		.replace( /^https?:\/\/(www\.)?(x|twitter)\.com\//i, '' );
	if ( ! text ) {
		return '';
	}
	return text.startsWith( '@' ) ? text : `@${ text }`;
}

export const validHandle = ( value: string ) =>
	value === '' || /^@[A-Za-z0-9_]{1,15}$/.test( value );





export function verificationCode( value: string ): string {
	const meta = value.match( /content\s*=\s*["']([^"']*)["']/i );
	return ( meta ? meta[ 1 ] : value ).trim();
}

export const validCode = ( value: string ) =>
	/^[A-Za-z0-9_=+/.:-]*$/.test( value ) && value.length <= 200;

const bag = ( value: unknown ): Bag =>
	value && typeof value === 'object' && ! Array.isArray( value )
		? ( value as Bag )
		: {};

function ToggleRow( {
	id,
	title,
	help,
	checked,
	onChange,
}: {
	id: string;
	title: string;
	help: string;
	checked: boolean;
	onChange: ( checked: boolean ) => void;
} ) {
	return (
		<div className="zz-seo-wizard__toggle">
			<div>
				<strong id={ `${ id }-label` }>{ title }</strong>
				<span id={ `${ id }-help` }>{ help }</span>
			</div>
			<Switch
				checked={ checked }
				onChange={ onChange }
				labelledBy={ `${ id }-label` }
				describedBy={ `${ id }-help` }
			/>
		</div>
	);
}

export function SeoWizard( {
	seo,
	progress,
	networks,
	onDone,
	onClose,
}: {
	seo: OnboardingSeoConfig;
	 
	progress?: SeoWizardProgress;
	 
	networks?: ProfileNetwork[];
	 
	onDone: () => void;
	 
	onClose: () => void;
} ) {
	const [ settings, setSettings ] = useState< Settings | null >( null );
	const [ loadError, setLoadError ] = useState< string | null >( null );
	const [ index, setIndex ] = useState( () => seoStartIndex( progress ) );
	const [ done, setDone ] = useState< SeoWizardStep[] >( () =>
		progress?.finished ? SEO_STEPS : ( progress?.done ?? [] )
	);
	const finished = !! progress?.finished;
	const [ shareInfo, setShareInfo ] = useState( false );
	
	const [ form, setForm ] = useState< EntityForm >( () => {
		const start = formFromEntity( seo.entity );
		return start.name ? start : { ...start, name: seo.siteName ?? '' };
	} );
	const [ touched, setTouched ] = useState( false );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState< string | null >( null );
	const [ logoUrl, setLogoUrl ] = useState< string | null >(
		form.logo?.url ?? null
	);
	const [ imageUrl, setImageUrl ] = useState< string | null >( null );

	useEffect( () => {
		if ( seo.mode === 'guest' ) {
			return;
		}
		seoApi
			.settings()
			.then( ( result ) => {
				setSettings( result.settings );
				setImageUrl(
					( bag( bag( result.settings.social ).image ).url as
						string | undefined ) ?? null
				);
			} )
			.catch( ( e: Error ) => setLoadError( e.message ) );
	}, [ seo.mode ] );

	const step = SEO_STEPS[ index ];
	const last = index === SEO_STEPS.length - 1;
	const set = < K extends keyof EntityForm >(
		key: K,
		value: EntityForm[ K ]
	) => setForm( { ...form, [ key ]: value } );
	const setGroup = ( key: string, patch: Bag ) =>
		setSettings( ( current ) => ( {
			...current,
			[ key ]: { ...bag( current?.[ key ] ), ...patch },
		} ) );
	const group = ( key: string ) => bag( settings?.[ key ] );
	const errors = touched ? entityErrors( form ) : [];
	const message = ( key: EntityError, text: string ) =>
		errors.includes( key ) ? text : undefined;
	const invalid = ( key: EntityError ) =>
		errors.includes( key ) ? 'is-invalid' : undefined;
	const person = form.type === 'Person';
	const local = form.type === 'LocalBusiness';
	const handle = twitterHandle(
		String( group( 'social' ).twitterSite ?? '' )
	);
	const codes = group( 'verification' );

	if ( seo.mode === 'guest' ) {
		return (
			<div className="zz-seo-wizard">
				<p className="zz-onboarding__help">
					{ sprintf(
						/* translators: %s: SEO plugin name, e.g. Yoast SEO. */
						__(
							'SEO is managed by %s: business name, logo, social networks and sitemap are set in the plugin. blubiq passes it the page content.',
							'blubiq'
						),
						seo.pluginName
					) }
				</p>
				<footer className="zz-onboarding__actions">
					<Button variant="primary" onClick={ onDone }>
						{ __( 'Got it', 'blubiq' ) }
					</Button>
				</footer>
			</div>
		);
	}

	 
	const verificationPayload = (): Settings => ( {
		verification: Object.fromEntries(
			Object.entries( codes ).filter( ( [ , v ] ) => v )
		),
	} );

	 
	const payload = (): Settings => {
		switch ( step ) {
			case 'who':
			case 'contacts':
				return {
					entity: mergeEntity(
						settings?.entity as SeoEntity | undefined,
						form
					),
				};
			case 'google':
				return {
					separator: settings?.separator ?? '-',
					redirects: group( 'redirects' ),
					attachments: group( 'attachments' ),
				};
			case 'social':
				return {
					social: Object.fromEntries(
						Object.entries( {
							...group( 'social' ),
							twitterSite: handle,
						} ).filter( ( [ , v ] ) => v !== '' && v !== null )
					),
				};
			case 'engines':
				return {
					sitemap: group( 'sitemap' ),
					
					...( seo.proOptions?.llms
						? { llms: group( 'llms' ) }
						: {} ),
					aiCrawlers: settings?.aiCrawlers ?? 'all',
					...( seo.proOptions?.indexNow
						? { indexNow: group( 'indexNow' ) }
						: {} ),
				};
			case 'verify':
				return verificationPayload();
		}
	};

	 
	const saveCodes = async () => {
		const result = await seoApi.saveSettings( verificationPayload() );
		setSettings( result.settings );
	};

	const stepInvalid = (): boolean => {
		if ( STEP_ERRORS[ step ] ) {
			const found = entityErrors( form );
			return STEP_ERRORS[ step ]!.some( ( key ) =>
				found.includes( key )
			);
		}
		if ( step === 'social' ) {
			return ! validHandle( handle );
		}
		if ( step === 'verify' ) {
			return Object.values( codes ).some(
				( code ) => ! validCode( String( code ?? '' ) )
			);
		}
		return false;
	};

	





	const goTo = ( target: number ) => {
		const nextDone =
			target > index
				? SEO_STEPS.filter(
						( item ) => item === step || done.includes( item )
					)
				: done;
		setDone( nextDone );
		setTouched( false );
		if ( target >= SEO_STEPS.length ) {
			void saveWizardProgress( {
				step: 'verify',
				done: SEO_STEPS,
				finished: true,
			} )
				.catch( () => {} )
				.finally( onDone );
			return;
		}
		setIndex( target );
		void saveWizardProgress( {
			step: SEO_STEPS[ target ],
			done: nextDone,
			finished,
		} ).catch( () => {} );
	};
	const next = () => goTo( index + 1 );

	






	const save = async ( target = index + 1 ) => {
		setTouched( true );
		if ( stepInvalid() ) {
			if ( target < index ) {
				goTo( target );
			}
			return;
		}
		
		if ( step === 'who' && entityErrors( form ).length ) {
			goTo( target );
			return;
		}
		setBusy( true );
		setError( null );
		try {
			const result = await seoApi.saveSettings( payload() );
			setSettings( result.settings );
			goTo( target );
		} catch ( e ) {
			setError(
				e instanceof Error
					? e.message
					: __( 'Something went wrong: try again.', 'blubiq' )
			);
		} finally {
			setBusy( false );
		}
	};

	const pickLogo = async () => {
		const media = await chooseMedia( __( 'Choose the logo', 'blubiq' ) );
		if ( media ) {
			setLogoUrl( media.url );
			set( 'logo', { id: media.id } );
		}
	};
	const pickImage = async () => {
		const media = await chooseMedia( __( 'Image for sharing', 'blubiq' ) );
		if ( media ) {
			setImageUrl( media.url );
			setGroup( 'social', { image: { id: media.id } as ImageRef } );
		}
	};

	const separator = String( settings?.separator ?? '-' );
	const siteName = seo.siteName || __( 'Your site', 'blubiq' );
	const siteUrl = homeUrl( seo.siteUrl );

	return (
		<div className="zz-seo-wizard">
			<ol className="zz-seo-wizard__steps">
				{ SEO_STEPS.map( ( item, i ) => {
					const isDone = done.includes( item ) && i !== index;
					
					const open =
						i !== index &&
						!! settings &&
						! busy &&
						seoReachable( done, step, finished ).includes( item );
					const body = (
						<>
							<span aria-hidden="true">
								{ isDone ? (
									<Icon name="check" size={ 12 } />
								) : (
									i + 1
								) }
							</span>
							{ seoStepLabel( item ) }
						</>
					);
					return (
						<li
							key={ item }
							className={ [
								i === index && 'is-current',
								isDone && 'is-done',
							]
								.filter( Boolean )
								.join( ' ' ) }
							aria-current={ i === index ? 'step' : undefined }
						>
							{ open ? (
								<button
									type="button"
									onClick={ () => void save( i ) }
								>
									{ body }
								</button>
							) : (
								<span className="zz-seo-wizard__step">
									{ body }
								</span>
							) }
						</li>
					);
				} ) }
			</ol>

			{ loadError && (
				<Notice status="error" isDismissible={ false }>
					{ loadError }
				</Notice>
			) }
			{ ! settings && ! loadError && (
				<Skeleton
					shape="form"
					count={ 4 }
					label={ __( 'Loading the SEO settings…', 'blubiq' ) }
				/>
			) }

			{ settings && (
				<div
					className="zz-seo-wizard__body zz-onboarding-seo"
					key={ step }
				>
					{ step === 'who' && (
						<>
							<h3>
								{ __( 'Who is behind the site', 'blubiq' ) }
							</h3>
							<p className="zz-onboarding__help">
								{ __(
									'Google shows it in results and in the business panel; AI engines use it to introduce you.',
									'blubiq'
								) }
							</p>
							<Select
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={ _x(
									'What it is',
									'SEO wizard, long form',
									'blubiq'
								) }
								value={ form.type }
								options={ [
									{
										value: 'Organization',
										label: __(
											'Organization (company, association…)',
											'blubiq'
										),
									},
									{
										value: 'LocalBusiness',
										label: __(
											'Local business (shop, practice, restaurant…)',
											'blubiq'
										),
									},
									{
										value: 'Person',
										label: __(
											'Person (personal site, professional)',
											'blubiq'
										),
									},
								] }
								onChange={ ( value ) =>
									set( 'type', value as EntityType )
								}
							/>
							<TextControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={
									person
										? __( 'First and last name', 'blubiq' )
										: __( 'Business name', 'blubiq' )
								}
								help={ message(
									'name',
									__( 'Enter the name.', 'blubiq' )
								) }
								className={ invalid( 'name' ) }
								value={ form.name }
								onChange={ ( value ) => set( 'name', value ) }
							/>
							{ local && (
								<TextControl
									__next40pxDefaultSize
									__nextHasNoMarginBottom
									label={ __( 'Business type', 'blubiq' ) }
									help={
										message(
											'businessType',
											__(
												'A word in English with a capital initial, e.g. Restaurant.',
												'blubiq'
											)
										) ??
										__(
											'The schema.org name, in English: Restaurant, Dentist, HairSalon, Store, Hotel… Empty: local business.',
											'blubiq'
										)
									}
									className={ invalid( 'businessType' ) }
									placeholder="Restaurant"
									value={ form.businessType }
									onChange={ ( value ) =>
										set( 'businessType', value )
									}
								/>
							) }
							<TextareaControl
								__nextHasNoMarginBottom
								label={ __(
									'Description in one or two sentences',
									'blubiq'
								) }
								help={ __(
									'What you do and for whom: it goes into the structured data and at the top of llms.txt.',
									'blubiq'
								) }
								rows={ 3 }
								maxLength={ 600 }
								value={ form.description }
								onChange={ ( value ) =>
									set( 'description', value )
								}
							/>
							{ ! person && !! window.wp?.media && (
								<div className="zz-onboarding-seo__logo">
									<span className="zz-onboarding-seo__label">
										{ __( 'Logo', 'blubiq' ) }
									</span>
									{ logoUrl && (
										<img src={ logoUrl } alt="" />
									) }
									{ ! logoUrl && form.logo && (
										<span>
											{ __( 'Chosen logo', 'blubiq' ) }
										</span>
									) }
									<Button
										variant="secondary"
										onClick={ () => void pickLogo() }
									>
										{ form.logo
											? __( 'Change the logo', 'blubiq' )
											: __(
													'Choose the logo',
													'blubiq'
												) }
									</Button>
									{ form.logo && (
										<Button
											variant="link"
											isDestructive
											onClick={ () => {
												setLogoUrl( null );
												set( 'logo', null );
											} }
										>
											{ __(
												'Remove the logo',
												'blubiq'
											) }
										</Button>
									) }
								</div>
							) }
						</>
					) }

					{ step === 'contacts' && (
						<>
							<h3>{ __( 'Where to find you', 'blubiq' ) }</h3>
							<p className="zz-onboarding__help">
								{ __(
									'Address and contacts help searches near you; social profiles connect the site to your pages.',
									'blubiq'
								) }
							</p>
							{ ! person && (
								<fieldset className="zz-onboarding-seo__address">
									<legend>
										{ __( 'Address', 'blubiq' ) }
									</legend>
									<TextControl
										__next40pxDefaultSize
										__nextHasNoMarginBottom
										label={ __(
											'Street and number',
											'blubiq'
										) }
										autoComplete="street-address"
										value={ form.street }
										onChange={ ( value ) =>
											set( 'street', value )
										}
									/>
									<div className="zz-onboarding-seo__row">
										<TextControl
											__next40pxDefaultSize
											__nextHasNoMarginBottom
											label={ __( 'ZIP code', 'blubiq' ) }
											autoComplete="postal-code"
											value={ form.postalCode }
											onChange={ ( value ) =>
												set( 'postalCode', value )
											}
										/>
										<TextControl
											__next40pxDefaultSize
											__nextHasNoMarginBottom
											label={ __( 'City', 'blubiq' ) }
											autoComplete="address-level2"
											value={ form.city }
											onChange={ ( value ) =>
												set( 'city', value )
											}
										/>
									</div>
									<div className="zz-onboarding-seo__row">
										<TextControl
											__next40pxDefaultSize
											__nextHasNoMarginBottom
											label={ __(
												'Province or region',
												'blubiq'
											) }
											autoComplete="address-level1"
											value={ form.region }
											onChange={ ( value ) =>
												set( 'region', value )
											}
										/>
										<TextControl
											__next40pxDefaultSize
											__nextHasNoMarginBottom
											label={ __( 'Country', 'blubiq' ) }
											help={
												message(
													'country',
													__(
														'Two letters, e.g. IT.',
														'blubiq'
													)
												) ?? __( 'E.g. IT', 'blubiq' )
											}
											className={ invalid( 'country' ) }
											maxLength={ 2 }
											value={ form.country }
											onChange={ ( value ) =>
												set(
													'country',
													value.toUpperCase()
												)
											}
										/>
									</div>
								</fieldset>
							) }
							<div className="zz-onboarding-seo__row">
								<TextControl
									__next40pxDefaultSize
									__nextHasNoMarginBottom
									type="tel"
									label={ __( 'Phone', 'blubiq' ) }
									autoComplete="tel"
									value={ form.telephone }
									onChange={ ( value ) =>
										set( 'telephone', value )
									}
								/>
								<TextControl
									__next40pxDefaultSize
									__nextHasNoMarginBottom
									type="email"
									label={ __( 'Email', 'blubiq' ) }
									autoComplete="email"
									help={ message(
										'email',
										__(
											'Check the email address.',
											'blubiq'
										)
									) }
									className={ invalid( 'email' ) }
									value={ form.email }
									onChange={ ( value ) =>
										set( 'email', value )
									}
								/>
							</div>
							{ ! person && (
								<TextControl
									__next40pxDefaultSize
									__nextHasNoMarginBottom
									label={ __( 'VAT number', 'blubiq' ) }
									value={ form.vatId }
									maxLength={ 40 }
									onChange={ ( value ) =>
										set( 'vatId', value )
									}
								/>
							) }
							{ networks?.length ? (
								<ProfilesField
									value={ form.sameAs }
									networks={ networks }
									invalid={ message(
										'sameAs',
										__(
											'Check the addresses: full (https://…), at most 20.',
											'blubiq'
										)
									) }
									onChange={ ( value ) =>
										set( 'sameAs', value )
									}
								/>
							) : (
								<TextareaControl
									__nextHasNoMarginBottom
									label={ __( 'Social profiles', 'blubiq' ) }
									help={
										message(
											'sameAs',
											__(
												'One full address per line (https://…), at most 20.',
												'blubiq'
											)
										) ??
										__(
											'One per line: Facebook, Instagram, LinkedIn, the Google listing…',
											'blubiq'
										)
									}
									className={ invalid( 'sameAs' ) }
									rows={ 3 }
									value={ form.sameAs }
									onChange={ ( value ) =>
										set( 'sameAs', value )
									}
								/>
							) }
						</>
					) }

					{ step === 'google' && (
						<>
							<h3>
								{ __( 'How you appear in results', 'blubiq' ) }
							</h3>
							<p className="zz-onboarding__help">
								{ __(
									'The separator divides the page title from the site name. Each page then has its own title and description, in the editor.',
									'blubiq'
								) }
							</p>
							<div
								className="zz-seo-wizard__separators"
								role="radiogroup"
								aria-label={ __( 'Title separator', 'blubiq' ) }
							>
								{ SEPARATORS.map( ( sep ) => (
									<button
										key={ sep }
										type="button"
										role="radio"
										aria-checked={ separator === sep }
										className={
											separator === sep
												? 'is-selected'
												: undefined
										}
										onClick={ () =>
											setSettings( {
												...settings,
												separator: sep,
											} )
										}
									>
										{ sep }
									</button>
								) ) }
							</div>
							<div
								className="zz-seo-wizard__serp"
								aria-hidden="true"
							>
								<span className="zz-seo-wizard__serp-site">
									{ siteName }
								</span>
								<strong>
									{ `${ __( 'About us', 'blubiq' ) } ${ separator } ${ siteName }` }
								</strong>
								<span>
									{ form.description ||
										__(
											'The page description, written in the editor, appears here below the title.',
											'blubiq'
										) }
								</span>
							</div>
							<ToggleRow
								id="zz-seo-autoslug"
								title={ __( 'Automatic redirects', 'blubiq' ) }
								help={ __(
									'If you change the address of a published page, the old one leads to the new one: no 404 errors and no lost rankings.',
									'blubiq'
								) }
								checked={
									group( 'redirects' ).autoSlug !== false
								}
								onChange={ ( checked ) =>
									setGroup( 'redirects', {
										autoSlug: checked,
									} )
								}
							/>
							<ToggleRow
								id="zz-seo-attachments"
								title={ __( 'No pages for images', 'blubiq' ) }
								help={ __(
									'WordPress creates a page for every uploaded file: this way it leads to the content that contains it and Google doesn’t index it.',
									'blubiq'
								) }
								checked={
									group( 'attachments' ).redirect !== false
								}
								onChange={ ( checked ) =>
									setGroup( 'attachments', {
										redirect: checked,
									} )
								}
							/>
						</>
					) }

					{ step === 'social' && (
						<>
							<div className="zz-seo-wizard__heading">
								<h3>
									{ __(
										'When someone shares the site',
										'blubiq'
									) }
								</h3>
								<button
									type="button"
									className="zz-cache-info"
									aria-label={ __(
										'What they’re for and how they look',
										'blubiq'
									) }
									data-zz-tip={ __(
										'What they’re for and how they look',
										'blubiq'
									) }
									aria-haspopup="dialog"
									onClick={ () => setShareInfo( true ) }
								>
									<Icon name="info" size={ 15 } />
								</button>
							</div>
							{ shareInfo && (
								<ShareExamples
									siteName={ siteName }
									siteUrl={ seo.siteUrl ?? '' }
									description={ form.description }
									image={ imageUrl }
									handle={
										validHandle( handle ) ? handle : ''
									}
									onClose={ () => setShareInfo( false ) }
								/>
							) }
							<p className="zz-onboarding__help">
								{ __(
									'The image appears in Facebook, WhatsApp, LinkedIn and X previews for pages that don’t have their own. Best at 1200×630 pixels.',
									'blubiq'
								) }
							</p>
							{ !! window.wp?.media && (
								<div className="zz-seo-wizard__image">
									{ imageUrl ? (
										<img src={ imageUrl } alt="" />
									) : (
										<span
											className="zz-seo-wizard__image-empty"
											aria-hidden="true"
										>
											<Icon name="image" size={ 22 } />
										</span>
									) }
									<div>
										<Button
											variant="secondary"
											onClick={ () => void pickImage() }
										>
											{ group( 'social' ).image
												? __(
														'Change the image',
														'blubiq'
													)
												: __(
														'Choose the image',
														'blubiq'
													) }
										</Button>
										{ !! group( 'social' ).image && (
											<Button
												variant="link"
												isDestructive
												onClick={ () => {
													setImageUrl( null );
													setGroup( 'social', {
														image: null,
													} );
												} }
											>
												{ __( 'Remove', 'blubiq' ) }
											</Button>
										) }
									</div>
								</div>
							) }
							<TextControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={ __( 'X (Twitter) account', 'blubiq' ) }
								placeholder="@tuosito"
								help={
									touched && ! validHandle( handle )
										? __(
												'From 1 to 15 letters, numbers or underscores, e.g. @yoursite.',
												'blubiq'
											)
										: __(
												'Optional: it appears in X previews.',
												'blubiq'
											)
								}
								className={
									touched && ! validHandle( handle )
										? 'is-invalid'
										: undefined
								}
								value={ String(
									group( 'social' ).twitterSite ?? ''
								) }
								onChange={ ( value ) =>
									setGroup( 'social', { twitterSite: value } )
								}
							/>
						</>
					) }

					{ step === 'engines' && (
						<>
							<h3>{ __( 'Search engines and AI', 'blubiq' ) }</h3>
							<p className="zz-onboarding__help">
								{ __(
									'What Google, Bing and AI assistants find when they visit the site. The recommended choices are already on.',
									'blubiq'
								) }
							</p>
							<ToggleRow
								id="zz-seo-sitemap"
								title={ __( 'Sitemap', 'blubiq' ) }
								help={ __(
									'The list of pages for search engines, updated automatically.',
									'blubiq'
								) }
								checked={ group( 'sitemap' ).enabled !== false }
								onChange={ ( checked ) =>
									setGroup( 'sitemap', { enabled: checked } )
								}
							/>
							{ seo.proOptions?.llms && (
								<ToggleRow
									id="zz-seo-llms"
									title={ __(
										'Text for AI (llms.txt)',
										'blubiq'
									) }
									help={ __(
										'A summary of the site, with the main pages, that ChatGPT, Claude and other assistants read quickly.',
										'blubiq'
									) }
									checked={
										group( 'llms' ).enabled !== false
									}
									onChange={ ( checked ) =>
										setGroup( 'llms', { enabled: checked } )
									}
								/>
							) }
							<Select
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={ _x(
									'AI crawlers',
									'SEO wizard wording',
									'blubiq'
								) }
								help={ __(
									'Who can read the site, written in robots.txt.',
									'blubiq'
								) }
								value={ String( settings.aiCrawlers ?? 'all' ) }
								options={ [
									{
										value: 'all',
										label: __(
											'Everyone: even those who train models',
											'blubiq'
										),
									},
									{
										value: 'search',
										label: __(
											'Only those who answer questions by citing the site',
											'blubiq'
										),
									},
									{
										value: 'none',
										label: __( 'None', 'blubiq' ),
									},
								] }
								onChange={ ( value ) =>
									setSettings( {
										...settings,
										aiCrawlers: value,
									} )
								}
							/>
							{ seo.proOptions?.indexNow && (
								<ToggleRow
									id="zz-seo-indexnow"
									title={ __( 'IndexNow', 'blubiq' ) }
									help={ __(
										'Notifies Bing, Yandex and Seznam as soon as you publish or update a page.',
										'blubiq'
									) }
									checked={
										group( 'indexNow' ).enabled === true
									}
									onChange={ ( checked ) =>
										setGroup( 'indexNow', {
											enabled: checked,
										} )
									}
								/>
							) }
						</>
					) }

					{ step === 'verify' && (
						<SeoConsoleStep
							siteUrl={ siteUrl }
							codes={ codes }
							touched={ touched }
							codeValid={ validCode }
							onCode={ ( engine, text ) =>
								setGroup( 'verification', {
									[ engine ]: verificationCode( text ),
								} )
							}
							onSaveCodes={ saveCodes }
						/>
					) }
				</div>
			) }

			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }

			<footer className="zz-onboarding__actions">
				{ index > 0 ? (
					<Button
						variant="tertiary"
						icon={ <Icon name="arrow-left" size={ 16 } /> }
						disabled={ busy }
						onClick={ () => void save( index - 1 ) }
					>
						{ __( 'Back', 'blubiq' ) }
					</Button>
				) : (
					<Button
						variant="tertiary"
						disabled={ busy }
						onClick={ onClose }
					>
						{ __( 'Close', 'blubiq' ) }
					</Button>
				) }
				<Button
					variant="tertiary"
					className="zz-seo-wizard__skip"
					disabled={ busy || ! settings }
					onClick={ next }
				>
					{ last
						? __( 'Finish without saving', 'blubiq' )
						: __( 'Skip', 'blubiq' ) }
				</Button>
				<Button
					variant="primary"
					isBusy={ busy }
					disabled={ busy || ! settings }
					onClick={ () => void save() }
				>
					{ last
						? __( 'Save and finish', 'blubiq' )
						: __( 'Save and continue', 'blubiq' ) }
					{ ! last && <Icon name="arrow-right" size={ 16 } /> }
				</Button>
			</footer>
		</div>
	);
}

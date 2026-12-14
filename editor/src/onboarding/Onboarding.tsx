import { useEffect, useMemo, useState } from 'react';
import {
	Button,
	CheckboxControl,
	Modal,
	Notice,
	TextControl,
} from '@wordpress/components';
import { __, _n, sprintf, _x } from '../i18n';
import type { Api, RenderResult, TokensState } from '../api/types';
import type { PageTemplate, StyleKit } from '../config';
import { previewHtml } from '../canvas/previewHtml';
import { KitCard } from '../components/KitCard';
import {
	type FontCategory,
	type FontChoice,
	googleFaces,
	installGoogleFont,
} from '../design/fonts';
import { usesKit, withKit } from '../design/kits';
import { withCoreFonts } from '../design/palette';
import { thumbnailUrls } from '../../../library/lib/thumbnails';
import {
	tokensToCss,
	type Tokens as CssTokens,
} from '../../../schema/tokens-css';
import { radioKeyDown } from '../ui/controls';
import { Icon } from '../ui/Icon';
import { Toast, useToast } from '../ui/Toast';
import { finish, markDone } from './finish';
import type { OnboardingSeoConfig } from '../seo/types';
import { Select } from '../ui/Select';
import {
	type OnboardingProgress,
	reachableSteps,
	saveProgress,
	startStep,
	type StepKey,
	withDone,
} from './progress';
import { SeoWizard, type SeoWizardProgress } from './SeoWizard';
import { enableRemoteChecks } from './security';
import { startPageCache } from './cache';
import type { ProfileNetwork } from './ProfilesField';
import { StyleEditor } from './StyleEditor';
import { PageHeadTools } from '../ui/PageHeadTools';
import { HelpTip } from '../ui/InfoTip';
import { ToggleControl } from '../ui/Switch';
import { Tooltip } from '../ui/Tooltip';
import { cloudSwitchState, type OnboardingLibraryCloud } from './libraryCloud';
import { LoadingPill, Skeleton } from '../ui/Loader';

type Tokens = TokensState[ 'tokens' ];
type FontToken = { family: string; fallback?: string; source?: string };

export interface OnboardingConfig {
	restRoot: string;
	nonce: string;
	tokens: Tokens;
	kits: StyleKit[];
	fonts: { family: string; category: string }[];
	fontsUrl: string | null;
	 
	customFonts?: import( '../design/fonts' ).CustomFont[];
	pages: PageTemplate[];
	cssUrl: string;
	 
	libraryUrl?: string;
	 
	thumbsUrl?: string;
	editorUrl: string;
	 
	doneUrl: string;
	



	skipUrl?: string;
	hasFrontPage: boolean;
	 
	progress?: OnboardingProgress;
	 
	seo?: OnboardingSeoConfig;
	 
	seoUrl?: string;
	 
	seoWizard?: SeoWizardProgress;
	 
	seoNetworks?: ProfileNetwork[];
	 
	elementor?: { pages: number; url: string } | null;
	 
	security?: { active: boolean };
	



	cache?: { active: boolean } | null;
	




	libraryCloud?: OnboardingLibraryCloud;
}

 
const PREVIEW = [
	'zz/hero-split-right',
	'zz/features-grid',
	'zz/cta-centered',
];

const LAYOUTS = () => [
	{
		value: 'blubiq-full-width',
		label: __( 'Full width, with header and footer', 'blubiq' ),
	},
	{
		value: 'blubiq-canvas',
		label: __( 'Canvas, content only', 'blubiq' ),
	},
	{ value: '', label: __( 'Theme default', 'blubiq' ) },
];

const stepLabel = ( step: StepKey ): string =>
	( {
		style: __( 'Style', 'blubiq' ),
		colors: __( 'Colors and fonts', 'blubiq' ),
		seo: __( 'SEO', 'blubiq' ),
		security: __( 'Security', 'blubiq' ),
		cache: __( 'Speed', 'blubiq' ),
		page: __( 'First page', 'blubiq' ),
	} )[ step ];

function merge( results: RenderResult[] ): RenderResult {
	return results.reduce(
		( all, r ) => ( {
			html: { ...all.html, ...r.html },
			css: all.css + r.css,
			nodeCss: { ...all.nodeCss, ...r.nodeCss },
			components: { ...all.components, ...r.components },
		} ),
		{ html: {}, css: '', nodeCss: {}, components: {} } as RenderResult
	);
}

 
const renderSections = ( api: Api, names: string[] ) =>
	Promise.all(
		names.map( ( name ) =>
			api
				.getSection( name )
				.then( ( section ) => api.renderNode( section.node ) )
		)
	).then( merge );

 
function PageThumb( {
	page,
	base,
	thumbs,
}: {
	page: PageTemplate;
	base?: string;
	thumbs?: string;
} ) {
	
	const [ attempt, setAttempt ] = useState( 0 );
	const first = page.sections[ 0 ];
	const src = first ? thumbnailUrls( first, base, thumbs )[ attempt ] : '';
	return (
		<span className="zz-onboarding__thumb">
			{ src && (
				<img
					src={ src }
					alt=""
					loading="lazy"
					onError={ () => setAttempt( ( n ) => n + 1 ) }
				/>
			) }
		</span>
	);
}












function CloudRow( {
	locked,
	checked,
	busy,
	onChange,
}: {
	locked: boolean;
	checked: boolean;
	busy: boolean;
	onChange: ( on: boolean ) => void;
} ) {
	const row = (
		<div className="zz-onboarding__cloud">
			<ToggleControl
				label={ __(
					'New sections, kits and sites from the cloud library',
					'blubiq'
				) }
				info={
					<HelpTip
						text={ __(
							'blubiq downloads the list of what’s new from Zen0lab once a day; you can turn it off anytime from the Sections panel.',
							'blubiq'
						) }
					/>
				}
				checked={ checked }
				disabled={ locked || busy }
				onChange={ onChange }
			/>
		</div>
	);
	return locked ? (
		<Tooltip
			text={ __(
				'Already active with the license or the blubiq connection',
				'blubiq'
			) }
			contents
		>
			{ row }
		</Tooltip>
	) : (
		row
	);
}

 
const errorText = ( e: unknown ) =>
	e instanceof Error
		? e.message
		: __( 'Something went wrong: try again.', 'blubiq' );







export function Onboarding( {
	config,
	api,
}: {
	config: OnboardingConfig;
	api: Api;
} ) {
	const progress = config.progress ?? {};
	
	const [ seoOnly ] = useState(
		() =>
			new URLSearchParams( window.location.search ).get( 'step' ) ===
			'seo'
	);
	const steps: StepKey[] = [
		'style',
		'colors',
		...( config.seo ? ( [ 'seo' ] as StepKey[] ) : [] ),
		...( config.security ? ( [ 'security' ] as StepKey[] ) : [] ),
		...( config.cache ? ( [ 'cache' ] as StepKey[] ) : [] ),
		'page',
	];
	const [ step, setStep ] = useState( () => startStep( steps, progress ) );
	const [ done, setDone ] = useState< StepKey[] >( () =>
		( progress.done ?? [] ).filter( ( key ) => steps.includes( key ) )
	);
	const current = steps[ step ];
	const last = steps.length - 1;

	
	const [ server, setServer ] = useState< Tokens >( config.tokens );
	const [ tokens, setTokens ] = useState< Tokens >( () =>
		withCoreFonts( config.tokens )
	);
	const dirty = JSON.stringify( tokens ) !== JSON.stringify( server );

	const [ sections, setSections ] = useState< RenderResult | null >( null );
	const [ templates, setTemplates ] = useState<
		Record< string, RenderResult | null >
	>( {} );
	const choices = [ ...config.pages, null ];
	const [ choice, setChoice ] = useState< string >( () =>
		progress.page?.template !== undefined &&
		choices.some(
			( page ) => ( page?.name ?? '' ) === progress.page?.template
		)
			? progress.page.template
			: ( config.pages[ 0 ]?.name ?? '' )
	);
	const template = config.pages.find( ( p ) => p.name === choice ) ?? null;
	const [ title, setTitle ] = useState(
		() => progress.page?.title ?? template?.title ?? ''
	);
	const [ layout, setLayout ] = useState(
		() => progress.page?.layout ?? 'blubiq-full-width'
	);
	const [ front, setFront ] = useState(
		() => progress.page?.front ?? ! config.hasFrontPage
	);
	const [ seoDone, setSeoDone ] = useState( !! progress.seo );
	const [ seoOpen, setSeoOpen ] = useState( false );
	
	const [ seoClosing, setSeoClosing ] = useState( false );
	
	const [ securityOn, setSecurityOn ] = useState(
		!! config.security?.active
	);
	const [ securityBusy, setSecurityBusy ] = useState( false );
	
	const [ cacheOn, setCacheOn ] = useState( !! config.cache?.active );
	const [ cacheBusy, setCacheBusy ] = useState( false );
	
	const cloud = cloudSwitchState( config.libraryCloud );
	const [ cloudOn, setCloudOn ] = useState( cloud.checked );
	const [ cloudBusy, setCloudBusy ] = useState( false );
	const [ busy, setBusy ] = useState( false );
	const [ moving, setMoving ] = useState( false );
	const [ migrating, setMigrating ] = useState( false );
	
	const [ forward, setForward ] = useState( true );
	const [ error, setError ] = useState< string | null >( null );
	
	const [ faces, setFaces ] = useState( '' );
	const [ toast, showToast, closeToast ] = useToast();

	useEffect( () => {
		renderSections( api, PREVIEW )
			.then( setSections )
			.catch( () => setSections( null ) );
	}, [ api ] );

	
	useEffect( () => {
		window.scrollTo?.( { top: 0, behavior: 'smooth' } );
	}, [ step ] );

	
	useEffect( () => {
		if ( current !== 'page' || ! template || template.name in templates ) {
			return;
		}
		renderSections( api, template.sections )
			.then( ( result ) =>
				setTemplates( ( all ) => ( {
					...all,
					[ template.name ]: result,
				} ) )
			)
			.catch( () =>
				setTemplates( ( all ) => ( {
					...all,
					[ template.name ]: null,
				} ) )
			);
	}, [ api, current, template, templates ] );

	
	useEffect( () => {
		for ( const font of Object.values(
			(
				config.tokens.typography as unknown as {
					fonts: Record< string, FontToken >;
				}
			 ).fonts
		) ) {
			if ( font.source === 'google' ) {
				installGoogleFont( font.family )
					.then( () => setFaces( googleFaces() ) )
					.catch( () => {} );
			}
		}
	}, [ config.tokens ] );

	const css = tokensToCss( tokens as unknown as CssTokens ) + faces;
	
	const pageShown = template ? templates[ template.name ] : null;
	const shown = current === 'page' ? pageShown : sections;
	const html = useMemo(
		() =>
			shown
				? previewHtml( shown, css, config.cssUrl, {
						fontsUrl: config.fontsUrl,
					} )
				: null,
		[ shown, css, config ]
	);
	
	const [ loadedHtml, setLoadedHtml ] = useState< string | null >( null );
	const frameLoading = !! html && loadedHtml !== html;

	const bundled = config.fonts.map( ( font ): FontChoice => ( {
		family: font.family,
		category: font.category as FontCategory,
		source: 'local',
	} ) );
	const choiceIndex = Math.max(
		0,
		choices.findIndex( ( page ) => ( page?.name ?? '' ) === choice )
	);
	const pick = ( page: PageTemplate | null ) => {
		setChoice( page?.name ?? '' );
		setTitle( page?.title ?? __( 'New page', 'blubiq' ) );
	};
	const page = { template: choice, title, layout, front };
	const reachable = reachableSteps( steps, done );

	



	const goTo = async ( target: number, complete = false ) => {
		if ( moving || target === step ) {
			return;
		}
		setMoving( true );
		setForward( target > step );
		setError( null );
		try {
			if ( dirty ) {
				await api.saveTokens( tokens );
				setServer( tokens );
			}
			const nextDone = complete ? withDone( steps, done, current ) : done;
			setDone( nextDone );
			setStep( target );
			void saveProgress( {
				...progress,
				step: steps[ target ],
				done: nextDone,
				seo: seoDone,
				page,
			} ).catch( () => {} );
		} catch ( e ) {
			setError( errorText( e ) );
		} finally {
			setMoving( false );
		}
	};

	const create = async () => {
		
		const tab = window.open( '', '_blank' );
		if ( tab ) {
			tab.document.title = 'blubiq';
			tab.document.body.textContent = __(
				'Creating the page…',
				'blubiq'
			);
		}
		setBusy( true );
		setError( null );
		try {
			const id = await finish( api, dirty ? tokens : null, {
				title: title.trim() || __( 'New page', 'blubiq' ),
				template,
				layout,
				front,
			} );
			await saveProgress( {
				step: 'page',
				done: steps,
				seo: seoDone,
				finished: true,
				page,
			} ).catch( () => {} );
			const url = config.editorUrl + id;
			if ( tab && ! tab.closed ) {
				tab.location.href = url;
				
				window.location.href = config.doneUrl;
			} else {
				window.location.href = url;
			}
		} catch ( e ) {
			tab?.close();
			setError( errorText( e ) );
			setBusy( false );
		}
	};

	
	
	const [ skipping, setSkipping ] = useState( false );
	const skip = async () => {
		setSkipping( true );
		if ( ! config.skipUrl ) {
			await markDone().catch( () => {} );
		}
		window.location.href = config.skipUrl ?? config.doneUrl;
	};
	
	const migrate = async ( url: string ) => {
		setMigrating( true );
		await markDone().catch( () => {} );
		window.location.href = url;
	};

	const seoFinished = () => {
		setSeoOpen( false );
		setSeoClosing( true );
		void saveProgress( {
			...progress,
			step: current,
			done,
			seo: true,
			page,
		} )
			.catch( () => {} )
			.finally( () =>
				window.setTimeout( () => {
					setSeoDone( true );
					setSeoClosing( false );
				}, 700 )
			);
	};

	const enableSecurity = () => {
		setSecurityBusy( true );
		setError( null );
		enableRemoteChecks()
			.then( () => setSecurityOn( true ) )
			.catch( () =>
				setError(
					__(
						'I couldn’t turn on the checks. Try again, or turn them on from bqMagic › Security.',
						'blubiq'
					)
				)
			)
			.finally( () => setSecurityBusy( false ) );
	};

	const enableCache = () => {
		setCacheBusy( true );
		setError( null );
		startPageCache()
			.then( ( active ) => {
				if ( ! active ) {
					throw new Error( 'cache' );
				}
				setCacheOn( true );
			} )
			.catch( () =>
				setError(
					__(
						'I couldn’t turn on the cache. Try again, or turn it on from bqMagic › bqCache.',
						'blubiq'
					)
				)
			)
			.finally( () => setCacheBusy( false ) );
	};

	const switchCloud = ( on: boolean ) => {
		if ( ! api.setLibraryConsent ) {
			return;
		}
		setCloudBusy( true );
		setCloudOn( on );
		api.setLibraryConsent( on )
			.then( ( result ) => {
				if ( ! result.ok ) {
					throw new Error(
						result.error ||
							__(
								'I couldn’t change the cloud library: try again.',
								'blubiq'
							)
					);
				}
				setCloudOn( result.status.consent );
			} )
			.catch( ( e ) => {
				setCloudOn( ! on );
				showToast( errorText( e ), 'error' );
			} )
			.finally( () => setCloudBusy( false ) );
	};

	
	let nextLabel: string = __( 'Next', 'blubiq' );
	if ( current === 'seo' && ! seoDone ) {
		nextLabel = __( 'Continue without SEO', 'blubiq' );
	} else if (
		( current === 'security' && ! securityOn ) ||
		( current === 'cache' && ! cacheOn )
	) {
		nextLabel = __( 'Not now', 'blubiq' );
	}

	const fontInstalled = ( family: string ) =>
		showToast(
			sprintf(
				/* translators: %s: Font name. */
				__( '%s imported to the site.', 'blubiq' ),
				family
			)
		);

	
	if ( seoOnly && config.seo ) {
		const back = config.seoUrl ?? config.doneUrl;
		return (
			<div className="zz-onboarding zz-onboarding--seo">
				<div className="zz-onboarding__body">
					<section className="zz-onboarding__panel">
						<SeoWizard
							seo={ config.seo }
							progress={ config.seoWizard }
							networks={ config.seoNetworks }
							onClose={ () => {
								window.location.href = back;
							} }
							onDone={ () => {
								window.location.href = `${ back }&blubiq-seo=saved`;
							} }
						/>
					</section>
				</div>
			</div>
		);
	}

	return (
		<div className="zz-onboarding">
			<PageHeadTools>
				<Button
					variant="link"
					onClick={ () => void skip() }
					isBusy={ skipping }
					disabled={ skipping }
					accessibleWhenDisabled
				>
					{ skipping && __( 'Opening the overview…', 'blubiq' ) }
					{ ! skipping &&
						( progress.finished
							? __( 'Back to the overview', 'blubiq' )
							: __( 'Skip the setup', 'blubiq' ) ) }
				</Button>
			</PageHeadTools>

			{ progress.finished && (
				<Notice
					status="warning"
					isDismissible={ false }
					className="zz-onboarding__redo"
				>
					{ __(
						'You are redoing the procedure: you will find your choices from last time. What you save changes the site’s global settings and applies right away to all pages.',
						'blubiq'
					) }
				</Notice>
			) }

			{ config.elementor && ! progress.finished && (
				<div className="zz-onboarding__elementor">
					<p>
						<strong>
							{ sprintf(
								/* translators: %d: Number of pages. */
								_n(
									'The site has %d page made with Elementor.',
									'The site has %d pages made with Elementor.',
									config.elementor.pages,
									'blubiq'
								),
								config.elementor.pages
							) }
						</strong>{ ' ' }
						{ __(
							'blubiq converts them to drafts with the Kit’s colors and fonts: the original stays on the site until you replace it.',
							'blubiq'
						) }
					</p>
					<Button
						variant="primary"
						isBusy={ migrating }
						disabled={ migrating }
						onClick={ () =>
							void migrate( config.elementor?.url ?? '' )
						}
					>
						{ __( 'Convert from Elementor', 'blubiq' ) }
					</Button>
				</div>
			) }

			<nav aria-label={ __( 'Steps', 'blubiq' ) }>
				<ol className="zz-onboarding__steps">
					{ steps.map( ( key, i ) => {
						const isCurrent = i === step;
						const isDone = done.includes( key );
						const canOpen =
							! isCurrent && reachable.includes( key );
						const content = (
							<>
								<span className="zz-onboarding__step-number">
									{ isDone && ! isCurrent ? (
										<Icon name="check" size={ 14 } />
									) : (
										i + 1
									) }
								</span>
								{ stepLabel( key ) }
								{ isDone && (
									<span className="screen-reader-text">
										{ __( '(completed)', 'blubiq' ) }
									</span>
								) }
							</>
						);
						return (
							<li
								key={ key }
								className={ [
									isCurrent && 'is-current',
									isDone && 'is-done',
									canOpen && 'is-reachable',
								]
									.filter( Boolean )
									.join( ' ' ) }
								aria-current={ isCurrent ? 'step' : undefined }
							>
								{ canOpen ? (
									<button
										type="button"
										className="zz-onboarding__step-button"
										disabled={ moving || busy }
										onClick={ () => void goTo( i ) }
									>
										{ content }
									</button>
								) : (
									<span className="zz-onboarding__step-label">
										{ content }
									</span>
								) }
							</li>
						);
					} ) }
				</ol>
			</nav>

			<div className="zz-onboarding__body">
				<section className="zz-onboarding__panel" key={ current }>
					{ error && (
						<Notice status="error" isDismissible={ false }>
							{ error }
						</Notice>
					) }

					{ current === 'style' && (
						<>
							<h2>{ __( 'Choose a style', 'blubiq' ) }</h2>
							<p className="zz-onboarding__help">
								{ __(
									'A kit decides the colors, fonts, corners and shadows of the whole site: four colors (primary, secondary, text and accent) and four fonts (headings, subheadings, text and accent) that you change in the next step.',
									'blubiq'
								) }
							</p>
							{ ! config.kits.some( ( kit ) =>
								usesKit( withCoreFonts( server ), kit.tokens )
							) && (
								<p className="zz-onboarding__custom">
									<Icon name="sliders" size={ 16 } />
									{ usesKit( tokens, withCoreFonts( server ) )
										? __(
												'The site has a custom style (colors and fonts changed or added): you will find it in the next step. Choosing a kit brings back its values, and the added colors and fonts are removed.',
												'blubiq'
											)
										: __(
												'You chose a kit instead of the site’s custom style: save it with Next.',
												'blubiq'
											) }
								</p>
							) }
							<div className="zz-kits">
								{ config.kits.map( ( kit ) => (
									<KitCard
										key={ kit.name }
										kit={ kit }
										selected={ usesKit(
											tokens,
											kit.tokens
										) }
										current={ usesKit(
											withCoreFonts( server ),
											kit.tokens
										) }
										onSelect={ () =>
											setTokens(
												withKit( tokens, kit.tokens )
											)
										}
									/>
								) ) }
							</div>
							{ cloud.show && (
								<CloudRow
									locked={ cloud.locked }
									checked={ cloudOn }
									busy={ cloudBusy }
									onChange={ switchCloud }
								/>
							) }
						</>
					) }

					{ current === 'colors' && (
						<>
							<h2>{ __( 'Colors and fonts', 'blubiq' ) }</h2>
							<p className="zz-onboarding__help">
								{ __(
									'These are the site’s global colors and fonts: you will find them in the editor (Design panel) and in every section. The primary color goes on buttons and links; the text on top becomes white or dark, whichever is more readable.',
									'blubiq'
								) }
							</p>
							<StyleEditor
								tokens={ tokens }
								onChange={ ( next ) => {
									setFaces( googleFaces() );
									setTokens( next );
								} }
								bundled={ bundled }
								onFontInstalled={ fontInstalled }
							/>
						</>
					) }

					{ current === 'seo' && config.seo && (
						<>
							<h2>{ __( 'The site on Google', 'blubiq' ) }</h2>
							<p className="zz-onboarding__help">
								{ config.seo.mode === 'guest'
									? sprintf(
											/* translators: %s: SEO plugin name, e.g. Yoast SEO. */
											__(
												'SEO is managed by %s: business name, logo and social profiles are set in the plugin.',
												'blubiq'
											),
											config.seo.pluginName
										)
									: __(
											'A six-step procedure: who is behind the site, contacts, how it appears in results and on social networks, what search engines with AI read, and the Search Console verification. Each step is saved.',
											'blubiq'
										) }
							</p>
							{ config.seo.mode !== 'guest' && (
								<ul className="zz-onboarding__seo-list">
									{ [
										__(
											'Structured data for Google and for AI',
											'blubiq'
										),
										__(
											'Social previews and titles in results',
											'blubiq'
										),
										__(
											'Sitemap, llms.txt and IndexNow',
											'blubiq'
										),
									].map( ( item ) => (
										<li key={ item }>
											<Icon name="check" size={ 14 } />
											{ item }
										</li>
									) ) }
								</ul>
							) }
							<div className="zz-onboarding__seo-action">
								{   }
								<Button
									variant="primary"
									className={ `zz-onboarding__seo-button${
										seoDone ? ' is-complete' : ''
									}` }
									isBusy={ seoClosing }
									disabled={ seoClosing }
									accessibleWhenDisabled
									onClick={ () => setSeoOpen( true ) }
								>
									<span
										className="zz-onboarding__seo-text"
										key={ seoDone ? 'done' : 'todo' }
									>
										{ seoDone ? (
											<>
												<Icon
													name="check"
													size={ 16 }
												/>
												{ _x(
													'Completed',
													'feminine, lesson or onboarding step',
													'blubiq'
												) }
											</>
										) : (
											<>
												<Icon name="wand" size={ 16 } />
												{ __(
													'Setup wizard',
													'blubiq'
												) }
											</>
										) }
									</span>
								</Button>
								{ seoDone && (
									<span className="zz-onboarding__seo-hint">
										{ __(
											'Done. You can reopen it with one click to change something.',
											'blubiq'
										) }
									</span>
								) }
							</div>
							{ seoOpen && (
								<Modal
									title={ __( 'SEO setup wizard', 'blubiq' ) }
									className="zz-seo-wizard-modal"
									onRequestClose={ () => setSeoOpen( false ) }
									shouldCloseOnClickOutside={ false }
									size="large"
								>
									<SeoWizard
										seo={ config.seo }
										progress={ config.seoWizard }
										networks={ config.seoNetworks }
										onClose={ () => setSeoOpen( false ) }
										onDone={ seoFinished }
									/>
								</Modal>
							) }
						</>
					) }

					{ current === 'security' && (
						<>
							<h2>{ __( 'Site security', 'blubiq' ) }</h2>
							<p className="zz-onboarding__help">
								{ __(
									'Login protection, firewall and two-step verification are already active. Four more checks ask external services, so they start only if you turn them on. You can turn them off whenever you want from bqMagic › Security and from Comments and Antispam.',
									'blubiq'
								) }
							</p>
							<ul className="zz-onboarding__seo-list">
								{ [
									__(
										'Known vulnerabilities of WordPress, plugins and themes: only names and versions sent to wpvulnerability.net, NVD and CISA',
										'blubiq'
									),
									__(
										'Leaked passwords: only the start of the password’s fingerprint is sent to Have I Been Pwned, the password never leaves the site',
										'blubiq'
									),
									__(
										'blubiq security lists: updated firewall rules and IPs that attack several sites, in exchange for the unreadable fingerprints of the IPs you block; with the site connected to blubiq',
										'blubiq'
									),
									__(
										'blubiq shared antispam: recognizes spam already seen by other sites, with only unreadable fingerprints of IPs, emails and links; works with the site connected to blubiq',
										'blubiq'
									),
								].map( ( item ) => (
									<li key={ item }>
										<Icon name="check" size={ 14 } />
										{ item }
									</li>
								) ) }
							</ul>
							<div className="zz-onboarding__seo-action">
								<Button
									variant="primary"
									className={ `zz-onboarding__seo-button${
										securityOn ? ' is-complete' : ''
									}` }
									isBusy={ securityBusy }
									disabled={ securityBusy || securityOn }
									accessibleWhenDisabled
									onClick={ enableSecurity }
								>
									<span
										className="zz-onboarding__seo-text"
										key={ securityOn ? 'done' : 'todo' }
									>
										{ securityOn ? (
											<>
												<Icon
													name="check"
													size={ 16 }
												/>
												{ __(
													'Active checks',
													'blubiq'
												) }
											</>
										) : (
											<>
												<Icon
													name="shield"
													size={ 16 }
												/>
												{ __(
													'Turn on the security checks',
													'blubiq'
												) }
											</>
										) }
									</span>
								</Button>
								<span className="zz-onboarding__seo-hint">
									{ securityOn
										? __(
												'Done. Alerts arrive in the dashboard and by email.',
												'blubiq'
											)
										: __(
												'With “Not now” they stay off: we will remind you in the Overview and on the Security page.',
												'blubiq'
											) }
								</span>
							</div>
						</>
					) }

					{ current === 'cache' && (
						<>
							<h2>{ __( 'Site speed', 'blubiq' ) }</h2>
							<p className="zz-onboarding__help">
								{ __(
									'The page cache saves a ready copy of every page and serves it to visitors without building it again each time. To start it writes the advanced-cache.php file and the WP_CACHE line in wp-config.php, so we only turn it on if you choose to. Turn it off any time from bqMagic › bqCache.',
									'blubiq'
								) }
							</p>
							<ul className="zz-onboarding__seo-list">
								{ [
									__(
										'Ready pages for visitors, cleared automatically when you change something',
										'blubiq'
									),
									__(
										'Never for logged-in users: administrators and customers always see the up-to-date page',
										'blubiq'
									),
									__(
										'WordPress emojis are not loaded: one script less on every page',
										'blubiq'
									),
								].map( ( item ) => (
									<li key={ item }>
										<Icon name="check" size={ 14 } />
										{ item }
									</li>
								) ) }
							</ul>
							<div className="zz-onboarding__seo-action">
								<Button
									variant="primary"
									className={ `zz-onboarding__seo-button${
										cacheOn ? ' is-complete' : ''
									}` }
									isBusy={ cacheBusy }
									disabled={ cacheBusy || cacheOn }
									accessibleWhenDisabled
									onClick={ enableCache }
								>
									<span
										className="zz-onboarding__seo-text"
										key={ cacheOn ? 'done' : 'todo' }
									>
										{ cacheOn ? (
											<>
												<Icon
													name="check"
													size={ 16 }
												/>
												{ _x(
													'Cache on',
													'onboarding status',
													'blubiq'
												) }
											</>
										) : (
											<>
												<Icon
													name="gauge"
													size={ 16 }
												/>
												{ __(
													'Turn on page cache',
													'blubiq'
												) }
											</>
										) }
									</span>
								</Button>
								<span className="zz-onboarding__seo-hint">
									{ cacheOn
										? __(
												'Done. Pages are cleared automatically when you edit them.',
												'blubiq'
											)
										: __(
												'With “Not now” it stays off: turn it on from bqMagic › bqCache.',
												'blubiq'
											) }
								</span>
							</div>
						</>
					) }

					{ current === 'page' && (
						<>
							<h2>{ __( 'Create the first page', 'blubiq' ) }</h2>
							<p className="zz-onboarding__help">
								{ __(
									'Start from a template with sample texts and images: you replace them in the editor. On the right you see it with the site’s style.',
									'blubiq'
								) }
							</p>
							<div
								className="zz-onboarding__pages"
								role="radiogroup"
								aria-label={ _x(
									'Page template',
									'onboarding sentence, with article',
									'blubiq'
								) }
							>
								{ choices.map( ( item, index ) => {
									const value = item?.name ?? '';
									const checked = choice === value;
									return (
										<button
											key={ value || 'blank' }
											type="button"
											role="radio"
											aria-checked={ checked }
											tabIndex={
												index === choiceIndex ? 0 : -1
											}
											className={ `zz-onboarding__page${
												checked ? ' is-selected' : ''
											}` }
											onClick={ () => pick( item ) }
											onKeyDown={ ( event ) =>
												radioKeyDown(
													event,
													index,
													choices.length,
													( next ) =>
														pick( choices[ next ] )
												)
											}
										>
											{ item ? (
												<PageThumb
													page={ item }
													base={ config.libraryUrl }
													thumbs={ config.thumbsUrl }
												/>
											) : (
												<span className="zz-onboarding__thumb is-blank">
													<Icon name="plus" />
												</span>
											) }
											<strong>
												{ item?.title ??
													__(
														'Blank page',
														'blubiq'
													) }
											</strong>
											<span>
												{ item
													? sprintf(
															/* translators: %d: Number of sections. */
															_n(
																'%d section',
																'%d sections',
																item.sections
																	.length,
																'blubiq'
															),
															item.sections.length
														)
													: __(
															'Start from scratch',
															'blubiq'
														) }
											</span>
										</button>
									);
								} ) }
							</div>
							<TextControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={ __( 'Page title', 'blubiq' ) }
								value={ title }
								onChange={ setTitle }
							/>
							<Select
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={ _x(
									'Layout',
									'page layout field',
									'blubiq'
								) }
								value={ layout }
								options={ LAYOUTS() }
								onChange={ setLayout }
							/>
							<CheckboxControl
								__nextHasNoMarginBottom
								label={ __(
									'Becomes the homepage when you publish it',
									'blubiq'
								) }
								help={
									config.hasFrontPage
										? __(
												'The site already has a homepage: it will be replaced.',
												'blubiq'
											)
										: undefined
								}
								checked={ front }
								onChange={ setFront }
							/>
						</>
					) }

					<footer className="zz-onboarding__actions">
						{   }
						<span
							className="zz-onboarding__loading"
							role="status"
							aria-live="polite"
						>
							{ ( moving || busy ) && (
								<>
									{ busy &&
										__( 'Creating the page…', 'blubiq' ) }
									{ ! busy &&
										( forward
											? __(
													'Saving and moving on…',
													'blubiq'
												)
											: __(
													'Saving and going back…',
													'blubiq'
												) ) }
								</>
							) }
						</span>
						{ step > 0 && (
							<Button
								variant="tertiary"
								icon={ <Icon name="arrow-left" size={ 16 } /> }
								isBusy={ moving && ! forward }
								disabled={ busy || moving }
								onClick={ () => void goTo( step - 1 ) }
							>
								{ __( 'Back', 'blubiq' ) }
							</Button>
						) }
						{ step < last ? (
							<Button
								variant="primary"
								isBusy={ moving && forward }
								disabled={ moving }
								onClick={ () => void goTo( step + 1, true ) }
							>
								{ nextLabel }
								<Icon name="arrow-right" size={ 16 } />
							</Button>
						) : (
							<Button
								variant="primary"
								isBusy={ busy }
								disabled={ busy }
								onClick={ () => void create() }
							>
								{ __(
									'Create the page and open the editor',
									'blubiq'
								) }
								<Icon name="external" size={ 16 } />
							</Button>
						) }
					</footer>
				</section>

				<div className="zz-onboarding__preview" aria-hidden="true">
					<p className="zz-onboarding__preview-label">
						<Icon name="eye" size={ 15 } />
						{ current === 'page'
							? sprintf(
									/* translators: %s: Page template name. */
									__( 'Preview: %s', 'blubiq' ),
									template?.title ??
										__( 'Blank page', 'blubiq' )
								)
							: __( 'Live preview', 'blubiq' ) }
					</p>
					<div className="zz-onboarding__preview-frame">
						{ current === 'page' && ! template && (
							<div className="zz-onboarding__preview-blank">
								<Icon name="plus" size={ 28 } />
								<p>
									{ __(
										'Blank page: you build it in the editor with the library’s sections and widgets.',
										'blubiq'
									) }
								</p>
							</div>
						) }
						{ html && ( current !== 'page' || template ) && (
							<iframe
								title={ __( 'Style preview', 'blubiq' ) }
								srcDoc={ html }
								tabIndex={ -1 }
								onLoad={ () => setLoadedHtml( html ) }
							/>
						) }
						{ html &&
							frameLoading &&
							( current !== 'page' || template ) && (
								<div className="zz-onboarding__preview-loading">
									<LoadingPill
										inline
										label={ __(
											'Updating the preview…',
											'blubiq'
										) }
									/>
								</div>
							) }
						{ ! html && ( current !== 'page' || template ) && (
							<Skeleton
								shape="panel"
								count={ 6 }
								label={ __(
									'Preparing the preview…',
									'blubiq'
								) }
							/>
						) }
					</div>
				</div>
			</div>
			<Toast toast={ toast } onClose={ closeToast } />
		</div>
	);
}

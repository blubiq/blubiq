














import { useState } from 'react';
import { __, _n, sprintf } from '../i18n';
import { Button, CheckboxControl, Notice } from '@wordpress/components';
import { Icon } from '../ui/Icon';
import { Select } from '../ui/Select';
import { errorMessage, privacyApi } from './api';
import { BannerEditor, errorView } from './BannerView';
import type { PreviewView } from './BannerPreview';
import { CheckBadgeButton, CheckModal } from './CheckModal';
import { ReaderModal } from './DocumentsView';
import { DocPagePicker } from './DocPagePicker';
import { categoryLabel, footerMenu } from './format';
import {
	AccessibilityBasics,
	AiFields,
	HostingFields,
	LawsFields,
	OwnerFields,
	ProcessingFields,
	processingOn,
} from './forms';
import { PIcon } from './icons';
import { PrefillModal } from './PrefillModal';
import { ScanCard } from './ScanCard';
import { useScan } from './useScan';
import {
	clearChanged,
	focusFirstError,
	serverErrors,
	validateSettings,
	type FieldErrors,
} from './validate';
import type { View, ViewProps } from './PrivacyApp';
import type {
	BannerSettings,
	Check,
	LegalDocument,
	PrefillItem,
	PrivacyState,
	Settings,
} from './types';

export type Step = 'owner' | 'site' | 'scan' | 'banner' | 'documents' | 'done';

export const STEPS: Step[] = [
	'owner',
	'site',
	'scan',
	'banner',
	'documents',
	'done',
];

const stepLabel = ( step: Step ): string =>
	( {
		owner: __( 'Who you are', 'blubiq' ),
		site: __( 'What the site does', 'blubiq' ),
		scan: __( 'Scan', 'blubiq' ),
		banner: __( 'Banner', 'blubiq' ),
		documents: __( 'Documents', 'blubiq' ),
		done: __( 'Done', 'blubiq' ),
	} )[ step ];

 
const stepAside = ( step: Step ): { title: string; text: string } =>
	( {
		owner: {
			title: __( 'Why we need this data', 'blubiq' ),
			text: __(
				'The privacy policy must say who the data controller is and how to contact them (art. 13 GDPR); the legal notice shows the business details (art. 7 D.Lgs. 70/2003), and the VAT number goes on the homepage (art. 35 DPR 633/1972). If the site also targets people in Switzerland or the United Kingdom, turn on their laws at the bottom of the step: the documents add the authorities, rights and transfers of those countries.',
				'blubiq'
			),
		},
		site: {
			title: __( 'One processing activity, one purpose', 'blubiq' ),
			text: __(
				'For everything the site does with data, the privacy policy states the purpose, legal basis and duration. “Auto” uses what the builder can see: forms, newsletter, shop, comments. The hosting provider processes all the site’s data and is a data processor (art. 28 GDPR). Chats and content created with AI must be disclosed (AI Act, art. 50); if you sell online, you must state how accessible the service is (D.Lgs. 82/2022).',
				'blubiq'
			),
		},
		scan: {
			title: __( 'What the scan finds', 'blubiq' ),
			text: __(
				'Scripts from external services, cookies and local storage on the main pages, including those loaded by Tag Manager or other plugins. It recognizes hundreds of services and over 2,000 cookies: confirm only the ones the site really uses.',
				'blubiq'
			),
		},
		banner: {
			title: '',
			text: '',
		},
		documents: {
			title: __( 'One document at a time', 'blubiq' ),
			text: __(
				'Open the preview to read the text generated from your data, then create the page: it is published right away and updates itself when the data or services change, with the date of the last update. If you already have a page, connect it. The footer needs links to the policies, to “Cookie preferences” and, if you sell online, to “Withdraw from the contract here” (art. 54-bis Consumer Code).',
				'blubiq'
			),
		},
		done: {
			title: __( 'Worth checking now and then', 'blubiq' ),
			text: __(
				'Tap a label to see what is wrong or why it is fine. Run the scan again when you add plugins, tracking codes or embedded content. The documents are templates: for health data, minors or regulated activities, have a lawyer review them.',
				'blubiq'
			),
		},
	} )[ step ];

 
const checkStep = ( tab: string ): Step | null =>
	(
		( {
			owner: 'owner',
			settings: 'site',
			accessibility: 'site',
			services: 'scan',
			banner: 'banner',
			documents: 'documents',
		} ) as Record< string, Step >
	 )[ tab ] ?? null;

 
const checkTab = ( tab: string ): View =>
	(
		( {
			shop: 'settings',
			overview: 'overview',
			consents: 'consents',
			requests: 'requests',
		} ) as Record< string, View >
	 )[ tab ] ?? 'overview';

type OwnerGroups = Pick<
	Settings,
	| 'owner'
	| 'dpo'
	| 'representative'
	| 'laws'
	| 'chRepresentative'
	| 'ukRepresentative'
>;
type SiteGroups = Pick<
	Settings,
	'processing' | 'hosting' | 'ai' | 'accessibility'
>;

const pickOwner = ( settings: Settings ): OwnerGroups => ( {
	owner: settings.owner,
	dpo: settings.dpo,
	representative: settings.representative,
	laws: settings.laws,
	chRepresentative: settings.chRepresentative,
	ukRepresentative: settings.ukRepresentative,
} );

const pickSite = ( settings: Settings ): SiteGroups => ( {
	processing: settings.processing,
	hosting: settings.hosting,
	ai: settings.ai,
	accessibility: settings.accessibility,
} );

const same = ( a: unknown, b: unknown ) =>
	JSON.stringify( a ) === JSON.stringify( b );

 
export function resumeFrom( state: PrivacyState ): {
	step: Step;
	completed: Step[];
} {
	const saved = state.progress ?? { step: '', completed: [], closed: false };
	let completed = saved.completed.filter( ( item ): item is Step =>
		( STEPS as string[] ).includes( item )
	);
	
	if ( state.wizard && ! completed.length ) {
		completed = [ ...STEPS ];
	}
	const step = ( STEPS as string[] ).includes( saved.step )
		? ( saved.step as Step )
		: ( STEPS.find( ( item ) => ! completed.includes( item ) ) ?? 'owner' );
	return { step, completed };
}

export function Wizard( {
	config,
	state,
	setState,
	notify,
	onClose,
}: ViewProps & { onClose: ( view?: View ) => void } ) {
	const [ resume ] = useState( () => resumeFrom( state ) );
	const [ step, setStep ] = useState< Step >( resume.step );
	const [ completed, setCompleted ] = useState< Step[] >( resume.completed );
	const [ busy, setBusy ] = useState( false );
	
	const [ going, setGoing ] = useState( false );
	const [ prefilling, setPrefilling ] = useState( false );
	const [ prefilled, setPrefilled ] = useState< PrefillItem[] | null >(
		null
	);
	const [ error, setError ] = useState( '' );
	const [ errors, setErrors ] = useState< FieldErrors >( {} );
	const [ owner, setOwner ] = useState< OwnerGroups >( () =>
		pickOwner( state.settings )
	);
	const [ site, setSite ] = useState< SiteGroups >( () =>
		pickSite( state.settings )
	);
	const [ chosen, setChosen ] = useState< string[] | null >( null );
	const [ banner, setBanner ] = useState< BannerSettings >(
		state.settings.banner
	);
	
	const [ bannerView, setBannerView ] = useState< PreviewView >( 'banner' );
	const [ menu, setMenu ] = useState( () => footerMenu( config.menus ) );
	const [ reading, setReading ] = useState< {
		doc: LegalDocument;
		created: boolean;
	} | null >( null );
	const [ docBusy, setDocBusy ] = useState( '' );
	const [ docErrors, setDocErrors ] = useState< Record< string, string > >(
		{}
	);
	const [ linking, setLinking ] = useState( '' );
	const [ check, setCheck ] = useState< Check | null >( null );
	const { progress, start } = useScan( setState );
	const index = STEPS.indexOf( step );
	const lastScan = [ state.scan.at, state.scan.browserAt ].sort().pop() ?? '';
	const suggested = state.suggested;
	const selected = chosen ?? suggested.map( ( service ) => service.id );
	const consentServices = state.services.filter(
		( service ) => service.category !== 'necessary'
	);
	const docs = state.documents.filter(
		( doc ) => doc.available && doc.public
	);
	const missingDocs = docs.filter( ( doc ) => ! doc.url );
	const frontier = STEPS.find( ( item ) => ! completed.includes( item ) );
	const otherCmp = state.checks.some( ( item ) => item.id === 'other-cmp' );
	const chat = processingOn( site.processing, state.detected, 'aiChat' );
	const aiContent = processingOn(
		site.processing,
		state.detected,
		'aiContent'
	);

	 
	const remember = ( body: {
		step?: Step;
		completed?: Step[];
		closed?: boolean;
	} ) =>
		privacyApi
			.wizard( body )
			.then( ( result ) =>
				setState( ( prev ) => ( {
					...prev,
					progress: result.progress,
					wizard: result.done,
				} ) )
			)
			.catch( () => {} );

	 
	const dirty = ( current: Step ): boolean => {
		switch ( current ) {
			case 'owner':
				return ! same( owner, pickOwner( state.settings ) );
			case 'site':
				return ! same( site, pickSite( state.settings ) );
			case 'banner':
				return ! same( banner, state.settings.banner );
			case 'scan':
				return chosen !== null;
			default:
				return false;
		}
	};

	 
	const showErrors = ( found: FieldErrors ) => {
		setErrors( found );
		if ( step === 'banner' ) {
			setBannerView( errorView( found ) ?? bannerView );
		}
		setError(
			sprintf(
				/* translators: %d: Fields to fix. */
				_n(
					'Check the field marked in red: %d to fix.',
					'Check the fields marked in red: %d to fix.',
					Object.keys( found ).length,
					'blubiq'
				),
				Object.keys( found ).length
			)
		);
		focusFirstError();
	};

	 
	const saveGroups = async (
		groups: Partial< Settings >,
		current: Step
	): Promise< boolean > => {
		try {
			setState( await privacyApi.save( groups, current ) );
			return true;
		} catch ( e ) {
			const found = serverErrors( e );
			if ( Object.keys( found ).length ) {
				showErrors( found );
			} else {
				setError(
					errorMessage(
						e,
						__( 'Something went wrong: try again.', 'blubiq' )
					)
				);
			}
			return false;
		}
	};

	



	const commit = async (
		current: Step,
		leaving = false
	): Promise< boolean > => {
		setError( '' );
		switch ( current ) {
			case 'owner': {
				const found = validateSettings( owner, 'owner' );
				if ( Object.keys( found ).length ) {
					showErrors( found );
					return false;
				}
				return dirty( 'owner' ) || ! leaving
					? saveGroups( owner, 'owner' )
					: true;
			}
			case 'site': {
				const found = validateSettings( site, 'site', {
					detected: state.detected,
				} );
				if ( Object.keys( found ).length ) {
					showErrors( found );
					return false;
				}
				return dirty( 'site' ) || ! leaving
					? saveGroups( site, 'site' )
					: true;
			}
			case 'banner': {
				const found = validateSettings( { banner }, 'banner', {
					consentNeeded: state.consent.categories.length > 0,
					otherCmp,
				} );
				if ( Object.keys( found ).length ) {
					showErrors( found );
					return false;
				}
				return dirty( 'banner' ) || ! leaving
					? saveGroups( { banner }, 'banner' )
					: true;
			}
			case 'scan': {
				if ( ! dirty( 'scan' ) && leaving ) {
					return true;
				}
				try {
					if ( selected.length ) {
						await privacyApi.services( {
							action: 'use-many',
							services: selected,
						} );
					}
					for ( const service of suggested ) {
						if ( ! selected.includes( service.id ) ) {
							await privacyApi.services( {
								action: 'dismiss',
								service: service.id,
							} );
						}
					}
					const fresh = await privacyApi.state();
					setState( fresh );
					
					if (
						fresh.consent.categories.length &&
						! fresh.settings.banner.enabled
					) {
						setBanner( { ...banner, enabled: true } );
					}
					setChosen( null );
					return true;
				} catch ( e ) {
					setError(
						errorMessage(
							e,
							__( 'Services not saved: try again.', 'blubiq' )
						)
					);
					return false;
				}
			}
			case 'documents': {
				if ( leaving ) {
					return true;
				}
				if ( missingDocs.length ) {
					const found: Record< string, string > = {};
					for ( const doc of missingDocs ) {
						found[ doc.id ] = doc.pageId
							? __(
									'The page exists but is not published: publish it from the editor, then come back here.',
									'blubiq'
								)
							: __(
									'Create the page or connect a page you already have.',
									'blubiq'
								);
					}
					setDocErrors( found );
					setError(
						sprintf(
							/* translators: %s: Documents. */
							__(
								'Missing pages: %s. Every document the site needs must be published.',
								'blubiq'
							),
							missingDocs.map( ( doc ) => doc.title ).join( ', ' )
						)
					);
					focusFirstError();
					return false;
				}
				if ( menu ) {
					try {
						await privacyApi.menu( Number( menu ) );
					} catch ( e ) {
						setError(
							errorMessage(
								e,
								__( 'Links not added to the menu.', 'blubiq' )
							)
						);
						return false;
					}
				}
				setState( await privacyApi.state() );
				return true;
			}
			default:
				return true;
		}
	};

	 
	const open = ( target: Step, done: Step[] ) => {
		setStep( target );
		setErrors( {} );
		setDocErrors( {} );
		setError( '' );
		window.scrollTo( { top: 0 } );
		void remember( { step: target, completed: done } );
	};

	const next = async () => {
		setBusy( true );
		if ( step === 'done' ) {
			try {
				await privacyApi.wizard( { done: true } );
				notify( {
					status: 'success',
					text: __( 'Privacy and cookies configured.', 'blubiq' ),
				} );
				onClose();
			} catch ( e ) {
				setError(
					errorMessage(
						e,
						__( 'Something went wrong: try again.', 'blubiq' )
					)
				);
			}
			setBusy( false );
			return;
		}
		const ok = await commit( step );
		setBusy( false );
		if ( ok ) {
			const done = completed.includes( step )
				? completed
				: [ ...completed, step ];
			setCompleted( done );
			open( STEPS[ index + 1 ], done );
		}
	};

	 
	



	const keep = async ( current: Step ) => {
		let groups: Partial< Settings > | null = null;
		if ( current === 'owner' ) {
			groups = owner;
		} else if ( current === 'site' ) {
			groups = site;
		} else if ( current === 'banner' ) {
			groups = { banner };
		}
		if (
			! groups ||
			! dirty( current ) ||
			Object.keys( validateSettings( groups ) ).length
		) {
			return;
		}
		await privacyApi
			.save( groups )
			.then( setState )
			.catch( () => {} );
	};

	const goTo = async ( target: Step ) => {
		if ( target === step || busy ) {
			return;
		}
		setBusy( true );
		let ok = true;
		if ( STEPS.indexOf( target ) < index ) {
			await keep( step );
		} else {
			ok = await commit( step, true );
		}
		setBusy( false );
		if ( ok ) {
			open( target, completed );
		}
	};

	const exit = () => {
		void remember( { step, completed, closed: true } );
		onClose();
	};

	 
	const createDoc = async ( doc: LegalDocument, pageId?: number ) => {
		setDocBusy( doc.id );
		setError( '' );
		try {
			const result = await privacyApi.page(
				doc.id,
				pageId ? { pageId } : {}
			);
			setState( ( prev ) => ( {
				...prev,
				documents: result.documents,
			} ) );
			setDocErrors( ( prev ) => {
				const rest = { ...prev };
				delete rest[ doc.id ];
				return rest;
			} );
			setLinking( '' );
			const fresh =
				result.documents.find( ( item ) => item.id === doc.id ) ?? doc;
			setReading( { doc: fresh, created: true } );
		} catch ( e ) {
			setError(
				errorMessage(
					e,
					__( 'Page not created: try again.', 'blubiq' )
				)
			);
		}
		setDocBusy( '' );
	};

	const aside = stepAside( step );
	const footer = (
		<footer className="zz-onboarding__actions">
			{ index > 0 && (
				<Button
					variant="tertiary"
					icon={ <Icon name="arrow-left" size={ 16 } /> }
					isBusy={ going }
					disabled={ busy }
					onClick={ () => {
						setGoing( true );
						void goTo( STEPS[ index - 1 ] ).finally( () =>
							setGoing( false )
						);
					} }
				>
					{ __( 'Back', 'blubiq' ) }
				</Button>
			) }
			<Button
				variant="primary"
				isBusy={ busy && ! going }
				disabled={
					busy ||
					( step === 'scan' &&
						[ 'server', 'browser', 'saving' ].includes(
							progress.phase
						) )
				}
				onClick={ () => void next() }
			>
				{ step === 'done'
					? __( 'Go to the overview', 'blubiq' )
					: __( 'Save and continue', 'blubiq' ) }
				{ step !== 'done' && <Icon name="arrow-right" size={ 16 } /> }
			</Button>
		</footer>
	);
	const errorNotice = error && (
		<Notice
			status="error"
			isDismissible={ false }
			className="zz-pv-wizard__error"
		>
			{ error }
		</Notice>
	);
	const counts = { error: 0, warning: 0, info: 0, ok: 0 };
	for ( const item of state.checks ) {
		counts[ item.status ]++;
	}

	return (
		<div className="zz-onboarding zz-pv-wizard">
			<header className="zz-onboarding__head">
				<div>
					<p className="zz-onboarding__eyebrow">
						{ __( 'Setup wizard', 'blubiq' ) }
					</p>
					<h1>
						{ __(
							'bqLegal: privacy, cookies and site documents',
							'blubiq'
						) }
					</h1>
					<p className="zz-onboarding__intro">
						{ __(
							'Six steps to prepare the privacy policy, cookie policy, banner and legal pages according to the GDPR and the rules of the Garante. Each step is saved: you can leave and pick up from here whenever you want.',
							'blubiq'
						) }
					</p>
				</div>
				<Button variant="link" onClick={ exit }>
					{ __( 'Exit the procedure', 'blubiq' ) }
				</Button>
			</header>

			<nav aria-label={ __( 'Steps', 'blubiq' ) }>
				<ol className="zz-onboarding__steps zz-pv-steps">
					{ STEPS.map( ( item, i ) => {
						const current = item === step;
						const done = completed.includes( item );
						const reachable =
							! current && ( done || item === frontier );
						const content = (
							<>
								<span className="zz-onboarding__step-number">
									{ done && ! current ? (
										<Icon name="check" size={ 14 } />
									) : (
										i + 1
									) }
								</span>
								{ stepLabel( item ) }
								{ done && ! current && (
									<span className="screen-reader-text">
										{ __( '(completed)', 'blubiq' ) }
									</span>
								) }
							</>
						);
						return (
							<li
								key={ item }
								className={ [
									current && 'is-current',
									done && 'is-done',
									reachable && 'is-reachable',
								]
									.filter( Boolean )
									.join( ' ' ) }
								aria-current={ current ? 'step' : undefined }
							>
								{ reachable ? (
									<button
										type="button"
										className="zz-pv-steps__button"
										disabled={ busy }
										onClick={ () => void goTo( item ) }
									>
										{ content }
									</button>
								) : (
									<span className="zz-pv-steps__label">
										{ content }
									</span>
								) }
							</li>
						);
					} ) }
				</ol>
			</nav>

			{ step === 'banner' && (
				<div className="zz-pv-wizard__banner">
					<BannerEditor
						config={ config }
						state={ state }
						banner={ banner }
						errors={ errors }
						view={ bannerView }
						onView={ setBannerView }
						onChange={ ( value ) => {
							setErrors(
								clearChanged( errors, 'banner', banner, value )
							);
							setBanner( value );
						} }
						lead={
							<>
								{ errorNotice }
								{ consentServices.length > 0 && (
									<p className="zz-pv-wizard__lead">
										{ sprintf(
											/* translators: %s: Services. */
											__(
												'The banner is needed: the site uses services that require consent (%s). They stay blocked until the visitor accepts.',
												'blubiq'
											),
											consentServices
												.map(
													( service ) => service.name
												)
												.join( ', ' )
										) }
									</p>
								) }
							</>
						}
						after={ footer }
					/>
				</div>
			) }
			{ step !== 'banner' && (
				<div className="zz-onboarding__body zz-pv-wizard__body">
					<section className="zz-onboarding__panel" key={ step }>
						{ errorNotice }

						{ step === 'owner' && (
							<>
								<h2>
									{ __( 'Who runs the site?', 'blubiq' ) }
								</h2>
								<p className="zz-onboarding__help">
									{ __(
										'The data controller: the business, professional or person who decides what to do with the data. Fields marked * are required.',
										'blubiq'
									) }
								</p>
								<Button
									variant="secondary"
									isBusy={ prefilling }
									disabled={ busy || prefilling }
									onClick={ async () => {
										setPrefilling( true );
										const result = await privacyApi
											.prefill()
											.catch( () => null );
										setPrefilling( false );
										if ( result ) {
											setState( result.state );
											setOwner( {
												...owner,
												owner: result.state.settings
													.owner,
											} );
											setErrors( {} );
											setPrefilled( result.items ?? [] );
										}
									} }
								>
									{ __(
										'Copy the details from SEO and billing',
										'blubiq'
									) }
								</Button>
								<OwnerFields
									required
									errors={ errors }
									owner={ owner.owner }
									onChange={ ( value ) => {
										setErrors(
											clearChanged(
												errors,
												'owner',
												owner.owner,
												value
											)
										);
										setOwner( { ...owner, owner: value } );
									} }
									dpo={ owner.dpo }
									onDpo={ ( value ) => {
										setErrors(
											clearChanged(
												errors,
												'dpo',
												owner.dpo,
												value
											)
										);
										setOwner( { ...owner, dpo: value } );
									} }
									representative={ owner.representative }
									onRepresentative={ ( value ) => {
										setErrors(
											clearChanged(
												errors,
												'representative',
												owner.representative,
												value
											)
										);
										setOwner( {
											...owner,
											representative: value,
										} );
									} }
								/>
								<LawsFields
									required
									errors={ errors }
									country={ owner.owner.country }
									laws={ owner.laws }
									onLaws={ ( value ) => {
										setErrors(
											clearChanged(
												errors,
												'laws',
												owner.laws,
												value
											)
										);
										setOwner( { ...owner, laws: value } );
									} }
									chRepresentative={ owner.chRepresentative }
									onChRepresentative={ ( value ) => {
										setErrors(
											clearChanged(
												errors,
												'chRepresentative',
												owner.chRepresentative,
												value
											)
										);
										setOwner( {
											...owner,
											chRepresentative: value,
										} );
									} }
									ukRepresentative={ owner.ukRepresentative }
									onUkRepresentative={ ( value ) => {
										setErrors(
											clearChanged(
												errors,
												'ukRepresentative',
												owner.ukRepresentative,
												value
											)
										);
										setOwner( {
											...owner,
											ukRepresentative: value,
										} );
									} }
									suggested={ state.laws?.suggested }
								/>
							</>
						) }

						{ step === 'site' && (
							<>
								<h2>
									{ __( 'What does the site do?', 'blubiq' ) }
								</h2>
								<p className="zz-onboarding__help">
									{ __(
										'Answer the questions: your answers decide which sections and documents are needed. Fields marked * are required.',
										'blubiq'
									) }
								</p>
								<ProcessingFields
									value={ site.processing }
									detected={ state.detected }
									onChange={ ( processing ) => {
										setErrors( ( prev ) => {
											const rest = { ...prev };
											delete rest[ 'ai.chatProvider' ];
											delete rest[ 'ai.content' ];
											return rest;
										} );
										setSite( { ...site, processing } );
									} }
								/>
								<h3 className="zz-pv-wizard__subhead">
									{ __( 'Hosting', 'blubiq' ) }
								</h3>
								<HostingFields
									required
									errors={ errors }
									value={ site.hosting }
									hosts={ state.catalog.filter(
										( service ) =>
											service.group === 'hosting'
									) }
									onChange={ ( hosting ) => {
										setErrors(
											clearChanged(
												errors,
												'hosting',
												site.hosting,
												hosting
											)
										);
										setSite( { ...site, hosting } );
									} }
								/>
								{ ( chat || aiContent ) && (
									<>
										<h3 className="zz-pv-wizard__subhead">
											<PIcon name="bot" size={ 18 } />
											{ __(
												'Artificial intelligence',
												'blubiq'
											) }
										</h3>
										<AiFields
											compact
											required
											chat={ chat }
											content={ aiContent }
											professional={ false }
											errors={ errors }
											value={ site.ai }
											onChange={ ( ai ) => {
												setErrors(
													clearChanged(
														errors,
														'ai',
														site.ai,
														ai
													)
												);
												setSite( { ...site, ai } );
											} }
										/>
									</>
								) }
								<h3 className="zz-pv-wizard__subhead">
									<PIcon name="accessibility" size={ 18 } />
									{ __( 'Accessibility', 'blubiq' ) }
								</h3>
								<AccessibilityHint
									entity={ site.accessibility.entity }
									shop={ state.shop }
								/>
								<AccessibilityBasics
									errors={ errors }
									value={ site.accessibility }
									onChange={ ( accessibility ) => {
										setErrors(
											clearChanged(
												errors,
												'accessibility',
												site.accessibility,
												accessibility
											)
										);
										setSite( { ...site, accessibility } );
									} }
								/>
							</>
						) }

						{ step === 'scan' && (
							<>
								<h2>
									{ __( 'Let’s scan the site', 'blubiq' ) }
								</h2>
								<p className="zz-onboarding__help">
									{ __(
										'The builder opens the main pages and looks for cookies and external services. It takes about a minute.',
										'blubiq'
									) }
								</p>
								<ScanCard
									progress={ progress }
									onStart={ () => void start() }
									lastScan={ lastScan }
									locale={ config.locale }
								/>
								{ suggested.length > 0 && (
									<div className="zz-pv-wizard__found">
										<h3>
											{ sprintf(
												/* translators: %d: Services. */
												_n(
													'%d service to confirm',
													'%d services to confirm',
													suggested.length,
													'blubiq'
												),
												suggested.length
											) }
										</h3>
										<p className="zz-pv-muted">
											{ __(
												'Uncheck the ones the site does not use: they will be discarded.',
												'blubiq'
											) }
										</p>
										<ul className="zz-pv-picklist zz-pv-stagger">
											{ suggested.map( ( service ) => (
												<li key={ service.id }>
													<CheckboxControl
														__nextHasNoMarginBottom
														label={ service.name }
														help={ [
															service.provider,
															categoryLabel(
																service.category
															),
														]
															.filter( Boolean )
															.join( ' · ' ) }
														checked={ selected.includes(
															service.id
														) }
														onChange={ ( on ) =>
															setChosen(
																on
																	? [
																			...selected,
																			service.id,
																		]
																	: selected.filter(
																			(
																				id
																			) =>
																				id !==
																				service.id
																		)
															)
														}
													/>
												</li>
											) ) }
										</ul>
									</div>
								) }
								<div className="zz-pv-wizard__summary">
									<strong>
										{ __( 'Services in use', 'blubiq' ) }
									</strong>
									<span>
										{ state.services
											.map( ( service ) => service.name )
											.join( ', ' ) || '—' }
									</span>
								</div>
							</>
						) }

						{ step === 'documents' && (
							<>
								<h2>{ __( 'The legal pages', 'blubiq' ) }</h2>
								<p className="zz-onboarding__help">
									{ missingDocs.length
										? sprintf(
												/* translators: 1: Published pages, 2: Documents. */
												__(
													'%1$d of %2$d pages published. Create the others one by one: after each page, the text preview opens.',
													'blubiq'
												),
												docs.length -
													missingDocs.length,
												docs.length
											)
										: __(
												'All the pages you need are published. You can reread them from the preview.',
												'blubiq'
											) }
								</p>
								<ul className="zz-pv-picklist zz-pv-stagger zz-pv-doclist">
									{ docs.map( ( doc ) => (
										<li
											key={ doc.id }
											className={ `zz-pv-wizard__doc${
												docErrors[ doc.id ]
													? ' zz-pv-field has-error'
													: ''
											}` }
											data-field={ `doc.${ doc.id }` }
										>
											<div className="zz-pv-wizard__doc-row">
												<PIcon
													name="file"
													size={ 18 }
												/>
												<div>
													<strong>
														{ doc.title }
													</strong>
													<span className="zz-pv-muted">
														{ doc.description }
													</span>
												</div>
												<span
													className={ `zz-pv-doc__status is-${ docState( doc ) }` }
												>
													{ docStateLabel( doc ) }
												</span>
											</div>
											<div className="zz-pv-wizard__doc-actions">
												<Button
													variant="secondary"
													size="compact"
													icon={
														<PIcon
															name="eye"
															size={ 16 }
														/>
													}
													onClick={ () =>
														setReading( {
															doc,
															created: false,
														} )
													}
												>
													{ __(
														'Preview',
														'blubiq'
													) }
												</Button>
												{ doc.url && (
													<Button
														variant="tertiary"
														size="compact"
														href={ doc.url }
														target="_blank"
														rel="noreferrer"
														icon={
															<PIcon
																name="external"
																size={ 16 }
															/>
														}
													>
														{ __(
															'Open the page',
															'blubiq'
														) }
													</Button>
												) }
												{ ! doc.url &&
													doc.pageId > 0 && (
														<Button
															variant="primary"
															size="compact"
															href={ doc.editUrl }
															target="_blank"
															rel="noreferrer"
														>
															{ __(
																'Publish the draft',
																'blubiq'
															) }
														</Button>
													) }
												{ ! doc.url && ! doc.pageId && (
													<>
														<Button
															variant="primary"
															size="compact"
															isBusy={
																docBusy ===
																doc.id
															}
															disabled={
																!! docBusy
															}
															onClick={ () =>
																void createDoc(
																	doc
																)
															}
														>
															{ __(
																'Create the page',
																'blubiq'
															) }
														</Button>
														{ config.pages.length >
															0 && (
															<Button
																variant="tertiary"
																size="compact"
																aria-expanded={
																	linking ===
																	doc.id
																}
																onClick={ () =>
																	setLinking(
																		linking ===
																			doc.id
																			? ''
																			: doc.id
																	)
																}
															>
																{ __(
																	'Use a page you already have',
																	'blubiq'
																) }
															</Button>
														) }
													</>
												) }
											</div>
											{ linking === doc.id &&
												! doc.url && (
													<DocPagePicker
														label={ __(
															'Page to connect: its text is replaced with the generated one',
															'blubiq'
														) }
														pageId={ 0 }
														pages={ config.pages }
														onPick={ ( id ) =>
															id &&
															void createDoc(
																doc,
																id
															)
														}
													/>
												) }
											{ docErrors[ doc.id ] && (
												<p className="zz-pv-field__error">
													<PIcon
														name="alert"
														size={ 14 }
													/>
													<span>
														{ docErrors[ doc.id ] }
													</span>
												</p>
											) }
										</li>
									) ) }
								</ul>
								{ config.menus.length > 0 && (
									<Select
										label={ __(
											'Add the links to the menu',
											'blubiq'
										) }
										help={ __(
											'Usually the footer one: documents, “Cookie preferences” and, for shops, “Withdraw from the contract here”. The library footers also show them on their own.',
											'blubiq'
										) }
										value={ menu }
										options={ [
											{
												value: '',
												label: __(
													'Don’t add the links',
													'blubiq'
												),
											},
											...config.menus.map( ( item ) => ( {
												value: String( item.id ),
												label: item.name,
											} ) ),
										] }
										onChange={ setMenu }
										search="off"
									/>
								) }
							</>
						) }

						{ step === 'done' && (
							<>
								<h2>{ __( 'Summary', 'blubiq' ) }</h2>
								<p className="zz-onboarding__help">
									{ sprintf(
										/* translators: 1: To do, 2: To review, 3: OK. */
										__(
											'%1$d to do, %2$d to check, %3$d fine. Tap a label for the explanation.',
											'blubiq'
										),
										counts.error,
										counts.warning + counts.info,
										counts.ok
									) }
								</p>
								<ul className="zz-pv-checklist zz-pv-stagger">
									{ state.checks.map( ( item ) => (
										<li
											key={ item.id }
											className={ `is-${ item.status }` }
										>
											<CheckBadgeButton
												check={ item }
												onOpen={ setCheck }
											/>
											<div className="zz-pv-checklist__text">
												<strong>{ item.label }</strong>
											</div>
										</li>
									) ) }
								</ul>
							</>
						) }

						{ footer }
					</section>

					<aside className="zz-pv-wizard__aside">
						<span
							className="zz-pv-wizard__badge"
							aria-hidden="true"
						>
							<PIcon
								name={ step === 'scan' ? 'radar' : 'shield' }
								size={ 28 }
							/>
						</span>
						<h2>{ aside.title }</h2>
						<p>{ aside.text }</p>
					</aside>
				</div>
			) }

			{ reading && (
				<ReaderModal
					doc={ reading.doc }
					locale={ config.locale }
					created={ reading.created }
					onClose={ () => setReading( null ) }
				/>
			) }
			{ prefilled && (
				<PrefillModal
					items={ prefilled }
					onClose={ () => setPrefilled( null ) }
				/>
			) }
			{ check && (
				<CheckModal
					check={ check }
					checks={ state.checks }
					onClose={ () => setCheck( null ) }
					onOpen={ setCheck }
					fixLabel={
						checkStep( check.tab )
							? sprintf(
									/* translators: %s: Wizard step. */
									__( 'Go to step “%s”', 'blubiq' ),
									stepLabel( checkStep( check.tab ) as Step )
								)
							: __( 'Open the tab', 'blubiq' )
					}
					onFix={ ( item ) => {
						setCheck( null );
						const target = checkStep( item.tab );
						if ( target ) {
							void goTo( target );
						} else {
							void remember( { step, completed, closed: true } );
							onClose( checkTab( item.tab ) );
						}
					} }
				/>
			) }
		</div>
	);
}

 
const docState = ( doc: LegalDocument ): 'published' | 'draft' | 'missing' => {
	if ( doc.url ) {
		return 'published';
	}
	return doc.pageId ? 'draft' : 'missing';
};

const docStateLabel = ( doc: LegalDocument ): string =>
	( {
		published: __( 'Published', 'blubiq' ),
		draft: __( 'Draft', 'blubiq' ),
		missing: __( 'To create', 'blubiq' ),
	} )[ docState( doc ) ];

 
function AccessibilityHint( {
	entity,
	shop,
}: {
	entity: Settings[ 'accessibility' ][ 'entity' ];
	shop: boolean;
} ) {
	let text: string = __(
		'For a site that does not sell online the statement is not mandatory, but it shows consideration for visitors.',
		'blubiq'
	);
	if ( entity === 'public' ) {
		text = __(
			'Law 4/2004: the official statement is filed every year by September 23 using the AgID template (form.agid.gov.it); here you prepare the site page that summarizes it and links to it.',
			'blubiq'
		);
	} else if ( entity === 'large' ) {
		text = __(
			'Large businesses that offer services such as e-commerce follow D.Lgs. 82/2022 (European Accessibility Act): publish the statement on the site. The AgID template due by September 23 now applies only to public administration.',
			'blubiq'
		);
	} else if ( shop && entity === 'micro' ) {
		text = __(
			'Microenterprises providing services are exempt from the obligations of D.Lgs. 82/2022, but the statement is still recommended.',
			'blubiq'
		);
	} else if ( shop ) {
		text = __(
			'If you sell online, you must explain how the service meets accessibility requirements (D.Lgs. 82/2022, since June 28, 2025): publish the statement.',
			'blubiq'
		);
	}
	return <p className="zz-pv-muted">{ text }</p>;
}

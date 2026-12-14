








import { useEffect, useMemo, useState } from 'react';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { __, _n, sprintf } from '../i18n';
import type { GlobalBlockSummary, SectionSummary } from '../api/types';
import type { CloudPageTemplate, PageTemplate, UserPage } from '../config';
import { GLOBAL_PREFIX } from '../library/globalBlocks';
import { insertPage, type PageMode } from '../library/insertPage';
import { insertSection } from '../library/insertSection';
import { hasShop, shopSections } from '../library/shop';
import {
	homeUrl,
	installSite,
	loadSites,
	siteBadge,
	siteMatches,
	siteThumbnail,
	type SiteInstall,
	type SiteSummary,
} from '../library/sites';
import {
	badgeTip,
	offerFor,
	offerForItem,
	offerFromError,
	planBadge,
	sectionBadge,
	sectionSource,
	type LibraryOffer,
	type PlanBadge as Badge,
} from '../library/cloudLibrary';
import { OfferModal, PlanBadge, PlanBadgeTip } from './LibraryCloud';
import { Tooltip } from '../ui/Tooltip';
import { insertUserPage, useUserPages } from '../templates/pageTemplates';
import { useEditorStore } from '../store';
import { zzConfirmWith } from '../ui/confirm';
import { FilterBar, type FilterItem } from '../ui/FilterBar';
import { Icon } from '../ui/Icon';
import { isEmailMode } from '../email/mode';
import { thumbnailUrls } from '../../../library/lib/thumbnails';
import { editorConfig } from '../config';
import { method } from '../api/current';
import './template-browser.css';

export type BrowserKind =
	| 'sites'
	| 'pages'
	| 'email'
	| 'hero'
	| 'header'
	| 'footer'
	| 'globals'
	| 'user'
	| 'file';

 
type ThumbShape = 'page' | 'header' | 'footer';

const sectionsCount = ( count: number ) =>
	sprintf(
		/* translators: %d: Number of sections. */
		_n( '%d section', '%d sections', count, 'blubiq' ),
		count
	);

const matches = ( query: string, ...texts: string[] ) => {
	const q = query.trim().toLowerCase();
	return ! q || texts.some( ( text ) => text.toLowerCase().includes( q ) );
};

 
function Thumb( {
	src,
	shape = 'page',
	icon,
	children,
}: {
	 
	src?: string | string[] | null;
	shape?: ThumbShape;
	icon: string;
	 
	children?: React.ReactNode;
} ) {
	const [ attempt, setAttempt ] = useState( 0 );
	const url = ( Array.isArray( src ) ? src : [ src ] )[ attempt ];
	return (
		<span className={ `zz-tb__thumb is-${ shape }` } aria-hidden="true">
			{ url ? (
				<img
					src={ url }
					alt=""
					loading="lazy"
					draggable={ false }
					onError={ () => setAttempt( ( n ) => n + 1 ) }
				/>
			) : (
				<Icon name={ icon } size={ 28 } />
			) }
			{ children }
		</span>
	);
}









function ThumbBadge( {
	badge,
	locked,
}: {
	badge: Badge | null;
	locked: boolean;
} ) {
	if ( ! badge ) {
		return null;
	}
	return locked ? (
		<PlanBadge badge={ badge } locked />
	) : (
		<PlanBadgeTip badge={ badge } />
	);
}

 
function Card( {
	title,
	meta,
	thumb,
	expanded,
	locked,
	onClick,
	children,
}: {
	title: string;
	meta?: string;
	thumb: React.ReactNode;
	expanded?: boolean;
	 
	locked?: Badge | null;
	onClick: () => void;
	children?: React.ReactNode;
} ) {
	const button = (
		<button
			type="button"
			className="zz-tb__main"
			aria-expanded={ locked ? undefined : expanded }
			aria-disabled={ locked ? true : undefined }
			onClick={ onClick }
		>
			{ thumb }
			<span className="zz-tb__text">
				<strong className="zz-tb__title">{ title }</strong>
				{ meta && <span className="zz-tb__meta">{ meta }</span> }
			</span>
		</button>
	);
	
	return (
		<>
			<li
				className={ `zz-tb__card${ expanded ? ' is-open' : '' }${
					locked ? ' is-locked' : ''
				}` }
			>
				{ locked ? (
					<Tooltip text={ badgeTip( locked ) } contents>
						{ button }
					</Tooltip>
				) : (
					button
				) }
			</li>
			{ expanded && children && (
				<li className="zz-tb__expand">{ children }</li>
			) }
		</>
	);
}

 
function PageChoice( {
	description,
	onApply,
}: {
	description?: string;
	onApply: ( mode: PageMode ) => void;
} ) {
	return (
		<div className="zz-tb__actions">
			{ description && <p>{ description }</p> }
			<Button
				variant="primary"
				size="compact"
				onClick={ () => onApply( 'append' ) }
			>
				{ __( 'Add at the end', 'blubiq' ) }
			</Button>
			<Button
				variant="secondary"
				size="compact"
				isDestructive
				onClick={ () => onApply( 'replace' ) }
			>
				{ __( 'Replace the page', 'blubiq' ) }
			</Button>
			<p className="zz-tb__note">
				{ __(
					'When replacing, the current sections are removed: you can recover them with Undo or from the revisions.',
					'blubiq'
				) }
			</p>
		</div>
	);
}

 
function SiteActions( {
	site,
	installing,
	onInstall,
}: {
	site: SiteSummary;
	installing: string | null;
	onInstall: () => void;
} ) {
	return (
		<div className="zz-tb__actions">
			<p>{ site.description }</p>
			{ site.pages.length > 0 && (
				<p className="zz-tb__note">
					{ site.pages.map( ( page ) => page.title ).join( ' · ' ) }
				</p>
			) }
			<Button
				variant="primary"
				size="compact"
				icon={ <Icon name="download" size={ 14 } /> }
				isBusy={ installing === site.name }
				disabled={ !! installing }
				onClick={ onInstall }
			>
				{ installing === site.name
					? __( 'Installing…', 'blubiq' )
					: __( 'Install the site', 'blubiq' ) }
			</Button>
		</div>
	);
}

export function TemplateBrowser( {
	at,
	onDone,
	initial = 'pages',
	fileImport,
	footer,
}: {
	 
	at?: number;
	 
	onDone: () => void;
	initial?: BrowserKind;
	 
	fileImport?: React.ReactNode;
	 
	footer?: React.ReactNode;
} ) {
	const api = useEditorStore( ( s ) => s.api );
	const sections = useEditorStore( ( s ) => s.library.sections );
	
	
	const [ offer, setOffer ] = useState< LibraryOffer | null >( null );
	const buyUrl = useEditorStore( ( s ) => s.libraryStatus?.buyUrl ?? '' );
	const hasSections = useEditorStore(
		( s ) => !! s.document?.root.children?.length
	);
	
	const email = isEmailMode();
	const [ kind, setKind ] = useState< BrowserKind >(
		email && [ 'sites', 'pages', 'user', 'header' ].includes( initial )
			? 'email'
			: initial
	);
	const [ query, setQuery ] = useState( '' );
	const [ chosen, setChosen ] = useState< string | null >( null );
	const [ sites, setSites ] = useState< SiteSummary[] >( [] );
	const [ blocks, setBlocks ] = useState< GlobalBlockSummary[] >( [] );
	const [ installing, setInstalling ] = useState< string | null >( null );
	const [ installed, setInstalled ] = useState< {
		title: string;
		result: SiteInstall;
	} | null >( null );
	const [ error, setError ] = useState< string | null >( null );

	useEffect( () => {
		let active = true;
		void loadSites().then( ( list ) => active && setSites( list ) );
		method( api, 'listGlobalBlocks' )()
			.then(
				( list ) =>
					active &&
					
					setBlocks(
						list.filter( ( block ) => block.status === 'publish' )
					)
			)
			.catch( () => {} );
		return () => {
			active = false;
		};
	}, [ api ] );

	const userPages = useUserPages( query );
	const allUserPages = useUserPages();
	const library = useMemo(
		() => shopSections( sections, hasShop() ),
		[ sections ]
	);
	const partsOf = ( area: 'header' | 'footer', q: string ) =>
		library.filter(
			( section ) =>
				section.category === area &&
				matches(
					q,
					section.title,
					section.variant ?? '',
					...section.tags
				)
		);
	
	const emailOf = ( type: 'email' | 'hero' | 'footer', q: string ) =>
		library.filter(
			( section ) =>
				section.email &&
				( type === 'email'
					? section.category === 'email'
					: section.category === type ||
						section.tags.includes( type ) ) &&
				matches(
					q,
					section.title,
					section.variant ?? '',
					...section.tags
				)
		);
	const pages = email ? [] : ( editorConfig()?.pages ?? [] );
	
	const cloudPages = email ? [] : ( editorConfig()?.cloudPages ?? [] );
	const lockedPages = cloudPages.filter( ( page ) =>
		matches( query, page.title, page.description )
	);
	const lists = {
		sites: email
			? []
			: sites.filter( ( site ) => siteMatches( site, query ) ),
		pages: pages.filter( ( page ) =>
			matches( query, page.title, page.description )
		),
		email: email ? emailOf( 'email', query ) : [],
		hero: email ? emailOf( 'hero', query ) : [],
		header: email ? [] : partsOf( 'header', query ),
		footer: email ? emailOf( 'footer', query ) : partsOf( 'footer', query ),
		globals: blocks.filter( ( block ) => matches( query, block.title ) ),
		user: email ? [] : userPages,
	};
	const totals: Record< Exclude< BrowserKind, 'file' >, number > = {
		sites: email ? 0 : sites.length,
		pages: pages.length + cloudPages.length,
		email: email ? emailOf( 'email', '' ).length : 0,
		hero: email ? emailOf( 'hero', '' ).length : 0,
		header: email ? 0 : partsOf( 'header', '' ).length,
		footer: email
			? emailOf( 'footer', '' ).length
			: partsOf( 'footer', '' ).length,
		globals: blocks.length,
		user: email ? 0 : allUserPages.length,
	};
	const labels: Record< BrowserKind, string > = {
		sites: __( 'Full sites', 'blubiq' ),
		pages: __( 'Full pages', 'blubiq' ),
		email: __( 'Email', 'blubiq' ),
		hero: __( 'Hero', 'blubiq' ),
		header: __( 'Header', 'blubiq' ),
		footer: __( 'Footer', 'blubiq' ),
		globals: __( 'Global blocks', 'blubiq' ),
		user: __( 'Your templates', 'blubiq' ),
		file: __( 'From a file', 'blubiq' ),
	};
	
	const shown = ( key: Exclude< BrowserKind, 'file' > ) =>
		lists[ key ].length + ( key === 'pages' ? lockedPages.length : 0 );
	
	const items: FilterItem[] = (
		Object.keys( totals ) as Exclude< BrowserKind, 'file' >[]
	 )
		.filter( ( key ) => totals[ key ] > 0 || key === kind )
		.map( ( key ) => ( {
			key,
			label: labels[ key ],
			count: shown( key ),
		} ) );
	if ( fileImport ) {
		items.push( { key: 'file', label: labels.file } );
	}

	const base = editorConfig()?.libraryUrl;
	const thumbOf = ( name: string ) =>
		thumbnailUrls( name, base, editorConfig()?.thumbsUrl );
	const toggle = ( key: string ) =>
		setChosen( ( current ) => ( current === key ? null : key ) );

	const applyPage = ( page: PageTemplate, mode: PageMode ) => {
		onDone();
		void insertPage( page, mode ).catch( () => {} );
	};
	const applyUserPage = ( page: UserPage, mode: PageMode ) => {
		onDone();
		void insertUserPage( page, mode ).catch( () => {} );
	};
	const addSection = ( name: string ) => {
		onDone();
		void insertSection( name, at ).catch( () => {} );
	};
	const offerSite = ( site: SiteSummary ) =>
		setOffer(
			offerForItem(
				{ ...site, thumbnail: siteThumbnail( site, base ) },
				'site',
				buyUrl
			)
		);
	const offerPage = ( page: CloudPageTemplate ) =>
		setOffer( offerForItem( page, 'page', buyUrl ) );
	const kitTitle = ( name: string ) =>
		editorConfig()?.kits?.find( ( kit ) => kit.name === name )?.title ??
		name;
	const install = async ( site: SiteSummary ) => {
		const answer = await zzConfirmWith( {
			title: sprintf(
				/* translators: %s: Site name. */
				__( 'Install “%s”?', 'blubiq' ),
				site.title
			),
			text: __(
				'Creates the pages, menu, header and footer of the site as drafts. With the site style, colors and fonts change right away across the whole site.',
				'blubiq'
			),
			confirmLabel: __( 'Install', 'blubiq' ),
			tone: 'info',
			check: {
				label: sprintf(
					/* translators: %s: Style kit name. */
					__(
						'Use the site style (%s) for the whole site',
						'blubiq'
					),
					kitTitle( site.kit )
				),
				checked: true,
			},
		} );
		if ( ! answer.confirmed ) {
			return;
		}
		setInstalling( site.name );
		setError( null );
		try {
			const result = await installSite( site.name, answer.checked );
			setInstalled( { title: site.title, result } );
		} catch ( e ) {
			
			const denied = offerFromError( e, site.name, undefined, buyUrl );
			if ( denied ) {
				setOffer( {
					...offerForItem(
						{ ...site, thumbnail: siteThumbnail( site, base ) },
						'site',
						denied.buyUrl
					),
					badge: denied.badge,
				} );
				return;
			}
			setError(
				( e as { message?: string } ).message ??
					__( 'Installation failed.', 'blubiq' )
			);
		} finally {
			setInstalling( null );
		}
	};

	const empty = (
		<p className="zz-tb__empty">
			{ query.trim()
				? __( 'No templates found.', 'blubiq' )
				: __( 'There’s nothing here yet.', 'blubiq' ) }
		</p>
	);

	let content: React.ReactNode = null;
	if ( kind === 'file' ) {
		content = fileImport;
	} else if ( ! shown( kind ) ) {
		content = empty;
	} else if ( kind === 'sites' ) {
		content = (
			<ul className="zz-tb__grid is-wide">
				{ lists.sites.map( ( site ) => {
					const badge = siteBadge( site );
					const locked = !! site.locked;
					return (
						<Card
							key={ site.name }
							title={ site.title }
							
							meta={ [
								site.sector,
								site.pages.length ? pagesCount( site ) : '',
							]
								.filter( Boolean )
								.join( ' · ' ) }
							thumb={
								<Thumb
									src={ siteThumbnail( site, base ) }
									icon="layout-template"
								>
									<ThumbBadge
										badge={ badge }
										locked={ locked }
									/>
								</Thumb>
							}
							locked={
								locked
									? ( badge ?? planBadge( site.plan ) )
									: null
							}
							expanded={ ! locked && chosen === site.name }
							onClick={ () =>
								locked ? offerSite( site ) : toggle( site.name )
							}
						>
							<SiteActions
								site={ site }
								installing={ installing }
								onInstall={ () => void install( site ) }
							/>
						</Card>
					);
				} ) }
			</ul>
		);
	} else if ( kind === 'pages' ) {
		content = (
			<ul className="zz-tb__grid">
				{ lists.pages.map( ( page ) => (
					<Card
						key={ page.name }
						title={ page.title }
						meta={ sectionsCount( page.sections.length ) }
						thumb={
							<Thumb
								src={
									page.sections[ 0 ]
										? thumbOf( page.sections[ 0 ] )
										: null
								}
								icon="section"
							/>
						}
						expanded={ chosen === page.name }
						onClick={ () =>
							hasSections
								? toggle( page.name )
								: applyPage( page, 'append' )
						}
					>
						<PageChoice
							description={ page.description }
							onApply={ ( mode ) => applyPage( page, mode ) }
						/>
					</Card>
				) ) }
				{   }
				{ lockedPages.map( ( page ) => {
					const badge = page.badge ?? planBadge( page.plan );
					return (
						<Card
							key={ page.name }
							title={ page.title }
							thumb={
								<Thumb src={ page.thumbnail } icon="section">
									<PlanBadge badge={ badge } locked />
								</Thumb>
							}
							locked={ badge }
							onClick={ () => offerPage( page ) }
						/>
					);
				} ) }
			</ul>
		);
	} else if (
		kind === 'header' ||
		kind === 'footer' ||
		kind === 'email' ||
		kind === 'hero'
	) {
		const area = kind;
		const shape: ThumbShape =
			area === 'email' || area === 'hero' ? 'page' : area;
		content = (
			<ul className="zz-tb__grid">
				{ lists[ area ].map( ( section: SectionSummary ) => {
					
					const cloud = sectionSource( section ) === 'cloud';
					const badge = sectionBadge( section );
					const locked = !! section.locked;
					return (
						<Card
							key={ section.name }
							title={ section.title }
							meta={ section.variant ?? undefined }
							thumb={
								<Thumb
									src={
										cloud
											? ( section.thumbnail ?? null )
											: thumbOf( section.name )
									}
									shape={ shape }
									icon="section"
								>
									<ThumbBadge
										badge={ badge }
										locked={ locked }
									/>
								</Thumb>
							}
							locked={
								locked
									? ( badge ?? planBadge( section.plan ) )
									: null
							}
							onClick={ () =>
								locked
									? setOffer( offerFor( section, buyUrl ) )
									: addSection( section.name )
							}
						/>
					);
				} ) }
			</ul>
		);
	} else if ( kind === 'globals' ) {
		content = (
			<ul className="zz-tb__grid is-compact">
				{ lists.globals.map( ( block ) => (
					<Card
						key={ block.id }
						title={ block.title }
						meta={ __( 'Global block', 'blubiq' ) }
						thumb={ <Thumb icon="globe" /> }
						onClick={ () =>
							addSection( `${ GLOBAL_PREFIX }${ block.id }` )
						}
					/>
				) ) }
			</ul>
		);
	} else if ( kind === 'user' ) {
		content = (
			<ul className="zz-tb__grid is-compact">
				{ lists.user.map( ( page ) => (
					<Card
						key={ page.id }
						title={ page.title }
						meta={ sectionsCount( page.sections ) }
						thumb={ <Thumb icon="layout-template" /> }
						expanded={ chosen === `user-${ page.id }` }
						onClick={ () =>
							hasSections
								? toggle( `user-${ page.id }` )
								: applyUserPage( page, 'append' )
						}
					>
						<PageChoice
							onApply={ ( mode ) => applyUserPage( page, mode ) }
						/>
					</Card>
				) ) }
			</ul>
		);
	}

	return (
		<div className="zz-tb">
			<FilterBar
				label={ __( 'Template type', 'blubiq' ) }
				items={ items }
				value={ kind }
				onChange={ ( key ) => {
					setKind( key as BrowserKind );
					setChosen( null );
				} }
				search={
					kind === 'file'
						? undefined
						: {
								label: __( 'Search templates', 'blubiq' ),
								placeholder: __(
									'Search templates…',
									'blubiq'
								),
								value: query,
								onChange: setQuery,
							}
				}
			/>
			{ error && (
				<Notice status="error" onRemove={ () => setError( null ) }>
					{ error }
				</Notice>
			) }
			{ installed && (
				<div className="zz-tb__done" role="status">
					<p>
						{ sprintf(
							/* translators: %s: Site name. */
							__(
								'Site “%s” installed: pages, menu, header and footer are drafts.',
								'blubiq'
							),
							installed.title
						) }
					</p>
					{ homeUrl( installed.result ) && (
						<Button
							variant="primary"
							size="compact"
							href={ homeUrl( installed.result ) ?? undefined }
						>
							{ __(
								'Open the home page in the editor',
								'blubiq'
							) }
						</Button>
					) }
				</div>
			) }
			<div key={ kind } className="zz-tb__body">
				{ content }
			</div>
			{ footer }
			{ offer && (
				<OfferModal
					offer={ offer }
					onClose={ () => setOffer( null ) }
				/>
			) }
		</div>
	);
}

 
function pagesCount( site: SiteSummary ): string {
	return sprintf(
		/* translators: %d: Number of site pages. */
		_n( '%d page', '%d pages', site.pages.length, 'blubiq' ),
		site.pages.length
	);
}

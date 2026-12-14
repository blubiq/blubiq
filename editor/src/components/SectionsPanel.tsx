import { useEffect, useMemo, useState } from 'react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Notice } from '../ui/Notice';
import { TextControl } from '../ui/TextControl';
import { __, _n, sprintf } from '../i18n';
import type { GlobalBlockSummary, SectionSummary } from '../api/types';
import type { PageTemplate } from '../config';
import { groupSections } from '../library/categories';
import { editorUrl, GLOBAL_PREFIX } from '../library/globalBlocks';
import { isEmailMode } from '../email/mode';
import { leaveEditorTo } from './leaveEditor';
import { insertPage, type PageMode } from '../library/insertPage';
import { insertSection } from '../library/insertSection';
import { panelDragging, pressPanelItem } from '../canvas/panelDrag';
import { hasShop, shopSections } from '../library/shop';
import { thumbnailUrls } from '../../../library/lib/thumbnails';
import { useEditorStore } from '../store';
import { SearchField } from '../ui/controls';
import { Icon } from '../ui/Icon';
import { Tooltip } from '../ui/Tooltip';
import { Category, useCollapsed } from './Category';
import { SectionPreview } from './SectionPreview';
import { UserPagesCategory } from './UserPages';
import { Skeleton } from '../ui/Loader';
import {
	agencyLabel,
	badgeTip,
	isOutdated,
	isUnavailable,
	offerFor,
	offerForItem,
	planBadge,
	sectionBadge,
	sectionSource,
	showAgency,
	showConsentRow,
	splitBySource,
} from '../library/cloudLibrary';
import {
	AgencyCard,
	CloudConsentRow,
	PlanBadge,
	PlanBadgeTip,
} from './LibraryCloud';
import { editorConfig } from '../config';
import { method } from '../api/current';







function Thumbnail( {
	name,
	area,
	src,
	children,
}: {
	name: string;
	area?: string;
	src?: string | null;
	children?: React.ReactNode;
} ) {
	
	
	const [ attempt, setAttempt ] = useState( 0 );
	let urls: string[] = [];
	if ( src !== undefined ) {
		urls = src ? [ src ] : [];
	} else {
		urls = thumbnailUrls(
			name,
			editorConfig()?.libraryUrl,
			editorConfig()?.thumbsUrl
		);
	}
	const url = urls[ attempt ];
	const shape = area === 'header' || area === 'footer' ? ` is-${ area }` : '';
	return (
		<span className={ `zz-sections__thumb${ shape }` }>
			{ url && (
				<img
					src={ url }
					alt=""
					loading="lazy"
					draggable={ false }
					onError={ () => setAttempt( ( n ) => n + 1 ) }
				/>
			) }
			{ children }
		</span>
	);
}





function NewGlobalBlock( {
	onClose,
	onCreate,
}: {
	onClose: () => void;
	onCreate: ( title: string ) => Promise< void >;
} ) {
	const [ title, setTitle ] = useState( '' );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState< string | null >( null );
	const create = async () => {
		setBusy( true );
		setError( null );
		try {
			await onCreate( title.trim() );
		} catch ( e ) {
			setError(
				e instanceof Error
					? e.message
					: __( 'Something went wrong: try again.', 'blubiq' )
			);
		}
		setBusy( false );
	};
	return (
		<Modal
			title={ __( 'New global block', 'blubiq' ) }
			className="zz-new-global"
			onRequestClose={ onClose }
		>
			<form
				onSubmit={ ( event ) => {
					event.preventDefault();
					if ( title.trim() && ! busy ) {
						void create();
					}
				} }
			>
				{ error && (
					<Notice status="error" isDismissible={ false }>
						{ error }
					</Notice>
				) }
				<TextControl
					__nextHasNoMarginBottom
					__next40pxDefaultSize
					label={ __( 'Block name', 'blubiq' ) }
					value={ title }
					onChange={ setTitle }
					placeholder={ __(
						'E.g. Invitation to contact us',
						'blubiq'
					) }
				/>
				<p className="zz-new-global__note">
					{ __(
						'It opens in the editor, empty: add the sections and publish it. Then you’ll find it here to put on pages.',
						'blubiq'
					) }
				</p>
				<div className="zz-new-global__actions">
					<Button variant="tertiary" onClick={ onClose }>
						{ __( 'Cancel', 'blubiq' ) }
					</Button>
					<Button
						variant="primary"
						type="submit"
						isBusy={ busy }
						disabled={ ! title.trim() || busy }
					>
						{ __( 'Create and open', 'blubiq' ) }
					</Button>
				</div>
			</form>
		</Modal>
	);
}






export function SectionsPanel( {
	cssUrl,
	mode = 'sections',
}: {
	cssUrl: string;
	mode?: 'sections' | 'globals';
} ) {
	const globals = mode === 'globals';
	const email = isEmailMode();
	const allSections = useEditorStore( ( s ) => s.library.sections );
	
	const libraryLoaded = useEditorStore( ( s ) => s.library.tokens !== null );
	
	
	const sections = useMemo(
		() =>
			allSections.filter( ( section ) =>
				email ? section.email : section.category !== 'email'
			),
		[ allSections, email ]
	);
	const hasSections = useEditorStore(
		( s ) => !! s.document?.root.children?.length
	);
	const [ query, setQuery ] = useState( '' );
	const [ preview, setPreview ] = useState< {
		name: string | string[];
		top: number;
	} | null >( null );
	const [ chosen, setChosen ] = useState< string | null >( null );
	
	const [ isClosed, toggle ] = useCollapsed(
		'library-sections',
		( key ) => key !== 'pages' && key !== 'user-pages' && key !== 'agency'
	);
	const isOpen = ( key: string ) => !! query.trim() || ! isClosed( key );
	const api = useEditorStore( ( s ) => s.api );
	const saveNow = useEditorStore( ( s ) => s.saveNow );
	
	const [ blocks, setBlocks ] = useState< GlobalBlockSummary[] | null >(
		null
	);
	useEffect( () => {
		if ( ! globals ) {
			return;
		}
		let active = true;
		method( api, 'listGlobalBlocks' )()
			.then( ( list ) => active && setBlocks( list ) )
			.catch( () => active && setBlocks( [] ) );
		return () => {
			active = false;
		};
	}, [ api, globals ] );
	const [ naming, setNaming ] = useState( false );
	const shownBlocks = ( blocks ?? [] ).filter(
		( block ) =>
			! query.trim() ||
			block.title.toLowerCase().includes( query.trim().toLowerCase() )
	);
	
	const libraryStatus = useEditorStore( ( s ) => s.libraryStatus );
	const setOffer = useEditorStore( ( s ) => s.setLibraryOffer );
	const showNotice = useEditorStore( ( s ) => s.showNotice );
	const canTheme = !! editorConfig()?.canTheme;
	
	const isAdmin = !! editorConfig()?.isAdmin;
	const split = useMemo(
		() => splitBySource( sections, query ),
		[ sections, query ]
	);
	const agency = showAgency( libraryStatus ) ? split.agency : [];
	
	const categories = useMemo(
		() => groupSections( shopSections( split.library, hasShop() ), query ),
		[ split, query ]
	);
	const pages = useMemo( () => {
		
		if ( email ) {
			return [];
		}
		const q = query.trim().toLowerCase();
		return ( editorConfig()?.pages ?? [] ).filter(
			( page ) =>
				! q ||
				[ page.title, page.description ].some( ( t ) =>
					t.toLowerCase().includes( q )
				)
		);
	}, [ query, email ] );
	
	const cloudPages = useMemo( () => {
		if ( email ) {
			return [];
		}
		const q = query.trim().toLowerCase();
		return ( editorConfig()?.cloudPages ?? [] ).filter(
			( page ) =>
				! q ||
				[ page.title, page.description ].some( ( t ) =>
					t.toLowerCase().includes( q )
				)
		);
	}, [ query, email ] );

	const showPreview =
		( name: string | string[] ) =>
		( event: React.SyntheticEvent< HTMLElement > ) =>
			
			
			! panelDragging() &&
			( event.type !== 'focus' ||
				event.currentTarget.matches( ':focus-visible' ) ) &&
			setPreview( {
				name,
				top: event.currentTarget.getBoundingClientRect().top,
			} );
	const applyPage = ( page: PageTemplate, how: PageMode ) => {
		setChosen( null );
		setPreview( null );
		void insertPage( page, how ).catch( () => {} );
	};

	




	const unavailableProps = ( section: SectionSummary ) => ( {
		'aria-disabled': true,
		onClick: () =>
			section.locked
				? setOffer( offerFor( section, libraryStatus?.buyUrl ?? '' ) )
				: showNotice(
						__(
							'This section needs a newer version of blubiq: update it from Dashboard › Updates.',
							'blubiq'
						),
						6000
					),
		onMouseEnter: () => setPreview( null ),
	} );

	const itemProps = ( { name }: { name: string } ) => ( {
		
		onPointerDown: ( event: React.PointerEvent< HTMLElement > ) => {
			setPreview( null );
			pressPanelItem( event, { kind: 'section', name } );
		},
		onClick: () => void insertSection( name ).catch( () => {} ),
		onMouseEnter: showPreview( name ),
		onFocus: showPreview( name ),
	} );

	 
	const openBlock = async ( id: number ) => {
		if ( await saveNow() ) {
			await leaveEditorTo( editorUrl( id, window.location.href ) );
		}
	};
	const blockThumb = (
		<span className="zz-sections__thumb is-global" aria-hidden="true">
			<Icon name="globe" size={ 26 } />
		</span>
	);
	
	const blockCards = shownBlocks.length > 0 && (
		<div className="zz-sections__grid is-globals">
			{ shownBlocks.map( ( block ) =>
				block.status !== 'publish' ? (
					
					<Tooltip
						key={ block.id }
						text={ __(
							'Draft: open it and publish it to put it on pages.',
							'blubiq'
						) }
					>
						<button
							type="button"
							className="zz-sections__item zz-sections__card is-draft"
							onClick={ () => void openBlock( block.id ) }
						>
							{ blockThumb }
							<span className="zz-sections__title">
								{ block.title }
							</span>
							<span className="zz-sections__card-variant">
								{ __( 'Draft', 'blubiq' ) }
							</span>
						</button>
					</Tooltip>
				) : (
					<button
						key={ block.id }
						type="button"
						className="zz-sections__item zz-sections__card"
						{ ...itemProps( {
							name: `${ GLOBAL_PREFIX }${ block.id }`,
						} ) }
					>
						{ blockThumb }
						<span className="zz-sections__title">
							{ block.title }
						</span>
					</button>
				)
			) }
		</div>
	);
	const addBlock = (
		<Button
			variant="primary"
			className="zz-sections__add-global"
			icon={ <Icon name="plus" size={ 16 } /> }
			onClick={ () => setNaming( true ) }
		>
			{ __( 'Add a global block', 'blubiq' ) }
		</Button>
	);

	return (
		<div className="zz-sections" onMouseLeave={ () => setPreview( null ) }>
			<SearchField
				value={ query }
				onChange={ setQuery }
				label={
					globals
						? __( 'Search global blocks', 'blubiq' )
						: __( 'Search sections', 'blubiq' )
				}
				placeholder={
					globals
						? __( 'Search global blocks…', 'blubiq' )
						: __( 'Search sections…', 'blubiq' )
				}
			/>
			{   }
			{ ! globals && (
				<p className="zz-panel__hint">
					{ __(
						'Click to add after the selected section, or drag onto the page.',
						'blubiq'
					) }
				</p>
			) }
			{ globals && blocks === null && (
				<Skeleton
					shape="cards"
					count={ 4 }
					label={ __( 'Loading global blocks…', 'blubiq' ) }
				/>
			) }
			{ globals && blockCards }
			{ globals && blocks !== null && ! shownBlocks.length && (
				<div className="zz-panel__empty">
					<p>
						{ query.trim()
							? __( 'No global blocks found.', 'blubiq' )
							: __(
									'No global blocks. Create one below, or from a section of the page with “Save as global block”.',
									'blubiq'
								) }
					</p>
					{ ! blocks.length && addBlock }
				</div>
			) }
			{   }
			{ globals && !! blocks?.length && (
				<div className="zz-sections__footer">{ addBlock }</div>
			) }
			{ naming && (
				<NewGlobalBlock
					onClose={ () => setNaming( false ) }
					onCreate={ async ( title ) => {
						const block = await method(
							api,
							'createGlobalBlock'
						)( title );
						await openBlock( block.id );
					} }
				/>
			) }
			{ ! globals && ! sections.length && ! libraryLoaded && (
				<Skeleton
					shape="cards"
					count={ 3 }
					label={ __( 'Loading the library…', 'blubiq' ) }
				/>
			) }
			{ ! globals && ! email && (
				<UserPagesCategory
					query={ query }
					open={ isOpen( 'user-pages' ) }
					onToggle={ () => toggle( 'user-pages' ) }
					hasSections={ hasSections }
				/>
			) }
			{ ! globals && pages.length + cloudPages.length > 0 && (
				<Category
					label={ __( 'Full pages', 'blubiq' ) }
					count={ pages.length + cloudPages.length }
					open={ isOpen( 'pages' ) }
					onToggle={ () => toggle( 'pages' ) }
				>
					{   }
					<div className="zz-sections__grid is-pages">
						{ pages.map( ( page ) => [
							<button
								key={ page.name }
								type="button"
								className="zz-sections__item zz-sections__card"
								aria-expanded={ chosen === page.name }
								onClick={ () =>
									hasSections
										? setChosen(
												chosen === page.name
													? null
													: page.name
											)
										: applyPage( page, 'append' )
								}
								onMouseEnter={ showPreview( page.sections ) }
								onFocus={ showPreview( page.sections ) }
							>
								<Thumbnail name={ page.sections[ 0 ] ?? '' } />
								<span className="zz-sections__title">
									{ page.title }
								</span>
								<span className="zz-sections__card-variant">
									{ sprintf(
										/* translators: %d: Number of sections. */
										_n(
											'%d section',
											'%d sections',
											page.sections.length,
											'blubiq'
										),
										page.sections.length
									) }
								</span>
							</button>,
							chosen === page.name && (
								<div
									key={ `${ page.name }-choice` }
									className="zz-sections__choice"
								>
									<p>{ page.description }</p>
									<Button
										variant="primary"
										size="compact"
										onClick={ () =>
											applyPage( page, 'append' )
										}
									>
										{ __( 'Add at the end', 'blubiq' ) }
									</Button>
									<Button
										variant="secondary"
										size="compact"
										isDestructive
										onClick={ () =>
											applyPage( page, 'replace' )
										}
									>
										{ __( 'Replace the page', 'blubiq' ) }
									</Button>
									<p className="zz-sections__note">
										{ __(
											'When replacing, the current sections are removed: you can recover them with Undo or from the revisions.',
											'blubiq'
										) }
									</p>
								</div>
							),
						] ) }
						{ cloudPages.map( ( page ) => {
							const badge = page.badge ?? planBadge( page.plan );
							return (
								<Tooltip
									key={ page.name }
									contents
									text={ badgeTip( badge ) }
								>
									<button
										type="button"
										className="zz-sections__item zz-sections__card is-locked"
										aria-disabled
										onClick={ () =>
											setOffer(
												offerForItem(
													page,
													'page',
													libraryStatus?.buyUrl ?? ''
												)
											)
										}
										onMouseEnter={ () =>
											setPreview( null )
										}
									>
										<Thumbnail
											name=""
											src={ page.thumbnail }
										>
											<PlanBadge badge={ badge } locked />
										</Thumbnail>
										<span className="zz-sections__title">
											{ page.title }
										</span>
									</button>
								</Tooltip>
							);
						} ) }
					</div>
				</Category>
			) }
			{   }
			{ ! globals && ! email && agency.length > 0 && (
				<Category
					label={ agencyLabel( libraryStatus ) }
					count={ agency.length }
					open={ isOpen( 'agency' ) }
					onToggle={ () => toggle( 'agency' ) }
				>
					<div className="zz-sections__grid">
						{ agency.map( ( section ) => (
							<AgencyCard
								key={ section.name }
								section={ section }
								canManage={ canTheme }
								item={ itemProps( section ) }
							/>
						) ) }
					</div>
				</Category>
			) }
			{ ! globals &&
				categories.map( ( { category, label, groups } ) => (
					<Category
						key={ category }
						label={ label }
						count={ groups.reduce(
							( sum, group ) => sum + group.variants.length,
							0
						) }
						open={ isOpen( category ) }
						onToggle={ () => toggle( category ) }
					>
						<div className="zz-sections__grid">
							{ groups.flatMap( ( group ) =>
								group.variants.map( ( section ) => {
									const cloud =
										sectionSource( section ) === 'cloud';
									const badge = sectionBadge( section );
									const off = isUnavailable( section );
									const card = (
										<button
											key={ section.name }
											type="button"
											className={ `zz-sections__item zz-sections__card${
												off ? ' is-locked' : ''
											}` }
											{ ...( off
												? unavailableProps( section )
												: itemProps( section ) ) }
										>
											<Thumbnail
												name={ section.name }
												area={ category }
												src={
													cloud
														? ( section.thumbnail ??
															null )
														: undefined
												}
											>
												{ badge &&
													( off ? (
														<PlanBadge
															badge={ badge }
															locked={
																!! section.locked
															}
														/>
													) : (
														<PlanBadgeTip
															badge={ badge }
														/>
													) ) }
											</Thumbnail>
											<span className="zz-sections__title">
												{ group.title }
											</span>
											{ isOutdated( section ) ? (
												<span className="zz-sections__card-variant is-outdated">
													{ __(
														'Update blubiq',
														'blubiq'
													) }
												</span>
											) : (
												group.variants.length > 1 &&
												section.variant && (
													<span className="zz-sections__card-variant">
														{ section.variant }
													</span>
												)
											) }
										</button>
									);
									if ( ! off ) {
										return card;
									}
									
									return (
										<Tooltip
											key={ section.name }
											contents
											text={
												section.locked && badge
													? badgeTip( badge )
													: __(
															'A newer version of blubiq is needed',
															'blubiq'
														)
											}
										>
											{ card }
										</Tooltip>
									);
								} )
							) }
						</div>
					</Category>
				) ) }
			{ ! globals && showConsentRow( libraryStatus, isAdmin ) && (
				<CloudConsentRow />
			) }
			{ preview && (
				<SectionPreview
					name={ preview.name }
					top={ preview.top }
					cssUrl={ cssUrl }
				/>
			) }
		</div>
	);
}

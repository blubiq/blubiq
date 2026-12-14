








import { useEffect, useRef, useState } from 'react';
import { area } from '../api/current';
import { TextareaControl } from '../ui/TextControl';
import { __, _x } from '../i18n';
import type { PageEffects, PageMetaFields } from '../api/types';
import { useEditorStore } from '../store';
import { Choice } from '../ui/controls';
import { GuideButton } from '../ui/GuideButton';
import { InfoTextControl } from '../ui/InfoTextControl';
import { Select } from '../ui/Select';
import { ToggleControl } from '../ui/Switch';
import { Collapse, Details } from '../ui/Collapse';
import { useCanvasEffect } from './canvasEffects';
import { setCanvasToc, tocRuntimeConfig } from './canvasToc';
import { applyScrollTop, canvasDocument } from './canvasLive';
import {
	type Cursor,
	CursorFields,
	DEFAULT_CURSOR,
	DEFAULT_READING_BAR,
	type ReadingBar,
	ReadingBarFields,
} from './EffectsSettings';
import { Loading } from './PageSettings';
import { DEFAULT_SCROLL_TOP, type ScrollTopSettings } from './scrollTop';
import { ScrollTopFields } from './ScrollTopSettings';
import { messageOf, usePageMeta } from './pageMeta';
import { editorConfig } from '../config';

 
const NO_TITLE_LAYOUTS = [ 'blubiq-full-width', 'blubiq-canvas' ];

 
export const LAYOUT_EVENT = 'blubiq:page-layout';










function Guide( {
	title,
	what,
	when,
	note,
}: {
	title: string;
	what: string;
	when?: string[];
	note?: string;
} ) {
	return (
		<GuideButton title={ title }>
			{ () => (
				<>
					<p className="zz-guide-modal__what">{ what }</p>
					{ when && (
						<>
							<h3>{ __( 'When to use it', 'blubiq' ) }</h3>
							<ul>
								{ when.map( ( line ) => (
									<li key={ line }>{ line }</li>
								) ) }
							</ul>
						</>
					) }
					{ note && <p className="zz-text-guide__note">{ note }</p> }
				</>
			) }
		</GuideButton>
	);
}








function useSaver( restPath: string ) {
	const { meta, loadError, save } = usePageMeta( restPath );
	const refreshCanvas = useEditorStore( ( s ) => s.refreshCanvas );
	const showNotice = useEditorStore( ( s ) => s.showNotice );
	const [ saving, setSaving ] = useState( false );
	const run = async (
		fields: PageMetaFields,
		refresh = true
	): Promise< boolean > => {
		setSaving( true );
		try {
			await save( fields );
			if ( refresh ) {
				refreshCanvas();
			}
			return true;
		} catch ( error ) {
			showNotice( messageOf( error ), 4000 );
			return false;
		} finally {
			setSaving( false );
		}
	};
	return { meta, loadError, saving, run };
}









export function PageShowTitle( { restPath }: { restPath: string } ) {
	const { meta, saving, run } = useSaver( restPath );
	const layout = editorConfig()?.pageLayout;
	const [ template, setTemplate ] = useState( layout?.value ?? '' );
	useEffect( () => {
		const listener = ( event: Event ) =>
			setTemplate( String( ( event as CustomEvent ).detail ?? '' ) );
		window.addEventListener( LAYOUT_EVENT, listener );
		return () => window.removeEventListener( LAYOUT_EVENT, listener );
	}, [] );
	if ( ! meta ) {
		return null;
	}
	const hiddenByDefault =
		NO_TITLE_LAYOUTS.includes( template ) || !! layout?.themeHidesTitle;
	const shown =
		meta.titleChoice === ''
			? ! hiddenByDefault
			: meta.titleChoice === 'show';
	return (
		<ToggleControl
			label={ __( 'Show the title', 'blubiq' ) }
			checked={ shown }
			disabled={ saving }
			info={
				<Guide
					title={ __( 'Show the title', 'blubiq' ) }
					what={ __(
						'The page title, the one written above, printed large above the content as themes do. When off, the page starts right away with your sections.',
						'blubiq'
					) }
					when={ [
						__(
							'Turn it off if the first section already has its own large heading (H1): two H1 headings confuse readers and search engines.',
							'blubiq'
						),
						__(
							'Turn it on for simple pages with no opening section, such as privacy, terms or a text page.',
							'blubiq'
						),
					] }
					note={ __(
						'The title is still the page name: in the browser tab, in the site’s lists and in SEO.',
						'blubiq'
					) }
				/>
			}
			onChange={ ( next ) => {
				let titleChoice: '' | 'show' | 'hide' = next ? 'show' : 'hide';
				
				if ( next === ! hiddenByDefault ) {
					titleChoice = '';
				}
				void run( { titleChoice } );
			} }
		/>
	);
}








export function PageContentOptions( { restPath }: { restPath: string } ) {
	const { meta, loadError, saving, run } = useSaver( restPath );
	const [ excerpt, setExcerpt ] = useState< string | null >( null );
	const [ order, setOrder ] = useState< string | null >( null );
	if ( ! meta ) {
		return <Loading error={ loadError } />;
	}
	return (
		<>
			{ meta.excerpt !== null && (
				<div className="zz-page-field zz-info-text">
					<span className="zz-field__label zz-field__label--info">
						<label htmlFor="zz-page-excerpt">
							{ __( 'Excerpt', 'blubiq' ) }
						</label>
						<Guide
							title={ __( 'Excerpt', 'blubiq' ) }
							what={ __(
								'Two or three sentences saying what the page is about. It shows in lists of pages and posts: widgets that display content, archives, site search results, the “Summary” dynamic tag and RSS feeds.',
								'blubiq'
							) }
							when={ [
								__(
									'It isn’t the meta description: that one (bqSEO › Description) is the text for Google and social networks. If the SEO description is empty, bqSEO uses the summary.',
									'blubiq'
								),
								__(
									'The summary is for people browsing the site, the description for people searching on Google: they can be the same, but they don’t have to be.',
									'blubiq'
								),
							] }
							note={ __(
								'Empty: where needed, the first words of the page are used.',
								'blubiq'
							) }
						/>
					</span>
					<TextareaControl
						__nextHasNoMarginBottom
						id="zz-page-excerpt"
						label={ __( 'Excerpt', 'blubiq' ) }
						hideLabelFromVision
						rows={ 3 }
						value={ excerpt ?? meta.excerpt }
						disabled={ saving }
						onChange={ setExcerpt }
						onBlur={ () => {
							if (
								excerpt !== null &&
								excerpt !== meta.excerpt
							) {
								
								void run( { excerpt }, false ).then(
									( saved ) => saved && setExcerpt( null )
								);
							} else {
								setExcerpt( null );
							}
						} }
					/>
				</div>
			) }
			{ meta.menuOrder !== null && (
				<InfoTextControl
					label={ __( 'Order', 'blubiq' ) }
					type="number"
					min={ 0 }
					step={ 1 }
					value={ order ?? String( meta.menuOrder ) }
					disabled={ saving }
					onChange={ setOrder }
					onBlur={ () => {
						const next = parseInt( order ?? '', 10 );
						if (
							order !== null &&
							Number.isFinite( next ) &&
							next !== meta.menuOrder
						) {
							void run( { menuOrder: next }, false ).then(
								( saved ) => saved && setOrder( null )
							);
						} else {
							setOrder( null );
						}
					} }
					info={ __(
						'A number that decides the page’s place in lists sorted by “Manual order”: lower numbers first (0, 1, 2…). It applies in widgets that show pages or posts, in the WordPress page list and in menus that update themselves. If you don’t sort anything by hand, leave it at 0.',
						'blubiq'
					) }
				/>
			) }
			{ meta.commentStatus !== null && (
				<ToggleControl
					label={ __( 'Allow comments', 'blubiq' ) }
					checked={ meta.commentStatus === 'open' }
					disabled={ saving }
					info={
						<Guide
							title={ __( 'Allow comments', 'blubiq' ) }
							what={ __(
								'On: the comments area appears at the bottom of the page, the same one as posts, with replies, antispam and moderation in Comments and Antispam.',
								'blubiq'
							) }
							when={ [
								__(
									'Off: no form to write in; comments already published stay visible.',
									'blubiq'
								),
								__(
									'On service pages and landing pages it usually stays off; in guides and community pages it can be useful.',
									'blubiq'
								),
							] }
						/>
					}
					onChange={ ( open ) =>
						void run( { commentStatus: open ? 'open' : 'closed' } )
					}
				/>
			) }
			{ typeof meta.membersOnly === 'boolean' && (
				<ToggleControl
					label={ __( 'Members only', 'blubiq' ) }
					checked={ meta.membersOnly }
					disabled={ saving }
					info={
						<Guide
							title={ __( 'Members only', 'blubiq' ) }
							what={ __(
								'On: only people who have logged in to the site can see the page. Everyone else is sent to the login page and comes back here after logging in.',
								'blubiq'
							) }
							when={ [
								__(
									'For a members’ area: content for customers, downloads, courses, private announcements.',
									'blubiq'
								),
								__(
									'Visitors sign up and log in with the Registration and Login widgets: put them on pages that everyone can see.',
									'blubiq'
								),
							] }
							note={ __(
								'Search engines don’t index members-only pages and they aren’t in the sitemap.',
								'blubiq'
							) }
						/>
					}
					onChange={ ( membersOnly ) => void run( { membersOnly } ) }
				/>
			) }
		</>
	);
}

 
const switchOptions = () => [
	{ value: '', label: __( 'As per site', 'blubiq' ) },
	{ value: 'off', label: __( 'No', 'blubiq' ) },
	{ value: 'custom', label: __( 'Custom', 'blubiq' ) },
];

type EffectKey = 'scrollTop' | 'cursor' | 'readingBar';

interface SiteEffects {
	scrollTop: ScrollTopSettings;
	cursor: Cursor;
	readingBar: ReadingBar;
}

 
let siteEffects: Promise< SiteEffects > | null = null;
function loadSiteEffects(): Promise< SiteEffects > {
	siteEffects ??= Promise.all( [
		Promise.resolve()
			.then( () =>
				area( 'site' ).settings< { settings: ScrollTopSettings } >(
					'scroll-top'
				)
			)
			.then( ( state ) => state.settings )
			.catch( () => DEFAULT_SCROLL_TOP ),
		Promise.resolve()
			.then( () =>
				area( 'site' ).settings< {
					settings: { cursor: Cursor; readingBar: ReadingBar };
				} >( 'effects' )
			)
			.then( ( state ) => state.settings )
			.catch( () => ( {
				cursor: DEFAULT_CURSOR,
				readingBar: DEFAULT_READING_BAR,
			} ) ),
	] ).then( ( [ scrollTop, effects ] ) => ( { scrollTop, ...effects } ) );
	return siteEffects;
}

 
const PAGE_EFFECT_DELAY = 600;








function useDraft< T extends object >(
	initial: T,
	save: ( value: T ) => void
): [ T, ( patch: Partial< T >, now?: boolean ) => void ] {
	const [ draft, setDraft ] = useState< T >( initial );
	const timer = useRef< ReturnType< typeof setTimeout > | undefined >(
		undefined
	);
	const pending = useRef< T | null >( null );
	const saveRef = useRef( save );
	saveRef.current = save;
	const flush = () => {
		clearTimeout( timer.current );
		if ( pending.current ) {
			saveRef.current( pending.current );
			pending.current = null;
		}
	};
	const flushRef = useRef( flush );
	flushRef.current = flush;
	useEffect( () => () => flushRef.current(), [] );
	const set = ( patch: Partial< T >, now = false ) => {
		const next = { ...( pending.current ?? draft ), ...patch };
		setDraft( next );
		pending.current = next;
		clearTimeout( timer.current );
		if ( now ) {
			flush();
		} else {
			timer.current = setTimeout( flush, PAGE_EFFECT_DELAY );
		}
	};
	return [ draft, set ];
}

 
function CustomScrollTop( {
	initial,
	onSave,
}: {
	initial: ScrollTopSettings;
	onSave: ( value: ScrollTopSettings, refresh: boolean ) => void;
} ) {
	const iconChanged = useRef( false );
	const [ draft, set ] = useDraft( initial, ( value ) => {
		onSave( value, iconChanged.current );
		iconChanged.current = false;
	} );
	useEffect( () => {
		const doc = canvasDocument();
		if ( doc ) {
			applyScrollTop( doc, { ...draft, enabled: true } );
		}
	}, [ draft ] );
	
	const last = useRef( draft );
	last.current = draft;
	useEffect(
		() => () => {
			const doc = canvasDocument();
			if ( doc ) {
				applyScrollTop(
					doc,
					{ ...last.current, enabled: true },
					{ pin: false }
				);
			}
		},
		[]
	);
	return (
		<ScrollTopFields
			draft={ draft }
			set={ ( key, value ) =>
				set( { [ key ]: value } as Partial< ScrollTopSettings > )
			}
			preview={ ( patch ) => {
				const doc = canvasDocument();
				if ( doc ) {
					applyScrollTop( doc, {
						...draft,
						...patch,
						enabled: true,
					} );
				}
			} }
			onIcon={ ( icon ) => {
				
				iconChanged.current = true;
				set( { icon }, true );
			} }
		/>
	);
}

 
function CustomCursor( {
	initial,
	onSave,
}: {
	initial: Cursor;
	onSave: ( value: Cursor ) => void;
} ) {
	const [ draft, set ] = useDraft( initial, onSave );
	useCanvasEffect( 'cursor', draft );
	return <CursorFields cursor={ draft } set={ ( patch ) => set( patch ) } />;
}

 
function CustomReadingBar( {
	initial,
	onSave,
}: {
	initial: ReadingBar;
	onSave: ( value: ReadingBar ) => void;
} ) {
	const [ draft, set ] = useDraft( initial, onSave );
	useCanvasEffect( 'readingBar', draft );
	return (
		<ReadingBarFields
			bar={ draft }
			page
			set={ ( patch ) => set( patch ) }
		/>
	);
}













function PageEffectGroup( {
	name,
	title,
	guide,
	effects,
	change,
}: {
	name: EffectKey;
	title: string;
	guide: React.ReactNode;
	effects: PageEffects;
	change: ( next: PageEffects, refresh?: boolean ) => void;
} ) {
	const [ site, setSite ] = useState< SiteEffects | null >( null );
	useEffect( () => {
		let alive = true;
		void loadSiteEffects().then( ( loaded ) => alive && setSite( loaded ) );
		return () => {
			alive = false;
		};
	}, [] );
	const settingsKey = `${ name }Settings` as const;
	const choice =
		effects[ name ] === 'on' ? 'custom' : ( effects[ name ] ?? '' );
	const saved = effects[ settingsKey ];
	const start = ( saved ?? site?.[ name ] ) as Record< string, unknown >;
	const save = ( value: object, refresh = false ) =>
		change(
			{ ...effects, [ name ]: 'custom', [ settingsKey ]: value },
			refresh
		);
	return (
		<Details
			className="zz-style__group zz-inspector__group zz-page-effect"
			summaryClassName="zz-style__title"
			defaultOpen={ false }
			summary={ title }
			aside={ guide }
		>
			<div className="zz-style__fields">
				<Choice
					label={ title }
					hideLabel
					variant="segmented"
					allowUnset={ false }
					options={ switchOptions() }
					value={ choice }
					onChange={ ( next ) => {
						const updated: PageEffects = { ...effects };
						delete updated[ settingsKey ];
						if ( next === 'custom' ) {
							updated[ name ] = 'custom';
							updated[ settingsKey ] = {
								...( ( saved ??
									site?.[ name ] ??
									{} ) as Record< string, unknown > ),
								enabled: true,
							};
						} else if ( next === 'off' ) {
							updated[ name ] = 'off';
						} else {
							delete updated[ name ];
						}
						change( updated, true );
					} }
				/>
				<Collapse open={ choice === 'custom' && !! start }>
					{ choice === 'custom' && start && (
						<div className="zz-page-effect__custom">
							{ name === 'scrollTop' && (
								<CustomScrollTop
									initial={ {
										...DEFAULT_SCROLL_TOP,
										...( start as Partial< ScrollTopSettings > ),
									} }
									onSave={ ( value, refresh ) =>
										save( value, refresh )
									}
								/>
							) }
							{ name === 'cursor' && (
								<CustomCursor
									initial={ {
										...DEFAULT_CURSOR,
										...( start as Partial< Cursor > ),
										enabled: true,
									} }
									onSave={ save }
								/>
							) }
							{ name === 'readingBar' && (
								<CustomReadingBar
									initial={ {
										...DEFAULT_READING_BAR,
										...( start as Partial< ReadingBar > ),
										enabled: true,
									} }
									onSave={ save }
								/>
							) }
						</div>
					) }
				</Collapse>
			</div>
		</Details>
	);
}

 
const TOC_DEFAULT: NonNullable< PageEffects[ 'toc' ] > = {
	enabled: false,
	levels: 'h2-h3',
	position: 'top',
	title: '',
	open: true,
};









export function PageEffectsFields( { restPath }: { restPath: string } ) {
	const { meta, saving, run } = useSaver( restPath );
	const [ title, setTitle ] = useState< string | null >( null );
	if ( ! meta ) {
		return null;
	}
	const effects = meta.effects;
	const toc = { ...TOC_DEFAULT, ...effects.toc };
	const change = ( patch: Partial< PageEffects >, refresh = true ) => {
		const next: PageEffects = { ...effects, ...patch };
		for ( const key of [ 'scrollTop', 'cursor', 'readingBar' ] as const ) {
			if ( ! next[ key ] ) {
				delete next[ key ];
				delete next[ `${ key }Settings` ];
			}
		}
		void run( { effects: next }, refresh );
	};
	
	const changeToc = ( next: typeof toc ) => {
		setCanvasToc( tocRuntimeConfig( next ) );
		change( { toc: next }, false );
	};
	const tocLabel = _x( 'Table of contents', 'page options field', 'blubiq' );
	const switches: [
		'scrollTop' | 'cursor' | 'readingBar',
		string,
		string,
		string[],
	][] = [
		[
			'scrollTop',
			__( 'Back to top', 'blubiq' ),
			__(
				'The button that takes you back to the top of the page. “As per site” follows Site settings › Global effects › Back to top; “No” hides it only here; “Custom” turns it on for this page with position, appearance and behavior chosen here, even if it’s off on the site.',
				'blubiq'
			),
			[
				__(
					'On long pages, where going back to the top with the scroll wheel is awkward.',
					'blubiq'
				),
				__(
					'Turn it off on short pages or where it covers something at the bottom.',
					'blubiq'
				),
			],
		],
		[
			'cursor',
			__( 'Custom cursor', 'blubiq' ),
			__(
				'A dot and a ring in place of the mouse arrow: they follow the pointer and the ring grows over links and buttons. “Same as site” follows Site settings › Global effects › Custom cursor; “No” turns it off here; “Custom” turns it on in this page with the shape, sizes and color chosen here.',
				'blubiq'
			),
			[
				__(
					'On creative sites, portfolios and landing pages that want an extra touch.',
					'blubiq'
				),
				__(
					'Mouse only: it isn’t there on phones and tablets. Better not to use it on pages with long forms.',
					'blubiq'
				),
			],
		],
		[
			'readingBar',
			__( 'Reading progress bar', 'blubiq' ),
			__(
				'A thin bar at the top (or bottom) that fills as you scroll: it shows at a glance how much is left until the end of the page. “As per site” follows Site settings › Global effects › Reading progress bar; “No” turns it off here; “Custom” turns it on for this page with color, height and position chosen here.',
				'blubiq'
			),
			[
				__(
					'In posts and long guides, where it helps people keep reading.',
					'blubiq'
				),
				__( 'It’s not needed on short pages.', 'blubiq' ),
			],
		],
	];
	return (
		<>
			{ switches.map( ( [ key, label, what, when ] ) => (
				<PageEffectGroup
					key={ key }
					name={ key }
					title={ label }
					guide={
						<Guide title={ label } what={ what } when={ when } />
					}
					effects={ effects }
					change={ ( next, refresh ) =>
						change( next, refresh ?? true )
					}
				/>
			) ) }
			<Details
				className="zz-style__group zz-inspector__group zz-page-effect zz-page-effects"
				summaryClassName="zz-style__title"
				defaultOpen={ false }
				summary={ tocLabel }
				aside={
					<Guide
						title={ tocLabel }
						what={ __(
							'The list of the page’s headings (H2 and, if you want, H3 and H4) with links: one click takes you to the section, and while scrolling the heading in view is highlighted. It builds itself from the headings: if you change them, it changes too.',
							'blubiq'
						) }
						when={ [
							__(
								'Typical of long posts; also useful in guides, FAQ pages and pages with many sections.',
								'blubiq'
							),
							__(
								'At the top: a card before the section with the first heading. At the side: fixed on the right on wide screens, a pill at the bottom on phones.',
								'blubiq'
							),
							__(
								'Google sometimes shows “Jump to” links in results: clear headings help.',
								'blubiq'
							),
						] }
						note={ __(
							'It shows on the site, in the preview and also here on the editor page, where it updates as you write the headings. You need at least two headings.',
							'blubiq'
						) }
					/>
				}
			>
				<div className="zz-style__fields">
					<ToggleControl
						label={ __( 'Turn on the index', 'blubiq' ) }
						checked={ toc.enabled }
						disabled={ saving }
						onChange={ ( enabled ) =>
							changeToc( { ...toc, enabled } )
						}
					/>
					<Collapse open={ toc.enabled }>
						<div className="zz-page-effects__toc">
							<Select
								label={ __( 'Headings included', 'blubiq' ) }
								value={ toc.levels }
								options={ [
									{
										value: 'h2',
										label: __( 'H2 only', 'blubiq' ),
									},
									{
										value: 'h2-h3',
										label: __( 'H2 and H3', 'blubiq' ),
									},
									{
										value: 'h2-h4',
										label: __( 'H2, H3 and H4', 'blubiq' ),
									},
								] }
								onChange={ ( levels ) =>
									changeToc( {
										...toc,
										levels: levels as typeof toc.levels,
									} )
								}
							/>
							<Choice
								label={ __( 'Position', 'blubiq' ) }
								variant="segmented"
								allowUnset={ false }
								options={ [
									{
										value: 'top',
										label: _x(
											'At the top',
											'page options, top of page',
											'blubiq'
										),
									},
									{
										value: 'side',
										label: __( 'At the side', 'blubiq' ),
									},
								] }
								value={ toc.position }
								onChange={ ( position ) =>
									changeToc( {
										...toc,
										position:
											position as typeof toc.position,
									} )
								}
							/>
							<InfoTextControl
								label={ __( 'Table title', 'blubiq' ) }
								placeholder={ _x(
									'Table of contents',
									'page option, effects',
									'blubiq'
								) }
								value={ title ?? toc.title }
								onChange={ setTitle }
								onBlur={ () => {
									if (
										title !== null &&
										title !== toc.title
									) {
										changeToc( { ...toc, title } );
									}
									setTitle( null );
								} }
							/>
							<ToggleControl
								label={ __( 'Open at the start', 'blubiq' ) }
								checked={ toc.open }
								onChange={ ( open ) =>
									changeToc( { ...toc, open } )
								}
							/>
						</div>
					</Collapse>
				</div>
			</Details>
		</>
	);
}

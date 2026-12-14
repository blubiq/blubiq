










import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../ui/Button';
import { __, sprintf, _x } from '../i18n';
import { useEditorStore } from '../store';
import { Category, useCollapsed } from '../components/Category';
import { Icon } from '../ui/Icon';
import { openAskAi } from '../ui/AskAi';
import { getConfig, hasFeature } from '../config';
import { seoApi } from './api';
import {
	GUEST_FIELDS,
	isEmptySeoValue,
	rootSeo,
	seoAccess,
	seoGroupOf,
	type SeoGroup,
	seoValue,
	seoFieldOperation,
	withSeoValue,
} from './fields';
import { FeaturedImageBox } from './FeaturedImageBox';
import { SeoIcon } from './icons';
import {
	pageImageOf,
	pageImageSource,
	shownImage,
	useMediaUrl,
} from './images';
import { keepKeys } from './keys';
import { GooglePreview } from './Previews';
import {
	PageFields,
	SearchFields,
	SocialFields,
	type SeoFormContext,
} from './SeoForm';
import { seoConfig, useSeoStore } from './store';
import { resolveVariables } from './truncate';
import type { SeoFields, SeoMode, SeoPreview } from './types';
import { Skeleton } from '../ui/Loader';
import { ProLock } from '../ui/ProLock';
import { ProSlot } from '../proSlots';
import type { DocumentId } from '../api/types';

 
function OnGoogle() {
	const data = useSeoStore( ( s ) => s.data );
	const config = seoConfig();
	const status = data?.status;
	const links = data?.searchConsole;
	const signals: [ boolean, string, string ][] = status
		? [
				[
					status.indexable,
					__( 'Indexable', 'blubiq' ),
					__( 'Not indexable (noindex)', 'blubiq' ),
				],
				[
					status.inSitemap,
					__( 'In the sitemap', 'blubiq' ),
					__( 'Not in the sitemap', 'blubiq' ),
				],
				[
					status.inLlms,
					__( 'In llms.txt', 'blubiq' ),
					__( 'Not in llms.txt', 'blubiq' ),
				],
				[
					status.blogPublic,
					_x(
						'Site visible to search engines',
						'SEO panel, full wording',
						'blubiq'
					),
					__(
						'The site asks search engines not to index it (Settings › Reading)',
						'blubiq'
					),
				],
				[
					status.published,
					__( 'Published', 'blubiq' ),
					__( 'Not published yet: Google can’t see it', 'blubiq' ),
				],
			]
		: [];
	const external = (
		<span className="screen-reader-text">
			{ __( '(opens in a new tab)', 'blubiq' ) }
		</span>
	);
	const linkList: [ string | undefined, string ][] = [
		[ links?.inspect, __( 'Check on Google', 'blubiq' ) ],
		[
			links?.performance,
			_x( 'Performance', 'SEO panel, efficiency', 'blubiq' ),
		],
		[ links?.richResults, __( 'Rich results test', 'blubiq' ) ],
		[ data?.markdownUrl ?? undefined, __( 'Markdown version', 'blubiq' ) ],
	];
	return (
		<div className="zz-seo-google">
			<ProSlot
				name="seo.console"
				fallback={
					<ProLock
						feature="seo_console"
						title={ __( 'Search Console connected', 'blubiq' ) }
						text={ __(
							'Page indexing, clicks, impressions and position on Google, sitemap submitted, without leaving the editor.',
							'blubiq'
						) }
					/>
				}
			/>
			{ signals.length > 0 && (
				<ul className="zz-seo-google__status">
					{ signals.map( ( [ ok, yes, no ] ) => (
						<li key={ yes } className={ ok ? 'is-ok' : 'is-no' }>
							<SeoIcon name={ ok ? 'seo-ok' : 'seo-no' } />
							{ ok ? yes : no }
						</li>
					) ) }
				</ul>
			) }
			<ul className="zz-seo-google__links">
				{ linkList
					.filter( ( [ url ] ) => !! url )
					.map( ( [ url, label ] ) => (
						<li key={ label }>
							<a href={ url } target="_blank" rel="noreferrer">
								{ label }
								<SeoIcon name="seo-external" size={ 14 } />
								{ external }
							</a>
						</li>
					) ) }
			</ul>
			{ config?.canManage && config.settingsUrl && (
				<p className="zz-seo-google__settings">
					<a
						href={ config.settingsUrl }
						target="_blank"
						rel="noreferrer"
					>
						{ __( 'Site SEO settings', 'blubiq' ) }
						<SeoIcon name="seo-external" size={ 14 } />
						{ external }
					</a>
				</p>
			) }
		</div>
	);
}

 
function useGuestPreview(
	enabled: boolean,
	postId: DocumentId,
	fields: SeoFields,
	fallback: SeoPreview | undefined
): SeoPreview | undefined {
	const [ preview, setPreview ] = useState< SeoPreview | undefined >();
	const key = JSON.stringify( fields );
	useEffect( () => {
		if ( ! enabled ) {
			return;
		}
		const controller = new AbortController();
		const timer = setTimeout( () => {
			seoApi
				.preview(
					postId,
					fields as Record< string, unknown >,
					controller.signal
				)
				.then( ( result ) => setPreview( result.preview ) )
				.catch( () => {} );
		}, 500 );
		return () => {
			clearTimeout( timer );
			controller.abort();
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps -- I campi cambiano con la loro chiave.
	}, [ enabled, postId, key ] );
	return preview ?? fallback;
}

 
let riseDone = false;

 
const GROUP_ICONS: Record< SeoGroup, string > = {
	search: 'seo-search',
	social: 'seo-social',
	page: 'seo-page',
	issues: 'seo-tip',
	google: 'seo-google',
	speed: 'seo-speed',
};

export function SeoPanel() {
	const config = seoConfig()!;
	const rise = useRef( ! riseDone );
	useEffect( () => {
		riseDone = true;
	}, [] );
	 
	const riseAt = ( index: number ) =>
		rise.current
			? {
					className: 'zz-seo-rise',
					style: { '--zz-i': index } as React.CSSProperties,
				}
			: {};
	const data = useSeoStore( ( s ) => s.data );
	const loading = useSeoStore( ( s ) => s.loading );
	const dataError = useSeoStore( ( s ) => s.dataError );
	const analysis = useSeoStore( ( s ) => s.analysis );
	const focus = useSeoStore( ( s ) => s.focus );
	const close = useSeoStore( ( s ) => s.closePanel );
	const saveGuestField = useSeoStore( ( s ) => s.saveGuestField );
	const root = useEditorStore( ( s ) => s.document?.root );
	const level = useEditorStore( ( s ) => s.level );
	const apply = useEditorStore( ( s ) => s.apply );
	const postId = useEditorStore( ( s ) => s.postId );
	const [ live, setLive ] = useState< Record< string, string > >( {} );
	const [ isClosed, toggleGroup ] = useCollapsed(
		'seo',
		( key ) => key === 'page' || key === 'google' || key === 'speed'
	);
	const panel = useRef< HTMLElement >( null );

	const mode = data?.mode ?? config;
	const guest = mode.mode === 'guest';
	const rootFields = root?.props?.seo;
	const fields: SeoFields = useMemo(
		() => ( guest ? ( data?.fields ?? {} ) : rootSeo( root ) ),
		// eslint-disable-next-line react-hooks/exhaustive-deps -- Cambiano solo con i campi SEO.
		[ guest, data?.fields, rootFields ]
	);
	const inherited: SeoFields = data?.inherited ?? {};
	const bridgeFields = mode.fields ?? GUEST_FIELDS;

	
	const draft = useMemo(
		() =>
			Object.entries( live ).reduce(
				( all, [ path, value ] ) => withSeoValue( all, path, value ),
				fields
			),
		[ live, fields ]
	);
	const guestPreview = useGuestPreview(
		guest && mode.bridge && !! data,
		postId,
		draft,
		data?.preview
	);

	const variables = data?.variables ?? {};
	const resolve = ( template: string | undefined ) =>
		template?.trim() ? resolveVariables( template, variables ) : '';
	const shown = guest
		? {
				title: guestPreview?.title ?? '',
				description: guestPreview?.description ?? '',
				url: guestPreview?.url ?? '',
			}
		: {
				title:
					resolve( draft.title ) ||
					resolve( inherited.title ) ||
					( data?.preview.title ?? '' ),
				description:
					resolve( draft.description ) ||
					resolve( inherited.description ) ||
					( data?.preview.description ?? '' ),
				url: data?.preview.url ?? '',
			};
	const previewSource = guest ? guestPreview : data?.preview;
	
	
	const featured = useSeoStore( ( s ) => s.featured );
	const socialRef = draft.social?.image;
	const xRef = draft.social?.twitter?.image;
	const socialMedia = useMediaUrl( socialRef?.id );
	const xMedia = useMediaUrl( xRef?.id );
	const pageImage = pageImageOf(
		featured,
		previewSource?.pageImage,
		previewSource?.pageImageSource
	);
	const socialImage = shownImage( socialRef, socialMedia, pageImage );
	
	const social = {
		title:
			( guest
				? previewSource?.social?.title
				: resolve( draft.social?.title ) ) || shown.title,
		description:
			( guest
				? previewSource?.social?.description
				: resolve( draft.social?.description ) ) || shown.description,
		image: socialImage,
		
		defaultImage: pageImage,
		defaultSource: pageImageSource(
			featured,
			pageImage,
			previewSource?.pageImageSource
		),
	};
	
	const x = {
		title: resolve( draft.social?.twitter?.title ) || social.title,
		description:
			resolve( draft.social?.twitter?.description ) || social.description,
		image: shownImage( xRef, xMedia, socialImage ),
	};

	const ctx: SeoFormContext = {
		fields,
		inherited,
		guest,
		plugin: mode.plugin,
		shown,
		social,
		x,
		taxonomies: guest ? [] : ( data?.taxonomies ?? [] ),
		access: ( path ) => {
			if (
				guest &&
				( ! mode.bridge || ! bridgeFields.includes( path ) )
			) {
				return 'hidden';
			}
			return seoAccess( level, guest ? undefined : root, path );
		},
		onInput: ( path, value ) =>
			setLive( ( current ) =>
				current[ path ] === value
					? current
					: { ...current, [ path ]: value }
			),
		change: ( path, value, label ) => {
			
			const current = seoValue( fields, path );
			if (
				( isEmptySeoValue( current ) && isEmptySeoValue( value ) ) ||
				JSON.stringify( current ) === JSON.stringify( value )
			) {
				return;
			}
			if ( guest ) {
				void saveGuestField( path, value );
				return;
			}
			if ( ! root ) {
				return;
			}
			void apply(
				[ seoFieldOperation( root.id, path, value ) ],
				sprintf(
					/* translators: %s: Name of the changed field. */
					__( 'Changed: %s', 'blubiq' ),
					label
				)
			).catch( () => {} );
		},
	};

	
	useEffect( () => {
		
		if ( ! focus || ! /^[\w.-]+$/.test( focus.field ) ) {
			return;
		}
		const group: SeoGroup = seoGroupOf( focus.field );
		const opening = isClosed( group );
		if ( opening ) {
			toggleGroup( group );
		}
		let tries = 0;
		let frame = 0;
		let timer = 0;
		const attempt = () => {
			const target = panel.current?.querySelector< HTMLElement >(
				focus.field === 'issues'
					? '[data-seo-group="issues"]'
					: `[data-seo-field="${ focus.field }"]`
			);
			if ( ! target ) {
				if ( ++tries < 30 ) {
					frame = requestAnimationFrame( attempt );
				}
				return;
			}
			
			target.scrollIntoView?.( {
				block: focus.field === 'issues' ? 'start' : 'center',
				behavior: 'smooth',
			} );
			target.classList.add( 'zz-seo-target' );
			window.setTimeout(
				() => target.classList.remove( 'zz-seo-target' ),
				2000
			);
			target
				.querySelector< HTMLElement >(
					focus.field === 'issues'
						? 'h3 button'
						: 'input, textarea, select, button'
				)
				?.focus( { preventScroll: true } );
		};
		
		timer = window.setTimeout(
			() => {
				frame = requestAnimationFrame( attempt );
			},
			opening ? 340 : 0
		);
		return () => {
			window.clearTimeout( timer );
			cancelAnimationFrame( frame );
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps -- Solo a ogni nuova richiesta.
	}, [ focus?.seq ] );

	const group = (
		key: SeoGroup,
		label: string,
		children: React.ReactNode,
		count?: number
	) => (
		<div
			data-seo-group={ key }
			{ ...riseAt(
				[
					'search',
					'social',
					'page',
					'issues',
					'google',
					'speed',
				].indexOf( key ) + 2
			) }
		>
			<Category
				label={ label }
				icon={ <SeoIcon name={ GROUP_ICONS[ key ] } size={ 16 } /> }
				open={ ! isClosed( key ) }
				onToggle={ () => toggleGroup( key ) }
				count={ count }
			>
				{ children }
			</Category>
		</div>
	);

	const canEdit = ! guest || mode.bridge;
	const issues = analysis?.issues ?? [];

	return (
		
		// eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
		<aside
			ref={ panel }
			className="zz-panel zz-panel--right zz-seo"
			aria-label={ __( 'SEO', 'blubiq' ) }
			onKeyDown={ keepKeys }
		>
			<div
				className={ `zz-structure__head${
					rise.current ? ' zz-seo-rise' : ''
				}` }
			>
				<h2 className="zz-structure__title">
					{ __( 'SEO', 'blubiq' ) }
				</h2>
				<Button
					className="zz-structure__close"
					icon={ <Icon name="x" /> }
					label={ __( 'Close SEO', 'blubiq' ) }
					onClick={ close }
				/>
			</div>

			{ guest && (
				<p className="zz-seo-notice">
					{ mode.bridge
						? sprintf(
								/* translators: %s: SEO plugin name, e.g. Yoast SEO. */
								__(
									'The site’s SEO is handled by %s: here you edit its fields, which are saved right away.',
									'blubiq'
								),
								mode.pluginName
							)
						: sprintf(
								/* translators: %s: SEO plugin name. */
								__(
									'The site’s SEO is handled by %s: its fields are edited in the plugin. Here you find the page analysis.',
									'blubiq'
								),
								mode.pluginName
							) }
				</p>
			) }

			<ProSlot< { guest: boolean; mode: SeoMode } >
				name="seo.score"
				guest={ guest }
				mode={ mode }
				fallback={
					<ProLock
						feature="seo_analysis"
						title={ __( 'Page SEO analysis', 'blubiq' ) }
						text={ __(
							'Score from 0 to 100 per category, suggestions with “Fix”, marks on the canvas and internal links to add.',
							'blubiq'
						) }
					/>
				}
			/>

			{ dataError && (
				<p className="zz-seo-notice is-error" role="alert">
					{ dataError }
				</p>
			) }
			{ loading && ! data && <Skeleton shape="form" count={ 4 } /> }

			{ group(
				'search',
				__( 'Result on Google', 'blubiq' ),
				<div className="zz-seo-group">
					<GooglePreview
						title={ shown.title }
						description={ shown.description }
						url={ shown.url }
						siteName={ previewSource?.siteName ?? '' }
						displayUrl={ previewSource?.displayUrl ?? '' }
						favicon={ previewSource?.favicon }
						thumbnail={ featured?.url || null }
					/>
					<FeaturedImageBox />
					{ canEdit && <SearchFields ctx={ ctx } /> }
					{ canEdit && hasFeature( 'ai' ) && (
						
						<Button
							variant="secondary"
							size="compact"
							className="zz-ask-ai-button"
							onClick={ () =>
								openAskAi(
									{
										name: 'seo-meta',
										args: { post: postId },
									},
									getConfig().ai
								)
							}
						>
							<Icon name="sparkles" size={ 14 } />
							{ __( 'Write title and meta with AI', 'blubiq' ) }
						</Button>
					) }
				</div>
			) }
			{ canEdit &&
				group(
					'social',
					__( 'Social preview', 'blubiq' ),
					<div className="zz-seo-group">
						<SocialFields ctx={ ctx } />
					</div>
				) }
			{ canEdit &&
				group(
					'page',
					__( 'Page and indexing', 'blubiq' ),
					<div className="zz-seo-group">
						<PageFields ctx={ ctx } />
					</div>
				) }
			{ config.analysis &&
				group(
					'issues',
					__( 'Suggestions', 'blubiq' ),
					<ProSlot name="seo.analysis" fallback={ null } />,
					analysis ? issues.length : undefined
				) }
			{ group( 'google', __( 'On Google', 'blubiq' ), <OnGoogle /> ) }
			{ group(
				'speed',
				__( 'Speed', 'blubiq' ),
				
				isClosed( 'speed' ) ? null : (
					<ProSlot
						name="seo.speed"
						fallback={
							<ProLock
								feature="seo_speed"
								title={ _x(
									'Speed tests',
									'SEO panel wording',
									'blubiq'
								) }
								text={ __(
									'Page PageSpeed on desktop and mobile, with Core Web Vitals and Google’s recommendations.',
									'blubiq'
								) }
							/>
						}
					/>
				)
			) }
		</aside>
	);
}

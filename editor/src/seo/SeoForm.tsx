





import { useEffect, useMemo, useState } from 'react';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { TagField } from '../ui/TagField';
import { ToggleControl } from '../ui/Switch';
import { Choice } from '../ui/controls';
import { Details } from '../ui/Collapse';
import { __, _n, sprintf, _x } from '../i18n';
import type { Access } from '../document/permissions';
import { chooseMedia } from '../inspector/media';
import { LockedField } from '../inspector/LockedField';
import {
	canonicalError,
	DESCRIPTION_RANGE,
	descriptionTone,
	EXTRA_SCHEMA_MAX,
	extraSchemaText,
	type LengthTone,
	parseExtraSchema,
	parseList,
	robotsNumber,
	seoValue,
	titleTone,
	titleVariables,
	toggleValue,
} from './fields';
import { SeoIcon } from './icons';
import { hasOwnImage, type PageImageSource, rememberMedia } from './images';
import {
	articleTypeOptions,
	pageTypeOptions,
	schemaTypeOptions,
} from './labels';
import { SeoTextField } from './SeoTextField';
import { ProSlot } from '../proSlots';
import { ProLock } from '../ui/ProLock';
import { SocialPreview, XPreview } from './Previews';
import { useSeoStore } from './store';
import { canvasMeasure, GOOGLE_FONTS, GOOGLE_LIMITS } from './truncate';
import type {
	ImageRef,
	SeoFields,
	SeoPreviewImage,
	SeoTaxonomyChoice,
} from './types';

export interface SeoFormContext {
	fields: SeoFields;
	inherited: SeoFields;
	 
	access: ( path: string ) => Access;
	change: ( path: string, value: unknown, label: string ) => void;
	 
	onInput: ( path: string, value: string ) => void;
	guest: boolean;
	 
	plugin: string;
	 
	shown: { title: string; description: string; url: string };
	social: {
		title: string;
		description: string;
		 
		image?: SeoPreviewImage | null;
		 
		defaultImage?: SeoPreviewImage | null;
		 
		defaultSource: PageImageSource;
	};
	 
	taxonomies: SeoTaxonomyChoice[];
	 
	x: {
		title: string;
		description: string;
		image?: SeoPreviewImage | null;
	};
}

 
type SuggestProps = {
	field: 'title' | 'description';
	onPick: ( value: string ) => void;
};

 
type SchemaGeneratorProps = {
	nodes: Record< string, unknown >[];
	prefill: {
		title?: string;
		description?: string;
		url?: string;
		image?: string;
	};
	check: ( nodes: Record< string, unknown >[] ) => string | null;
	onChange: ( nodes: Record< string, unknown >[] ) => void;
};

 
function Gate( {
	ctx,
	path,
	children,
}: {
	ctx: SeoFormContext;
	path: string;
	children: React.ReactNode;
} ) {
	const access = ctx.access( path );
	if ( access === 'hidden' ) {
		return null;
	}
	return (
		<LockedField locked={ access === 'locked' }>{ children }</LockedField>
	);
}

 
function LengthMeter( {
	tone,
	fill,
	text,
}: {
	tone: LengthTone;
	fill: number;
	text: string;
} ) {
	return (
		<span className={ `zz-seo-meter is-${ tone }` }>
			<span className="zz-seo-meter__bar" aria-hidden="true">
				<span
					style={ {
						width: `${ Math.round( Math.min( 1, fill ) * 100 ) }%`,
					} }
				/>
			</span>
			<span className="zz-seo-meter__text">{ text }</span>
		</span>
	);
}

const str = ( value: unknown ) => ( typeof value === 'string' ? value : '' );

 
const tagPhrase = ( value: string ) =>
	value.replace( /\s+/g, ' ' ).trim().slice( 0, 120 );

 
function ResetLink( {
	show,
	label,
	onClick,
}: {
	show: boolean;
	label: string;
	onClick: () => void;
} ) {
	if ( ! show ) {
		return null;
	}
	return (
		<button
			type="button"
			className="zz-seo-field__reset"
			onClick={ onClick }
		>
			{ label }
		</button>
	);
}

export function SearchFields( { ctx }: { ctx: SeoFormContext } ) {
	const measureTitle = useMemo(
		() => canvasMeasure( GOOGLE_FONTS.title ),
		[]
	);
	const titleWidth = Math.round( measureTitle( ctx.shown.title ) );
	const tTone = titleTone( titleWidth, GOOGLE_LIMITS.title );
	const titleText = {
		empty: __( 'Empty: the site template applies.', 'blubiq' ),
		short: __( 'Short: add a few useful words.', 'blubiq' ),
		good: __( 'Just right.', 'blubiq' ),
		long: __( 'Too long: Google cuts it.', 'blubiq' ),
	}[ tTone ];
	const length = ctx.shown.description.length;
	const dTone = descriptionTone( length );
	const descriptionText = {
		empty: __(
			'Empty: Google takes a piece of text from the page.',
			'blubiq'
		),
		short: sprintf(
			/* translators: 1: Minimum, 2: Maximum recommended characters. */
			__( 'Short: better between %1$d and %2$d characters.', 'blubiq' ),
			DESCRIPTION_RANGE.min,
			DESCRIPTION_RANGE.max
		),
		good: __( 'Just right.', 'blubiq' ),
		long: __( 'Long: Google cuts it.', 'blubiq' ),
	}[ dTone ];
	const variableNames = {
		title: __( 'Title', 'blubiq' ),
		sep: __( 'Separator', 'blubiq' ),
		site: __( 'Site name', 'blubiq' ),
	};
	const variables = titleVariables( ctx.guest ? ctx.plugin : '' ).map(
		( variable ) => ( {
			token: variable.token,
			label: variableNames[ variable.name ],
		} )
	);

	return (
		<>
			<Gate ctx={ ctx } path="title">
				<SeoTextField
					field="title"
					label={ __( 'Title in search results', 'blubiq' ) }
					value={ str( ctx.fields.title ) }
					placeholder={ str( ctx.inherited.title ) }
					maxLength={ 300 }
					variables={ variables }
					onInput={ ( value ) => ctx.onInput( 'title', value ) }
					onChange={ ( value ) =>
						ctx.change(
							'title',
							value.trim(),
							__( 'SEO title', 'blubiq' )
						)
					}
					help={
						<LengthMeter
							tone={ tTone }
							fill={ titleWidth / GOOGLE_LIMITS.title }
							text={ `${ sprintf(
								/* translators: 1: Title width, 2: Maximum width, in pixels. */
								__( '%1$d px of %2$d.', 'blubiq' ),
								titleWidth,
								GOOGLE_LIMITS.title
							) } ${ titleText }` }
						/>
					}
				/>
				{ ! ctx.guest && (
					
					<ProSlot< SuggestProps >
						name="seo.suggest"
						field="title"
						onPick={ ( value: string ) =>
							ctx.change(
								'title',
								value,
								__( 'SEO title', 'blubiq' )
							)
						}
						fallback={ null }
					/>
				) }
			</Gate>
			<Gate ctx={ ctx } path="description">
				<SeoTextField
					field="description"
					multiline
					label={ __( 'Description', 'blubiq' ) }
					value={ str( ctx.fields.description ) }
					placeholder={ str( ctx.inherited.description ) }
					maxLength={ 600 }
					onInput={ ( value ) => ctx.onInput( 'description', value ) }
					onChange={ ( value ) =>
						ctx.change(
							'description',
							value.trim(),
							__( 'SEO description', 'blubiq' )
						)
					}
					help={
						<LengthMeter
							tone={ dTone }
							fill={ length / ( DESCRIPTION_RANGE.max + 30 ) }
							text={ `${ sprintf(
								/* translators: %d: Number of characters. */
								_n(
									'%d character.',
									'%d characters.',
									length,
									'blubiq'
								),
								length
							) } ${ descriptionText }` }
						/>
					}
				/>
				{ ! ctx.guest && (
					<ProSlot< SuggestProps >
						name="seo.suggest"
						field="description"
						onPick={ ( value: string ) =>
							ctx.change(
								'description',
								value,
								__( 'SEO description', 'blubiq' )
							)
						}
						fallback={ null }
					/>
				) }
			</Gate>
			<Gate ctx={ ctx } path="keyphrase">
				<SeoTextField
					field="keyphrase"
					label={ __( 'Focus keyphrase', 'blubiq' ) }
					help={ __(
						'The words people search on Google to find this page.',
						'blubiq'
					) }
					value={ str( ctx.fields.keyphrase ) }
					maxLength={ 120 }
					onChange={ ( value ) =>
						ctx.change(
							'keyphrase',
							value.trim(),
							__( 'Focus keyphrase', 'blubiq' )
						)
					}
				/>
			</Gate>
			<Gate ctx={ ctx } path="keyphrases">
				<div className="zz-seo-field" data-seo-field="keyphrases">
					<TagField
						phrases
						label={ __( 'Secondary key phrases', 'blubiq' ) }
						help={ __(
							'Type a phrase and press Enter or comma: it becomes a badge. At most 5.',
							'blubiq'
						) }
						values={ ctx.fields.keyphrases ?? [] }
						normalize={ tagPhrase }
						max={ 5 }
						onChange={ ( values ) =>
							ctx.change(
								'keyphrases',
								parseList( values.join( ',' ), 5 ),
								__( 'Secondary key phrases', 'blubiq' )
							)
						}
					/>
				</div>
			</Gate>
			<Gate ctx={ ctx } path="synonyms">
				<div className="zz-seo-field" data-seo-field="synonyms">
					<TagField
						phrases
						label={ __( 'Synonyms', 'blubiq' ) }
						help={ __(
							'Separated by commas, each becomes a badge: the analysis counts them like the focus keyphrase. At most 10.',
							'blubiq'
						) }
						values={ ctx.fields.synonyms ?? [] }
						normalize={ tagPhrase }
						max={ 10 }
						onChange={ ( values ) =>
							ctx.change(
								'synonyms',
								parseList( values.join( ',' ), 10 ),
								__( 'Synonyms', 'blubiq' )
							)
						}
					/>
				</div>
			</Gate>
		</>
	);
}






function SeoImageField( {
	ctx,
	path,
	label,
	shown,
	inherited,
	help,
	resetLabel,
}: {
	ctx: SeoFormContext;
	path: string;
	label: string;
	 
	shown: SeoPreviewImage | null | undefined;
	 
	inherited: string;
	help: string;
	resetLabel: string;
} ) {
	const own = hasOwnImage( seoValue( ctx.fields, path ) as ImageRef );
	const src =
		shown?.url && ! shown.url.startsWith( 'placeholder:' )
			? shown.url
			: null;
	const pick = async () => {
		const media = await chooseMedia(
			sprintf(
				/* translators: %s: Field name, e.g. Social image. */
				__( 'Choose: %s', 'blubiq' ),
				label
			)
		);
		if ( media ) {
			
			rememberMedia( media.id, media.url );
			ctx.change( path, { id: media.id }, label );
		}
	};
	return (
		<div className="zz-seo-field zz-seo-image" data-seo-field={ path }>
			<span className="zz-field__label">{ label }</span>
			<div className="zz-seo-image__row">
				<span className="zz-seo-image__thumb">
					{ src ? (
						<img src={ src } alt="" />
					) : (
						<SeoIcon name="seo-image" size={ 20 } />
					) }
				</span>
				<span className="zz-seo-image__info">
					<span className="zz-seo-image__source">
						{ own
							? __( 'Chosen for this page', 'blubiq' )
							: inherited }
					</span>
					<Button
						variant="secondary"
						size="compact"
						onClick={ () => void pick() }
					>
						{ own
							? __( 'Change image', 'blubiq' )
							: __( 'Choose another image', 'blubiq' ) }
					</Button>
				</span>
			</div>
			<p className="zz-seo-field__help">{ help }</p>
			<ResetLink
				show={ own }
				label={ resetLabel }
				onClick={ () => ctx.change( path, undefined, label ) }
			/>
		</div>
	);
}

 
function XFields( { ctx }: { ctx: SeoFormContext } ) {
	const reset = __( 'Reset to same as social', 'blubiq' );
	const titleLabel = __( 'Title for X', 'blubiq' );
	const descriptionLabel = __( 'Description for X', 'blubiq' );
	return (
		<>
			<XPreview
				title={ ctx.x.title }
				description={ ctx.x.description }
				url={ ctx.shown.url }
				image={ ctx.x.image }
			/>
			<Gate ctx={ ctx } path="social.twitter.title">
				<SeoTextField
					field="social.twitter.title"
					label={ titleLabel }
					placeholder={ ctx.social.title }
					value={ str(
						seoValue( ctx.fields, 'social.twitter.title' )
					) }
					maxLength={ 300 }
					onInput={ ( value ) =>
						ctx.onInput( 'social.twitter.title', value )
					}
					onChange={ ( value ) =>
						ctx.change( 'social.twitter.title', value, titleLabel )
					}
					help={ __( 'Empty: the social title applies.', 'blubiq' ) }
				/>
				<ResetLink
					show={
						!! str( seoValue( ctx.fields, 'social.twitter.title' ) )
					}
					label={ reset }
					onClick={ () =>
						ctx.change( 'social.twitter.title', '', titleLabel )
					}
				/>
			</Gate>
			<Gate ctx={ ctx } path="social.twitter.description">
				<SeoTextField
					field="social.twitter.description"
					multiline
					label={ descriptionLabel }
					placeholder={ ctx.social.description }
					value={ str(
						seoValue( ctx.fields, 'social.twitter.description' )
					) }
					maxLength={ 600 }
					onInput={ ( value ) =>
						ctx.onInput( 'social.twitter.description', value )
					}
					onChange={ ( value ) =>
						ctx.change(
							'social.twitter.description',
							value,
							descriptionLabel
						)
					}
					help={ __(
						'Empty: the social description applies. In the large card X doesn’t show it, but other apps read it.',
						'blubiq'
					) }
				/>
				<ResetLink
					show={
						!! str(
							seoValue( ctx.fields, 'social.twitter.description' )
						)
					}
					label={ reset }
					onClick={ () =>
						ctx.change(
							'social.twitter.description',
							'',
							descriptionLabel
						)
					}
				/>
			</Gate>
			<Gate ctx={ ctx } path="social.twitter.image">
				<SeoImageField
					ctx={ ctx }
					path="social.twitter.image"
					label={ __( 'Image for X', 'blubiq' ) }
					shown={ ctx.x.image }
					inherited={ __( 'Same as social', 'blubiq' ) }
					help={ __(
						'1200 × 630 px, as for social. Empty: the social image applies.',
						'blubiq'
					) }
					resetLabel={ reset }
				/>
			</Gate>
		</>
	);
}

const X_PATHS = [
	'social.twitter.title',
	'social.twitter.description',
	'social.twitter.image',
];

type SocialTab = 'social' | 'x';

 
export function SocialFields( { ctx }: { ctx: SeoFormContext } ) {
	const [ tab, setTab ] = useState< SocialTab >( 'social' );
	const focus = useSeoStore( ( s ) => s.focus );
	const hasX = X_PATHS.some( ( path ) => ctx.access( path ) !== 'hidden' );
	
	useEffect( () => {
		if ( focus?.field.startsWith( 'social.twitter' ) ) {
			setTab( 'x' );
		} else if ( focus?.field.startsWith( 'social' ) ) {
			setTab( 'social' );
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps -- Solo a ogni nuova richiesta.
	}, [ focus?.seq ] );
	const current = hasX ? tab : 'social';
	return (
		<>
			{ hasX && (
				<div className="zz-seo-preview__devices">
					<Choice
						variant="segmented"
						hideLabel
						allowUnset={ false }
						label={ __( 'Preview and fields for', 'blubiq' ) }
						options={ [
							{
								value: 'social',
								label: __( 'Social', 'blubiq' ),
							},
							{
								value: 'x',
								label: __( 'X (formerly Twitter)', 'blubiq' ),
							},
						] }
						value={ current }
						onChange={ ( next ) => setTab( next as SocialTab ) }
					/>
				</div>
			) }
			{ current === 'x' ? (
				<XFields ctx={ ctx } />
			) : (
				<OpenGraphFields ctx={ ctx } />
			) }
		</>
	);
}

 
function OpenGraphFields( { ctx }: { ctx: SeoFormContext } ) {
	return (
		<>
			<SocialPreview
				title={ ctx.social.title }
				description={ ctx.social.description }
				url={ ctx.shown.url }
				image={ ctx.social.image }
			/>
			<Gate ctx={ ctx } path="social.title">
				<SeoTextField
					field="social.title"
					label={ __( 'Social title', 'blubiq' ) }
					placeholder={ ctx.shown.title }
					value={ str( seoValue( ctx.fields, 'social.title' ) ) }
					maxLength={ 300 }
					onInput={ ( value ) =>
						ctx.onInput( 'social.title', value )
					}
					onChange={ ( value ) =>
						ctx.change(
							'social.title',
							value,
							__( 'Social title', 'blubiq' )
						)
					}
					help={ __(
						'Empty: the search result title applies.',
						'blubiq'
					) }
				/>
				<ResetLink
					show={ !! str( seoValue( ctx.fields, 'social.title' ) ) }
					label={ __( 'Reset to same as search', 'blubiq' ) }
					onClick={ () =>
						ctx.change(
							'social.title',
							'',
							__( 'Social title', 'blubiq' )
						)
					}
				/>
			</Gate>
			<Gate ctx={ ctx } path="social.description">
				<SeoTextField
					field="social.description"
					multiline
					label={ __( 'Social description', 'blubiq' ) }
					placeholder={ ctx.shown.description }
					value={ str(
						seoValue( ctx.fields, 'social.description' )
					) }
					maxLength={ 600 }
					onInput={ ( value ) =>
						ctx.onInput( 'social.description', value )
					}
					onChange={ ( value ) =>
						ctx.change(
							'social.description',
							value,
							__( 'Social description', 'blubiq' )
						)
					}
					help={ __(
						'Empty: the search result description applies.',
						'blubiq'
					) }
				/>
				<ResetLink
					show={
						!! str( seoValue( ctx.fields, 'social.description' ) )
					}
					label={ __( 'Reset to same as search', 'blubiq' ) }
					onClick={ () =>
						ctx.change(
							'social.description',
							'',
							__( 'Social description', 'blubiq' )
						)
					}
				/>
			</Gate>
			<Gate ctx={ ctx } path="social.image">
				<SeoImageField
					ctx={ ctx }
					path="social.image"
					label={ __( 'Social image', 'blubiq' ) }
					shown={ ctx.social.image }
					inherited={
						{
							featured: __( 'Page featured image', 'blubiq' ),
							page: __( 'Page or site image', 'blubiq' ),
							none: __( 'No image', 'blubiq' ),
						}[ ctx.social.defaultSource ]
					}
					help={ __(
						'1200 × 630 px. Empty: on pages the first image on the page applies, on posts the featured one; if missing, the site’s.',
						'blubiq'
					) }
					resetLabel={
						ctx.social.defaultSource === 'featured'
							? __( 'Use the featured image', 'blubiq' )
							: __( 'Reset to same as page', 'blubiq' )
					}
				/>
			</Gate>
		</>
	);
}

export function PageFields( { ctx }: { ctx: SeoFormContext } ) {
	const robots = ctx.fields.robots ?? {};
	const inheritedIndex = ctx.inherited.robots?.index ?? true;
	const inheritedFollow = ctx.inherited.robots?.follow ?? true;
	const index = robots.index ?? inheritedIndex;
	const follow = robots.follow ?? inheritedFollow;
	return (
		<>
			<Gate ctx={ ctx } path="pageType">
				<div className="zz-seo-field" data-seo-field="pageType">
					<Select
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Page type', 'blubiq' ) }
						help={ __(
							'Decides the sections we recommend adding.',
							'blubiq'
						) }
						value={ ctx.fields.pageType ?? '' }
						options={ [
							{
								value: '',
								label: __( 'Automatic', 'blubiq' ),
							},
							...pageTypeOptions(),
						] }
						onChange={ ( value ) =>
							ctx.change(
								'pageType',
								value || undefined,
								__( 'Page type', 'blubiq' )
							)
						}
					/>
				</div>
			</Gate>
			<Gate ctx={ ctx } path="schemaType">
				<div className="zz-seo-field" data-seo-field="schemaType">
					<Select
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Type for structured data', 'blubiq' ) }
						help={ __(
							'How the page presents itself to Google (schema.org).',
							'blubiq'
						) }
						value={ ctx.fields.schemaType ?? '' }
						options={ [
							{
								value: '',
								label: ctx.inherited.schemaType
									? sprintf(
											/* translators: %s: Default schema.org type, e.g. WebPage. */
											__( 'Automatic (%s)', 'blubiq' ),
											ctx.inherited.schemaType
										)
									: __( 'Automatic', 'blubiq' ),
							},
							...schemaTypeOptions(),
						] }
						onChange={ ( value ) =>
							ctx.change(
								'schemaType',
								value || undefined,
								__( 'Type for structured data', 'blubiq' )
							)
						}
					/>
				</div>
			</Gate>
			<ArticleFields ctx={ ctx } />
			<Gate ctx={ ctx } path="canonical">
				<SeoTextField
					field="canonical"
					label={ __( 'Canonical URL', 'blubiq' ) }
					help={ __(
						'Empty: this page’s address. Change it only if the text is copied from another page.',
						'blubiq'
					) }
					placeholder={ ctx.shown.url }
					value={ str( ctx.fields.canonical ) }
					maxLength={ 2048 }
					validate={ ( value ) =>
						canonicalError( value )
							? __(
									'Enter a full address, starting with https://',
									'blubiq'
								)
							: null
					}
					onChange={ ( value ) =>
						ctx.change(
							'canonical',
							value.trim(),
							__( 'Canonical URL', 'blubiq' )
						)
					}
				/>
			</Gate>
			<Gate ctx={ ctx } path="robots.index">
				<div className="zz-seo-field" data-seo-field="robots.index">
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Show in search results', 'blubiq' ) }
						help={
							index
								? undefined
								: __(
										'The page doesn’t appear on Google and is left out of the sitemap and llms.txt.',
										'blubiq'
									)
						}
						checked={ index }
						onChange={ ( next ) =>
							ctx.change(
								'robots.index',
								toggleValue( next, inheritedIndex ),
								__( 'Show in search results', 'blubiq' )
							)
						}
					/>
				</div>
			</Gate>
			<Gate ctx={ ctx } path="robots.follow">
				<div className="zz-seo-field" data-seo-field="robots.follow">
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Follow links', 'blubiq' ) }
						help={ __(
							'Off: search engines don’t follow this page’s links.',
							'blubiq'
						) }
						checked={ follow }
						onChange={ ( next ) =>
							ctx.change(
								'robots.follow',
								toggleValue( next, inheritedFollow ),
								__( 'Follow links', 'blubiq' )
							)
						}
					/>
				</div>
			</Gate>
			<RobotsMore ctx={ ctx } />
			<Gate ctx={ ctx } path="breadcrumbTitle">
				<SeoTextField
					field="breadcrumbTitle"
					label={ __( 'Breadcrumb title', 'blubiq' ) }
					info={ __(
						'The breadcrumb is the path showing where the page is, for example Home › Services › Page. This is the name the page appears under in the path, on the site and in Google results. If you leave it empty, the page title is used.',
						'blubiq'
					) }
					help={ __(
						'Shorter than the title, e.g. “Services”.',
						'blubiq'
					) }
					value={ str( ctx.fields.breadcrumbTitle ) }
					maxLength={ 80 }
					onChange={ ( value ) =>
						ctx.change(
							'breadcrumbTitle',
							value.trim(),
							__( 'Breadcrumb title', 'blubiq' )
						)
					}
				/>
			</Gate>
			<Gate ctx={ ctx } path="cornerstone">
				<div className="zz-seo-field" data-seo-field="cornerstone">
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Main content', 'blubiq' ) }
						help={ __(
							'For the site’s most important pages: they come first in llms.txt and in internal link suggestions.',
							'blubiq'
						) }
						checked={ !! ctx.fields.cornerstone }
						onChange={ ( next ) =>
							ctx.change(
								'cornerstone',
								next || undefined,
								__( 'Main content', 'blubiq' )
							)
						}
					/>
				</div>
			</Gate>
			<Gate ctx={ ctx } path="llms">
				<div className="zz-seo-field" data-seo-field="llms">
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'In llms.txt', 'blubiq' ) }
						help={ __(
							'The file that helps AI search engines (ChatGPT, Gemini, Claude…) understand the site.',
							'blubiq'
						) }
						checked={ ctx.fields.llms !== false }
						onChange={ ( next ) =>
							ctx.change(
								'llms',
								next ? undefined : false,
								__( 'In llms.txt', 'blubiq' )
							)
						}
					/>
				</div>
			</Gate>
			<ExtraSchemaField ctx={ ctx } />
		</>
	);
}








function ArticleFields( { ctx }: { ctx: SeoFormContext } ) {
	const inherited = ctx.inherited.articleType;
	return (
		<>
			<Gate ctx={ ctx } path="articleType">
				<div className="zz-seo-field" data-seo-field="articleType">
					<Select
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Article type', 'blubiq' ) }
						help={ __(
							'For Google: blog post, news, technical article… On a page it adds the article to the structured data.',
							'blubiq'
						) }
						value={ ctx.fields.articleType ?? '' }
						options={ [
							{
								value: '',
								label: inherited
									? sprintf(
											/* translators: %s: Default schema.org type, e.g. Article. */
											__( 'Automatic (%s)', 'blubiq' ),
											inherited
										)
									: __( 'Automatic (none)', 'blubiq' ),
							},
							...articleTypeOptions(),
						] }
						onChange={ ( value ) =>
							ctx.change(
								'articleType',
								value || undefined,
								__( 'Article type', 'blubiq' )
							)
						}
					/>
				</div>
			</Gate>
			{ ctx.taxonomies.map( ( choice ) => {
				const path = `primaryTerms.${ choice.taxonomy }`;
				const label = sprintf(
					/* translators: %s: Taxonomy name in the singular, e.g. Category. */
					__( 'Primary %s', 'blubiq' ),
					choice.label
				);
				return (
					<Gate key={ choice.taxonomy } ctx={ ctx } path={ path }>
						<div className="zz-seo-field" data-seo-field={ path }>
							<Select
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={ label }
								help={ __(
									'In breadcrumbs, in the {category} variable, in the structured data and in the addresses of posts with the category.',
									'blubiq'
								) }
								value={ String(
									ctx.fields.primaryTerms?.[
										choice.taxonomy
									] ?? ''
								) }
								options={ [
									{
										value: '',
										label: __( 'The first one', 'blubiq' ),
									},
									...choice.terms.map( ( term ) => ( {
										value: String( term.id ),
										label: term.name,
									} ) ),
								] }
								onChange={ ( value ) =>
									ctx.change(
										path,
										value ? Number( value ) : undefined,
										label
									)
								}
							/>
						</div>
					</Gate>
				);
			} ) }
		</>
	);
}







function RobotsMore( { ctx }: { ctx: SeoFormContext } ) {
	if ( ctx.access( 'robots.noarchive' ) === 'hidden' ) {
		return null;
	}
	const robots = ctx.fields.robots ?? {};
	const flags = [
		{
			key: 'noarchive' as const,
			label: __( 'Don’t show the cached copy', 'blubiq' ),
			help: __(
				'noarchive: search engines don’t show the saved version of the page.',
				'blubiq'
			),
		},
		{
			key: 'noimageindex' as const,
			label: __( 'Don’t index images', 'blubiq' ),
			help: __(
				'noimageindex: the page’s images don’t appear in Google Images.',
				'blubiq'
			),
		},
		{
			key: 'notranslate' as const,
			label: __( 'Don’t offer translation', 'blubiq' ),
			help: __(
				'notranslate: Google doesn’t offer to translate the page in results.',
				'blubiq'
			),
		},
	];
	const numberError = __(
		'Enter a whole number: -1 for no limit, 0 for none.',
		'blubiq'
	);
	const open = !! (
		robots.noarchive ||
		robots.noimageindex ||
		robots.notranslate ||
		robots.maxSnippet !== undefined ||
		robots.maxImagePreview ||
		robots.maxVideoPreview !== undefined
	);
	return (
		<Details
			defaultOpen={ open }
			chevron
			className="zz-seo-more"
			summary={ __( 'Other directives for search engines', 'blubiq' ) }
		>
			<div className="zz-seo-group">
				{ flags.map( ( flag ) => (
					<Gate
						key={ flag.key }
						ctx={ ctx }
						path={ `robots.${ flag.key }` }
					>
						<div
							className="zz-seo-field"
							data-seo-field={ `robots.${ flag.key }` }
						>
							<ToggleControl
								__nextHasNoMarginBottom
								label={ flag.label }
								help={ flag.help }
								checked={ !! robots[ flag.key ] }
								onChange={ ( next ) =>
									ctx.change(
										`robots.${ flag.key }`,
										next || undefined,
										flag.label
									)
								}
							/>
						</div>
					</Gate>
				) ) }
				<Gate ctx={ ctx } path="robots.maxSnippet">
					<SeoTextField
						field="robots.maxSnippet"
						label={ __( 'Maximum snippet length', 'blubiq' ) }
						help={ __(
							'Characters of the text under the title on Google. Empty: no limit.',
							'blubiq'
						) }
						value={
							robots.maxSnippet === undefined
								? ''
								: String( robots.maxSnippet )
						}
						maxLength={ 5 }
						validate={ ( value ) =>
							robotsNumber( value, -1, 1000 ) === null
								? numberError
								: null
						}
						onChange={ ( value ) =>
							ctx.change(
								'robots.maxSnippet',
								robotsNumber( value, -1, 1000 ),
								__( 'Maximum snippet length', 'blubiq' )
							)
						}
					/>
				</Gate>
				<Gate ctx={ ctx } path="robots.maxImagePreview">
					<div
						className="zz-seo-field"
						data-seo-field="robots.maxImagePreview"
					>
						<Select
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Image preview', 'blubiq' ) }
							value={ robots.maxImagePreview ?? '' }
							options={ [
								{
									value: '',
									label: __( 'Large (default)', 'blubiq' ),
								},
								{
									value: 'standard',
									label: __( 'Normal', 'blubiq' ),
								},
								{
									value: 'none',
									label: _x( 'None', 'feminine', 'blubiq' ),
								},
							] }
							onChange={ ( value ) =>
								ctx.change(
									'robots.maxImagePreview',
									value || undefined,
									__( 'Image preview', 'blubiq' )
								)
							}
						/>
					</div>
				</Gate>
				<Gate ctx={ ctx } path="robots.maxVideoPreview">
					<SeoTextField
						field="robots.maxVideoPreview"
						label={ __( 'Video preview (seconds)', 'blubiq' ) }
						help={ __(
							'How many seconds of video Google can show. Empty: no limit.',
							'blubiq'
						) }
						value={
							robots.maxVideoPreview === undefined
								? ''
								: String( robots.maxVideoPreview )
						}
						maxLength={ 6 }
						validate={ ( value ) =>
							robotsNumber( value, -1, 86400 ) === null
								? numberError
								: null
						}
						onChange={ ( value ) =>
							ctx.change(
								'robots.maxVideoPreview',
								robotsNumber( value, -1, 86400 ),
								__( 'Video preview (seconds)', 'blubiq' )
							)
						}
					/>
				</Gate>
			</div>
		</Details>
	);
}








function ExtraSchemaField( { ctx }: { ctx: SeoFormContext } ) {
	const errors = {
		json: __( 'The text is not valid JSON.', 'blubiq' ),
		type: __( 'Every node is an object with @type.', 'blubiq' ),
		size: sprintf(
			/* translators: %d: Maximum characters. */
			__( 'Too long: at most %d characters.', 'blubiq' ),
			EXTRA_SCHEMA_MAX
		),
		script: __( 'Text can’t contain script tags.', 'blubiq' ),
		key: __(
			'No @context or other keys with @ besides @type, @id, @value and @language: the page graph already has them.',
			'blubiq'
		),
		count: __( 'At most 10 nodes.', 'blubiq' ),
	};
	const nodes = Array.isArray( ctx.fields.extraSchema )
		? ctx.fields.extraSchema
		: [];
	const label = __( 'Extra structured data', 'blubiq' );
	return (
		<Gate ctx={ ctx } path="extraSchema">
			{   }
			<ProSlot< SchemaGeneratorProps >
				name="seo.schemaGenerator"
				fallback={
					<ProLock
						feature="seo_schema"
						title={ __( 'Structured data generator', 'blubiq' ) }
						text={ __(
							'Recipes, events, products, FAQ and other schema.org types from a form, checked before you save them.',
							'blubiq'
						) }
					/>
				}
				nodes={ nodes }
				prefill={ {
					title: ctx.shown.title,
					description: ctx.shown.description,
					url: ctx.shown.url,
					image: ctx.social.defaultImage?.url,
				} }
				check={ ( next: Record< string, unknown >[] ) => {
					const result = parseExtraSchema( JSON.stringify( next ) );
					return result.error ? errors[ result.error ] : null;
				} }
				onChange={ ( next: Record< string, unknown >[] ) =>
					ctx.change(
						'extraSchema',
						next.length ? next : undefined,
						label
					)
				}
			/>
			<SeoTextField
				field="extraSchema"
				multiline
				label={ __( 'Extra structured data', 'blubiq' ) }
				info={ __(
					'For types the page doesn’t create on its own, like a recipe (Recipe), an event (Event) or a product (Product): write the schema.org JSON-LD, an object with @type or a list of objects, without @context. It is added to the page’s structured data. Check the result with Google’s rich results test.',
					'blubiq'
				) }
				help={ __(
					'Imported from Rank Math or All in One SEO, you find them here.',
					'blubiq'
				) }
				value={ extraSchemaText( ctx.fields.extraSchema ) }
				maxLength={ EXTRA_SCHEMA_MAX }
				validate={ ( value ) => {
					const result = parseExtraSchema( value );
					return result.error ? errors[ result.error ] : null;
				} }
				onChange={ ( value ) =>
					ctx.change(
						'extraSchema',
						parseExtraSchema( value ).nodes,
						__( 'Extra structured data', 'blubiq' )
					)
				}
			/>
		</Gate>
	);
}







import { useEffect, useState } from 'react';
import { __, _n, sprintf, _x } from '../i18n';
import { Button, Modal, Notice } from '@wordpress/components';
import { RichText } from '../ui/RichText';
import { Select } from '../ui/Select';
import { DocPagePicker } from './DocPagePicker';
import { errorMessage, privacyApi } from './api';
import { sitePalette } from './appearance';
import { CopyCode } from './CopyCode';
import { footerMenu, formatDateTime, formatDay } from './format';
import { PIcon } from './icons';
import { LoadError, Skeleton } from './loading';
import { LegalHtml } from './parts';
import type { ViewProps } from './PrivacyApp';
import type { LegalDocument, LegalLanguage, LegalPage } from './types';

 
export function printHtml( title: string, html: string ) {
	const frame = document.createElement( 'iframe' );
	frame.style.cssText =
		'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
	document.body.appendChild( frame );
	const doc = frame.contentDocument;
	if ( ! doc ) {
		frame.remove();
		return;
	}
	doc.open();
	doc.write(
		`<!doctype html><html lang="it"><head><meta charset="utf-8"><title>${ title.replace(
			/</g,
			'&lt;'
		) }</title><style>body{font:14px/1.5 system-ui,sans-serif;color:#111;margin:2cm}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:6px;text-align:left;vertical-align:top}h1,h2,h3{line-height:1.2}</style></head><body><h1>${ title.replace(
			/</g,
			'&lt;'
		) }</h1>${ html }</body></html>`
	);
	doc.close();
	frame.contentWindow?.focus();
	frame.contentWindow?.print();
	window.setTimeout( () => frame.remove(), 1000 );
}

type DocStatus = 'published' | 'draft' | 'missing' | 'internal' | 'off';

const docStatus = ( doc: LegalDocument ): DocStatus => {
	if ( ! doc.available ) {
		return 'off';
	}
	if ( ! doc.public ) {
		return 'internal';
	}
	if ( doc.url ) {
		return 'published';
	}
	return doc.pageId ? 'draft' : 'missing';
};

const statusText = ( status: DocStatus ): string =>
	( {
		published: __( 'Published', 'blubiq' ),
		draft: __( 'Page not published', 'blubiq' ),
		missing: __( 'Page to create', 'blubiq' ),
		internal: __( 'Internal document', 'blubiq' ),
		off: __( 'Not needed for this site', 'blubiq' ),
	} )[ status ];





function EngineNotice( {
	engine,
}: {
	engine?: {
		available: boolean;
		paid?: boolean;
		pending: boolean;
		error: string;
		accountUrl: string;
		upgradeUrl?: string;
	};
} ) {
	if ( ! engine ) {
		return null;
	}
	
	if ( engine.paid === false ) {
		return (
			<Notice
				status="info"
				isDismissible={ false }
				className="zz-pv-engine"
				actions={
					engine.upgradeUrl
						? [
								{
									label: __( 'Discover bqPro', 'blubiq' ),
									url: engine.upgradeUrl,
									variant: 'secondary',
								},
							]
						: []
				}
			>
				{ __(
					'The site writes a basic privacy policy and cookie policy by itself. The full texts and the other documents (legal notice, terms of sale, withdrawal, accessibility statement, AI…) are written by the blubiq service, from bqPro up; those already written stay published as they were.',
					'blubiq'
				) }
			</Notice>
		);
	}
	if ( ! engine.available ) {
		return (
			<Notice
				status="info"
				isDismissible={ false }
				className="zz-pv-engine"
				actions={ [
					{
						label: __( 'Connect the site', 'blubiq' ),
						url: engine.accountUrl,
						variant: 'secondary',
					},
				] }
			>
				{ __(
					'Without a connection, the site writes a basic privacy policy and cookie policy by itself. The full texts and the other documents (legal notice, terms of sale, withdrawal, accessibility, AI…) are written by the blubiq service: connect the site from the license.',
					'blubiq'
				) }
			</Notice>
		);
	}
	if ( engine.error ) {
		return (
			<Notice
				status="warning"
				isDismissible={ false }
				className="zz-pv-engine"
			>
				{ engine.error }
			</Notice>
		);
	}
	if ( engine.pending ) {
		return (
			<Notice
				status="info"
				isDismissible={ false }
				className="zz-pv-engine"
			>
				{ __(
					'Documents are updating with the blubiq service: in a few minutes you will find the new versions here.',
					'blubiq'
				) }
			</Notice>
		);
	}
	return null;
}

export function DocumentsView( {
	config,
	state,
	setState,
	notify,
}: ViewProps ) {
	const [ busy, setBusy ] = useState( '' );
	const [ reading, setReading ] = useState< LegalDocument | null >( null );
	const [ extra, setExtra ] = useState< LegalDocument | null >( null );
	
	const [ editing, setEditing ] = useState< LegalDocument | null >( null );
	const [ comparing, setComparing ] = useState< LegalDocument | null >(
		null
	);
	const [ menu, setMenu ] = useState(
		() =>
			footerMenu( config.menus ) || String( config.menus[ 0 ]?.id ?? '' )
	);
	const locale = config.locale;
	
	const languages = config.languages ?? [];

	const run = async ( key: string, task: () => Promise< string > ) => {
		setBusy( key );
		try {
			const text = await task();
			setState( await privacyApi.state() );
			notify( { status: 'success', text } );
		} catch ( error ) {
			notify( {
				status: 'error',
				text: errorMessage(
					error,
					__( 'Operation failed.', 'blubiq' )
				),
			} );
		}
		setBusy( '' );
	};

	const docs = [ ...state.documents ].sort(
		( a, b ) =>
			[ 'missing', 'draft', 'published', 'internal', 'off' ].indexOf(
				docStatus( a )
			) -
			[ 'missing', 'draft', 'published', 'internal', 'off' ].indexOf(
				docStatus( b )
			)
	);

	return (
		<>
			<EngineNotice engine={ state.engine } />
			{ ! state.shop && (
				
				<Notice
					status="info"
					isDismissible={ false }
					className="zz-pv-engine"
					actions={ [
						{
							label: __( 'Open Shop', 'blubiq' ),
							onClick: () => {
								window.location.hash = 'settings/shop';
							},
							variant: 'secondary',
						},
					] }
				>
					{ __(
						'Do you sell online without WooCommerce, with an external payment or on another platform? Turn on “Online sales” in Owner and shop › Shop: terms of sale, shipping and returns, and withdrawal appear.',
						'blubiq'
					) }
				</Notice>
			) }
			<section className="zz-stats-card zz-pv-docbar">
				<div>
					<h2>{ __( 'Legal documents', 'blubiq' ) }</h2>
					<p className="zz-pv-muted">
						{ __(
							'They are generated from the controller’s data and the services in use and update by themselves; at the top of the page the “Last updated” date changes. Previous versions stay here. Don’t edit the text in the page: use “Extra text”.',
							'blubiq'
						) }
					</p>
				</div>
				<div className="zz-pv-actions">
					<Button
						variant="primary"
						isBusy={ busy === 'create' }
						disabled={ !! busy }
						onClick={ () =>
							void run( 'create', async () => {
								const result = await privacyApi.createMissing();
								return result.created
									? sprintf(
											/* translators: %d: Pages. */
											_n(
												'Created and published %d page.',
												'Created and published %d pages.',
												result.created,
												'blubiq'
											),
											result.created
										)
									: __(
											'All pages already exist.',
											'blubiq'
										);
							} )
						}
					>
						{ __( 'Create the missing pages', 'blubiq' ) }
					</Button>
					<Button
						variant="secondary"
						icon={ <PIcon name="refresh" size={ 16 } /> }
						isBusy={ busy === 'regenerate' }
						disabled={ !! busy }
						onClick={ () =>
							void run( 'regenerate', async () => {
								const result = await privacyApi.regenerate();
								return result.changed.length
									? sprintf(
											/* translators: %d: Documents. */
											_n(
												'%d document updated.',
												'%d documents updated.',
												result.changed.length,
												'blubiq'
											),
											result.changed.length
										)
									: __(
											'The documents were already up to date.',
											'blubiq'
										);
							} )
						}
					>
						{ __( 'Regenerate', 'blubiq' ) }
					</Button>
				</div>
			</section>

			{   }
			<div className="zz-pv-docs">
				{ docs.map( ( doc ) => {
					const status = docStatus( doc );
					return (
						<article
							key={ doc.id }
							className={ `zz-stats-card zz-pv-doc is-${ status }` }
						>
							<header>
								<span
									className="zz-pv-doc__icon"
									aria-hidden="true"
								>
									<PIcon
										name={ doc.public ? 'file' : 'scale' }
										size={ 20 }
									/>
								</span>
								<div>
									<h3>{ doc.title }</h3>
									<span
										className={ `zz-pv-doc__status is-${ status }` }
									>
										{ statusText( status ) }
									</span>
								</div>
							</header>
							<p className="zz-pv-muted">{ doc.description }</p>
							{ doc.available && (
								<dl className="zz-pv-doc__meta">
									<dt>{ __( 'Updated', 'blubiq' ) }</dt>
									<dd>
										{ formatDateTime(
											doc.updatedAt,
											locale
										) }
									</dd>
									{ doc.norm && (
										<>
											<dt>{ __( 'Laws', 'blubiq' ) }</dt>
											<dd>
												{ doc.norm.text } (
												{ formatDay(
													doc.norm.date,
													locale
												) }
												)
											</dd>
										</>
									) }
									{ doc.public && (
										<>
											<dt>{ __( 'Page', 'blubiq' ) }</dt>
											<dd>
												{ doc.pageId ? (
													<a href={ doc.editUrl }>
														{ doc.pageTitle }
													</a>
												) : (
													_x(
														'None',
														'feminine',
														'blubiq'
													)
												) }
											</dd>
											{ ( doc.pages ?? [] )
												.filter(
													( page ) =>
														page.code !==
														doc.pages?.[ 0 ]?.code
												)
												.map( ( page ) => (
													<LanguagePage
														key={ page.code }
														page={ page }
													/>
												) ) }
											<dt>{ __( 'Text', 'blubiq' ) }</dt>
											<dd>
												{ doc.custom
													? __(
															'Entered by hand',
															'blubiq'
														)
													: __(
															'Generated by bqLegal, updates itself',
															'blubiq'
														) }
											</dd>
											<dt>
												{ __( 'Shortcode', 'blubiq' ) }
											</dt>
											<dd>
												<CopyCode
													text={ doc.shortcode }
													label={ sprintf(
														/* translators: %s: Document. */
														__(
															'Copy the shortcode of “%s”',
															'blubiq'
														),
														doc.title
													) }
													doneLabel={ sprintf(
														/* translators: %s: Document. */
														__(
															'Shortcode of “%s” copied',
															'blubiq'
														),
														doc.title
													) }
												/>
											</dd>
										</>
									) }
								</dl>
							) }
							{ doc.available && doc.outdated && (
								
								<Notice
									status="warning"
									isDismissible={ false }
									className="zz-pv-engine"
									actions={ [
										{
											label: __( 'Compare', 'blubiq' ),
											onClick: () => setComparing( doc ),
											variant: 'secondary',
										},
										{
											label: __(
												'Use the new text',
												'blubiq'
											),
											onClick: () =>
												void run( doc.id, async () => {
													await privacyApi.deleteCustom(
														doc.id
													);
													return __(
														'The document now uses the generated text, which updates itself.',
														'blubiq'
													);
												} ),
											variant: 'secondary',
										},
										{
											label: __( 'Keep mine', 'blubiq' ),
											onClick: () =>
												void run( doc.id, async () => {
													await privacyApi.keepCustom(
														doc.id
													);
													return __(
														'Your text stays.',
														'blubiq'
													);
												} ),
											variant: 'secondary',
										},
									] }
								>
									{ __(
										'You edited this text by hand and then the data, services or regulations changed: the generated text is newer than yours. Compare them and choose which to keep.',
										'blubiq'
									) }
								</Notice>
							) }
							{ doc.available && (
								<footer className="zz-pv-doc__actions">
									{ doc.public && ! doc.pageId && (
										<Button
											variant="primary"
											isBusy={ busy === doc.id }
											disabled={ !! busy }
											onClick={ () =>
												void run( doc.id, async () => {
													await privacyApi.page(
														doc.id
													);
													return __(
														'Page created and published.',
														'blubiq'
													);
												} )
											}
										>
											{ __(
												'Create the page',
												'blubiq'
											) }
										</Button>
									) }
									<Button
										variant="secondary"
										onClick={ () => setReading( doc ) }
									>
										{ __( 'Read', 'blubiq' ) }
									</Button>
									{ doc.url && (
										<Button
											variant="tertiary"
											href={ doc.url }
											target="_blank"
											icon={
												<PIcon
													name="external"
													size={ 14 }
												/>
											}
										>
											{ __( 'On the site', 'blubiq' ) }
										</Button>
									) }
									{ doc.public && (
										<Button
											variant="secondary"
											onClick={ () => setExtra( doc ) }
										>
											{ doc.extra
												? __( 'Extra text ✓', 'blubiq' )
												: __( 'Extra text', 'blubiq' ) }
										</Button>
									) }
									{ doc.public && (
										<Button
											variant="secondary"
											onClick={ () => setEditing( doc ) }
										>
											{ doc.custom
												? __( 'Edit text ✓', 'blubiq' )
												: __( 'Edit text', 'blubiq' ) }
										</Button>
									) }
								</footer>
							) }
							{ doc.available && doc.public && (
								<div className="zz-pv-doc__assign">
									{   }
									<DocPagePicker
										hideLabel
										label={ sprintf(
											/* translators: %s: Document. */
											__(
												'Existing page for %s',
												'blubiq'
											),
											doc.title
										) }
										pageId={ doc.pageId ?? 0 }
										pages={ config.pages }
										onPick={ ( id ) =>
											void run(
												`assign-${ doc.id }`,
												async () => {
													await privacyApi.page(
														doc.id,
														id
															? { pageId: id }
															: { unlink: true }
													);
													return id
														? __(
																'Page connected: the text was written to the page.',
																'blubiq'
															)
														: __(
																'Page disconnected.',
																'blubiq'
															);
												}
											)
										}
									/>
								</div>
							) }
						</article>
					);
				} ) }
			</div>

			<section className="zz-stats-card zz-pv-menu">
				<div>
					<h2>{ __( 'Link in the footer', 'blubiq' ) }</h2>
					<p className="zz-pv-muted">
						{ __(
							'Adds to a menu (usually the footer one) the published documents, “Cookie preferences” and, for shops, “Withdraw from the contract here”, which must stay clearly visible (Art. 54-bis Consumer Code).',
							'blubiq'
						) }
					</p>
				</div>
				{ config.menus.length ? (
					<div className="zz-pv-actions">
						<Select
							compact
							aria-label={ __( 'Menu', 'blubiq' ) }
							value={ menu }
							options={ config.menus.map( ( item ) => ( {
								value: String( item.id ),
								label: item.name,
							} ) ) }
							onChange={ setMenu }
						/>
						<Button
							variant="secondary"
							isBusy={ busy === 'menu' }
							disabled={ !! busy || ! menu }
							onClick={ () =>
								void run( 'menu', async () => {
									const result = await privacyApi.menu(
										Number( menu )
									);
									return sprintf(
										/* translators: %d: Entries. */
										_n(
											'Added %d item to the menu.',
											'Added %d items to the menu.',
											result.added,
											'blubiq'
										),
										result.added
									);
								} )
							}
						>
							{ __( 'Add the links', 'blubiq' ) }
						</Button>
					</div>
				) : (
					<a href={ config.menusUrl }>
						{ __( 'Create a menu first', 'blubiq' ) }
					</a>
				) }
			</section>

			{ reading && (
				<ReaderModal
					doc={ reading }
					locale={ locale }
					onClose={ () => setReading( null ) }
				/>
			) }
			{ editing && (
				<TextModal
					doc={ editing }
					languages={ languages }
					onClose={ () => setEditing( null ) }
					onSave={ async ( html, language ) => {
						await run( `text-${ editing.id }`, async () => {
							await privacyApi.saveCustom(
								editing.id,
								html,
								language
							);
							return __(
								"Text saved: the document's pages show your text.",
								'blubiq'
							);
						} );
						setEditing( null );
					} }
					onReset={ async ( language ) => {
						await run( `text-${ editing.id }`, async () => {
							await privacyApi.deleteCustom(
								editing.id,
								language
							);
							return __(
								'The document now uses the generated text, which updates itself.',
								'blubiq'
							);
						} );
						setEditing( null );
					} }
				/>
			) }
			{ comparing && (
				<CompareModal
					doc={ comparing }
					onClose={ () => setComparing( null ) }
				/>
			) }
			{ extra && (
				<ExtraModal
					doc={ extra }
					onClose={ () => setExtra( null ) }
					languages={ languages }
					onSave={ async ( texts ) => {
						await run( `extra-${ extra.id }`, async () => {
							const main =
								languages.find( ( item ) => item.default )
									?.code ?? '';
							
							const byLanguage = {
								...( state.settings.extrasByLanguage ?? {} ),
							};
							for ( const item of languages ) {
								if ( ! item.default ) {
									byLanguage[ item.code ] = {
										...( byLanguage[ item.code ] ?? {} ),
										[ extra.id ]: texts[ item.code ] ?? '',
									};
								}
							}
							await privacyApi.save( {
								extras: {
									...state.settings.extras,
									[ extra.id ]: texts[ main ] ?? '',
								},
								...( languages.length
									? { extrasByLanguage: byLanguage }
									: {} ),
							} );
							return __(
								'Text saved. The document has been updated.',
								'blubiq'
							);
						} );
						setExtra( null );
					} }
				/>
			) }
		</>
	);
}





export function ReaderModal( {
	doc,
	locale,
	onClose,
	created = false,
}: {
	doc: LegalDocument;
	locale: string;
	onClose: () => void;
	created?: boolean;
} ) {
	const [ data, setData ] = useState< {
		html: string;
		versions: Array< { id: number; created_at: string } >;
	} | null >( null );
	const [ version, setVersion ] = useState< {
		createdAt: string;
		html: string;
	} | null >( null );
	const [ loaded, setLoaded ] = useState( false );
	const [ failed, setFailed ] = useState( false );
	if ( ! loaded ) {
		setLoaded( true );
		privacyApi
			.document( doc.id )
			.then( setData )
			.catch( () => {
				setFailed( true );
				setData( { html: '', versions: [] } );
			} );
	}
	const html = version?.html ?? data?.html ?? '';
	return (
		<Modal
			title={ doc.title }
			onRequestClose={ onClose }
			className="zz-pv-modal zz-pv-reader"
			size="large"
		>
			{ created && (
				<div className="zz-pv-reader__created" role="status">
					<PIcon name="circle-check" size={ 18 } />
					<span>
						{ __(
							'Page created and published. It updates by itself when data or services change.',
							'blubiq'
						) }
					</span>
					{ doc.url && (
						<a href={ doc.url } target="_blank" rel="noreferrer">
							{ __( 'Open the page', 'blubiq' ) }
							<PIcon name="external" size={ 14 } />
						</a>
					) }
				</div>
			) }
			<div className="zz-pv-reader__bar">
				{ data && data.versions.length > 1 && (
					<Select
						compact
						aria-label={ __( 'Version', 'blubiq' ) }
						value={ version ? version.createdAt : '' }
						options={ [
							{
								value: '',
								label: __( 'Current version', 'blubiq' ),
							},
							...data.versions.slice( 1 ).map( ( item ) => ( {
								value: String( item.id ),
								label: formatDateTime(
									item.created_at,
									locale
								),
							} ) ),
						] }
						onChange={ ( value ) => {
							if ( ! value ) {
								setVersion( null );
								return;
							}
							privacyApi
								.version( Number( value ) )
								.then( ( result ) =>
									setVersion( {
										createdAt: value,
										html: result.html,
									} )
								)
								.catch( () => setVersion( null ) );
						} }
					/>
				) }
				<Button
					variant="secondary"
					icon={ <PIcon name="printer" size={ 16 } /> }
					disabled={ ! html }
					onClick={ () => printHtml( doc.title, html ) }
				>
					{ __( 'Print or save as PDF', 'blubiq' ) }
				</Button>
			</div>
			<LoadError
				error={
					failed
						? __(
								'It wasn’t possible to read the document.',
								'blubiq'
							)
						: ''
				}
				onRetry={ () => {
					setFailed( false );
					setData( null );
					setLoaded( false );
				} }
			/>
			{ data && ! failed && <LegalHtml html={ html } /> }
			{ ! data && (
				
				<Skeleton shape="lines" count={ 6 } />
			) }
		</Modal>
	);
}

 




function TextModal( {
	doc,
	languages,
	onClose,
	onSave,
	onReset,
}: {
	doc: LegalDocument;
	languages: LegalLanguage[];
	onClose: () => void;
	onSave: ( html: string, language: string ) => Promise< void >;
	onReset: ( language: string ) => Promise< void >;
} ) {
	const main = languages.find( ( item ) => item.default )?.code ?? '';
	const [ language, setLanguage ] = useState( main );
	const [ text, setText ] = useState< string | null >( null );
	const [ custom, setCustom ] = useState( false );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( '' );
	
	const asked = language === main ? '' : language;
	useEffect( () => {
		let alive = true;
		setText( null );
		setError( '' );
		privacyApi
			.document( doc.id, asked )
			.then( ( result ) => {
				if ( alive ) {
					setCustom( !! result.custom );
					setText( result.custom ?? result.generated ?? '' );
				}
			} )
			.catch( ( failure ) => {
				if ( alive ) {
					setError(
						errorMessage(
							failure,
							__( 'Document not loaded.', 'blubiq' )
						)
					);
				}
			} );
		return () => {
			alive = false;
		};
	}, [ doc.id, asked ] );
	return (
		<Modal
			title={ sprintf(
				/* translators: %s: Document. */
				__( 'Edit text: %s', 'blubiq' ),
				doc.title
			) }
			onRequestClose={ onClose }
			className="zz-pv-modal"
			size="large"
		>
			<Notice status="info" isDismissible={ false }>
				{ __(
					"From here the document shows the text you write. When data, services or regulations change, bqLegal doesn't replace it on its own: it tells you in the Overview and here, and you choose whether to take the new text. “Back to generated text” restores the one that updates itself.",
					'blubiq'
				) }
			</Notice>
			{ languages.length > 1 && (
				<Select
					label={ __( 'Language', 'blubiq' ) }
					value={ language }
					options={ languages.map( ( item ) => ( {
						value: item.code,
						label: item.name,
					} ) ) }
					onChange={ setLanguage }
				/>
			) }
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			{ text === null && ! error && (
				<Skeleton shape="lines" count={ 8 } />
			) }
			{ text !== null && (
				<RichText
					
					key={ language }
					label={ __( 'Text', 'blubiq' ) }
					help={ __(
						'Headings, paragraphs, lists and links; with “HTML” next to the title you see the code. The withdrawal or rights form is the shortcode in square brackets: leave it where it is.',
						'blubiq'
					) }
					value={ text }
					onChange={ setText }
					colors={ sitePalette() }
				/>
			) }
			<footer className="zz-pv-form__actions">
				<Button variant="tertiary" onClick={ onClose }>
					{ __( 'Cancel', 'blubiq' ) }
				</Button>
				{ custom && (
					<Button
						variant="secondary"
						disabled={ busy }
						onClick={ async () => {
							setBusy( true );
							await onReset( asked );
							setBusy( false );
						} }
					>
						{ __( 'Back to generated text', 'blubiq' ) }
					</Button>
				) }
				<Button
					variant="primary"
					isBusy={ busy }
					disabled={ busy || text === null }
					onClick={ async () => {
						setBusy( true );
						await onSave( text ?? '', asked );
						setBusy( false );
					} }
				>
					{ __( 'Save', 'blubiq' ) }
				</Button>
			</footer>
		</Modal>
	);
}




function CompareModal( {
	doc,
	onClose,
}: {
	doc: LegalDocument;
	onClose: () => void;
} ) {
	const [ texts, setTexts ] = useState< {
		custom: string;
		generated: string;
	} | null >( null );
	useEffect( () => {
		let alive = true;
		void privacyApi.document( doc.id ).then( ( result ) => {
			if ( alive ) {
				setTexts( {
					custom: result.custom ?? '',
					generated: result.generated ?? '',
				} );
			}
		} );
		return () => {
			alive = false;
		};
	}, [ doc.id ] );
	return (
		<Modal
			title={ sprintf(
				/* translators: %s: Document. */
				__( 'Compare: %s', 'blubiq' ),
				doc.title
			) }
			onRequestClose={ onClose }
			className="zz-pv-modal"
			size="large"
		>
			{ ! texts ? (
				<Skeleton shape="lines" count={ 8 } />
			) : (
				<div className="zz-pv-grid2">
					<section>
						<h3>{ __( 'Your text', 'blubiq' ) }</h3>
						<LegalHtml html={ texts.custom } />
					</section>
					<section>
						<h3>{ __( 'New generated text', 'blubiq' ) }</h3>
						<LegalHtml html={ texts.generated } />
					</section>
				</div>
			) }
		</Modal>
	);
}




function LanguagePage( { page }: { page: LegalPage } ) {
	return (
		<>
			<dt>{ page.name }</dt>
			<dd>
				{ page.pageId ? (
					<a href={ page.editUrl }>
						{ page.status === 'publish'
							? __( 'Published', 'blubiq' )
							: __( 'To publish', 'blubiq' ) }
					</a>
				) : (
					__(
						"None: it's created with “Create missing pages”",
						'blubiq'
					)
				) }
			</dd>
		</>
	);
}

function ExtraModal( {
	doc,
	languages,
	onClose,
	onSave,
}: {
	doc: LegalDocument;
	languages: LegalLanguage[];
	onClose: () => void;
	onSave: ( texts: Record< string, string > ) => Promise< void >;
} ) {
	
	const main = languages.find( ( item ) => item.default )?.code ?? '';
	const [ texts, setTexts ] = useState< Record< string, string > >( () => ( {
		...( doc.extras ?? {} ),
		[ main ]: doc.extra,
	} ) );
	const [ current, setCurrent ] = useState( main );
	const [ busy, setBusy ] = useState( false );
	const [ translating, setTranslating ] = useState( false );
	const [ error, setError ] = useState( '' );
	const text = texts[ current ] ?? '';
	const setText = ( value: string ) =>
		setTexts( ( prev ) => ( { ...prev, [ current ]: value } ) );
	return (
		<Modal
			title={ sprintf(
				/* translators: %s: Document. */
				__( 'Extra text: %s', 'blubiq' ),
				doc.title
			) }
			onRequestClose={ onClose }
			className="zz-pv-modal"
		>
			{ languages.length > 1 && (
				<Select
					label={ __( 'Language', 'blubiq' ) }
					value={ current }
					options={ languages.map( ( item ) => ( {
						value: item.code,
						label: item.default
							? sprintf(
									/* translators: %s: Language. */
									__( '%s (main)', 'blubiq' ),
									item.name
								)
							: item.name,
					} ) ) }
					onChange={ ( value ) => {
						setCurrent( value );
						setError( '' );
					} }
				/>
			) }
			{   }
			<RichText
				
				key={ current }
				label={ __( 'Text', 'blubiq' ) }
				help={
					current === main
						? __(
								'It is added at the end of the document, in the “Other information” section. Write as in a document: bold, italic, links, lists; you can also paste from Word.',
								'blubiq'
							)
						: __(
								"It goes at the end of the document on this language's page. Empty: the main language's text stays there.",
								'blubiq'
							)
				}
				value={ text }
				onChange={ setText }
				
				colors={ sitePalette() }
			/>
			{ current !== main && (
				<Button
					variant="secondary"
					isBusy={ translating }
					disabled={ translating || ! texts[ main ] }
					onClick={ async () => {
						setTranslating( true );
						setError( '' );
						try {
							const result = await privacyApi.translateExtra(
								doc.id,
								current
							);
							setText( result.text );
						} catch ( failure ) {
							setError(
								errorMessage(
									failure,
									__( 'Translation failed.', 'blubiq' )
								)
							);
						}
						setTranslating( false );
					} }
				>
					{ __( 'Translate from the main language', 'blubiq' ) }
				</Button>
			) }
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			<footer className="zz-pv-form__actions">
				<Button variant="tertiary" onClick={ onClose }>
					{ __( 'Cancel', 'blubiq' ) }
				</Button>
				<Button
					variant="primary"
					isBusy={ busy }
					disabled={ busy }
					onClick={ async () => {
						setBusy( true );
						await onSave( texts );
						setBusy( false );
					} }
				>
					{ __( 'Save', 'blubiq' ) }
				</Button>
			</footer>
		</Modal>
	);
}

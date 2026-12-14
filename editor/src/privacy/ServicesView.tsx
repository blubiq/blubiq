





import { useEffect, useMemo, useState } from 'react';
import { __, _n, sprintf, _x } from '../i18n';
import { FloatingSaveBar } from '../ui/SaveBar';
import { Button, Modal, TextControl } from '@wordpress/components';
import { SearchField } from '../ui/controls';
import { Select } from '../ui/Select';
import { DataTable } from '../ui/DataTable';
import { errorMessage, privacyApi, type ServiceAction } from './api';
import { Tooltip } from '../ui/Tooltip';
import { CatalogModal, CustomForm } from './CatalogModal';
import { CategoryInfo } from './CategoryInfo';
import { CATEGORIES, categoryLabel, durationLabel, fold } from './format';
import { PIcon } from './icons';
import { ScanCard } from './ScanCard';
import { useScan } from './useScan';
import type { ViewProps } from './PrivacyApp';
import type {
	Catalog,
	Category,
	CustomService,
	DescribedCookie,
	FoundCookie,
	LegalLanguage,
} from './types';

 
const FIXED = [ 'wordpress', 'blubiq' ];

const storageLabel = ( type: string ): string =>
	(
		( {
			cookie: __( 'Cookies', 'blubiq' ),
			local: __( 'Local storage', 'blubiq' ),
			session: __( 'Session storage', 'blubiq' ),
		} ) as Record< string, string >
	 )[ type ] ?? type;

export function ServicesView( { config, state, setState, notify }: ViewProps ) {
	const [ catalog, setCatalog ] = useState< Catalog | null >( null );
	const [ modal, setModal ] = useState< 'catalog' | 'custom' | null >( null );
	const [ query, setQuery ] = useState( '' );
	const [ busy, setBusy ] = useState( '' );
	const { progress, start } = useScan( setState );
	const lastScan = [ state.scan.at, state.scan.browserAt ].sort().pop() ?? '';

	useEffect( () => {
		privacyApi
			.catalog()
			.then( setCatalog )
			.catch( () => setCatalog( null ) );
	}, [ state.services.length ] );

	const change = async ( action: ServiceAction, done: string ) => {
		
		setBusy(
			'service' in action && action.service
				? `${ action.action }:${ action.service }`
				: action.action
		);
		try {
			setState( await privacyApi.services( action ) );
			notify( { status: 'success', text: done } );
			return true;
		} catch ( error ) {
			notify( {
				status: 'error',
				text: errorMessage(
					error,
					__( 'Change not saved.', 'blubiq' )
				),
			} );
			return false;
		} finally {
			setBusy( '' );
		}
	};

	const groups = catalog?.groups ?? {};
	const used = useMemo( () => {
		const words = fold( query );
		return state.services.filter(
			( service ) =>
				! words ||
				fold( `${ service.name } ${ service.provider }` ).includes(
					words
				)
		);
	}, [ state.services, query ] );

	return (
		<>
			<ScanCard
				progress={ progress }
				onStart={ () => void start() }
				lastScan={ lastScan }
				locale={ config.locale }
			/>

			{ state.suggested.length > 0 && (
				<section className="zz-stats-card zz-pv-suggested">
					<header className="zz-pv-card__head">
						<div>
							<h2>
								{ sprintf(
									/* translators: %d: Services. */
									_n(
										'%d service found to confirm',
										'%d services found to confirm',
										state.suggested.length,
										'blubiq'
									),
									state.suggested.length
								) }
							</h2>
							<p className="zz-pv-muted">
								{ __(
									'Found by the analysis or inferred from the active plugins. Add the ones the site really uses, discard the others.',
									'blubiq'
								) }
							</p>
						</div>
						<Button
							variant="primary"
							isBusy={ 'use-many' === busy }
							disabled={ !! busy }
							onClick={ () =>
								void change(
									{
										action: 'use-many',
										services: state.suggested.map(
											( s ) => s.id
										),
									},
									__(
										'Services added. Documents and banner updated.',
										'blubiq'
									)
								)
							}
						>
							{ __( 'Add all', 'blubiq' ) }
						</Button>
					</header>
					<ul className="zz-pv-services zz-pv-stagger">
						{ state.suggested.map( ( service ) => (
							<li key={ service.id } className="zz-pv-service">
								<div className="zz-pv-service__text">
									<span className="zz-pv-service__name">
										<strong>{ service.name }</strong>
										<CategoryInfo
											name={ service.name }
											category={ service.category }
											kind="service"
											purpose={ service.purpose }
											provider={ service.provider }
										/>
									</span>
									<span className="zz-pv-muted">
										{ service.provider ||
											__( 'Site tool', 'blubiq' ) }
									</span>
									{ service.purpose && (
										<span>{ service.purpose }</span>
									) }
									{ service.warning && (
										<span className="zz-pv-warning">
											<PIcon name="alert" size={ 14 } />
											{ service.warning }
										</span>
									) }
								</div>
								<span
									className={ `zz-pv-cat is-${ service.category }` }
								>
									{ categoryLabel( service.category ) }
								</span>
								<div className="zz-pv-service__actions">
									<Button
										variant="secondary"
										size="compact"
										isBusy={
											`add:${ service.id }` === busy
										}
										disabled={ !! busy }
										onClick={ () =>
											void change(
												{
													action: 'add',
													service: service.id,
												},
												sprintf(
													/* translators: %s: Service. */
													__(
														'%s added. Documents and banner updated.',
														'blubiq'
													),
													service.name
												)
											)
										}
									>
										{ __( 'Add', 'blubiq' ) }
									</Button>
									{   }
									<Button
										variant="primary"
										size="compact"
										isDestructive
										isBusy={
											`dismiss:${ service.id }` === busy
										}
										disabled={ !! busy }
										onClick={ () =>
											void change(
												{
													action: 'dismiss',
													service: service.id,
												},
												__(
													'Service discarded.',
													'blubiq'
												)
											)
										}
									>
										{ __( 'Discard', 'blubiq' ) }
									</Button>
								</div>
							</li>
						) ) }
					</ul>
				</section>
			) }

			<section className="zz-stats-card">
				<header className="zz-pv-card__head">
					<div>
						<h2>{ __( 'Services in use', 'blubiq' ) }</h2>
						<p className="zz-pv-muted">
							{ __(
								'They go into the documents and the banner. The category decides whether consent is needed: “Necessary” doesn’t ask for it.',
								'blubiq'
							) }
						</p>
					</div>
					<div className="zz-pv-actions">
						<Button
							variant="primary"
							icon={ <PIcon name="plus" size={ 16 } /> }
							disabled={ ! catalog }
							onClick={ () => setModal( 'catalog' ) }
						>
							{ catalog
								? sprintf(
										/* translators: %d: Catalog services. */
										__(
											'Add from the catalog (%d)',
											'blubiq'
										),
										catalog.services.length
									)
								: __( 'Add from the catalog', 'blubiq' ) }
						</Button>
						<Button
							variant="secondary"
							onClick={ () => setModal( 'custom' ) }
						>
							{ __( 'Manual service', 'blubiq' ) }
						</Button>
					</div>
				</header>
				{ state.services.length > 8 && (
					<SearchField
						value={ query }
						onChange={ setQuery }
						label={ __(
							'Search among the services in use',
							'blubiq'
						) }
						placeholder={ __(
							'Search among the services in use',
							'blubiq'
						) }
					/>
				) }
				<div className="zz-pv-categories">
					{ CATEGORIES.map( ( category ) => {
						const list = used.filter(
							( service ) => service.category === category
						);
						return (
							<section
								key={ category }
								className={ `zz-pv-category is-${ category }` }
							>
								<h3>
									<span
										className={ `zz-pv-cat is-${ category }` }
									>
										{ categoryLabel( category ) }
									</span>
									<span className="zz-pv-muted">
										{ category === 'necessary'
											? __( 'without consent', 'blubiq' )
											: __( 'with consent', 'blubiq' ) }
									</span>
									<span className="zz-pv-count">
										{ list.length }
									</span>
								</h3>
								{ list.length ? (
									<ul className="zz-pv-services zz-pv-stagger">
										{ list.map( ( service ) => (
											<li
												key={ service.id }
												className="zz-pv-service"
											>
												<div className="zz-pv-service__text">
													<span className="zz-pv-service__name">
														<strong>
															{ service.name }
														</strong>
														<CategoryInfo
															name={
																service.name
															}
															category={
																service.category
															}
															kind="service"
															purpose={
																service.purpose
															}
															provider={
																service.provider
															}
															chosen={
																!! service.override
															}
															base={
																( state.catalog.find(
																	( s ) =>
																		s.id ===
																		service.id
																)?.category as
																	| Category
																	| undefined ) ??
																undefined
															}
														/>
													</span>
													<span className="zz-pv-muted">
														{ [
															service.provider ||
																__(
																	'Site tool',
																	'blubiq'
																),
															groups[
																service.group
															],
															service.detected
																? __(
																		'detected on the site',
																		'blubiq'
																	)
																: __(
																		'added manually',
																		'blubiq'
																	),
														]
															.filter( Boolean )
															.join( ' · ' ) }
													</span>
													{ service.warning && (
														<span className="zz-pv-warning">
															<PIcon
																name="alert"
																size={ 14 }
															/>
															{ service.warning }
														</span>
													) }
												</div>
												<Select
													compact
													aria-label={ sprintf(
														/* translators: %s: Service. */
														__(
															'Category of %s',
															'blubiq'
														),
														service.name
													) }
													value={ service.override }
													options={ [
														{
															value: '',
															label: sprintf(
																/* translators: %s: Catalog category. */
																_x(
																	'Default (%s)',
																	'feminine, value in brackets',
																	'blubiq'
																),
																categoryLabel(
																	( state.catalog.find(
																		( s ) =>
																			s.id ===
																			service.id
																	)
																		?.category ??
																		service.category ) as Category
																)
															),
														},
														...CATEGORIES.map(
															( value ) => ( {
																value,
																label: categoryLabel(
																	value
																),
															} )
														),
													] }
													onChange={ ( value ) =>
														void change(
															{
																action: 'category',
																service:
																	service.id,
																category: value,
															},
															__(
																'Category saved. Documents and banner updated.',
																'blubiq'
															)
														)
													}
													search="off"
												/>
												{ ! FIXED.includes(
													service.id
												) && (
													<Tooltip
														text={ sprintf(
															/* translators: %s: Service. */
															__(
																'Remove %s',
																'blubiq'
															),
															service.name
														) }
													>
														<Button
															variant="tertiary"
															size="compact"
															isDestructive
															className="zz-pv-trash"
															aria-label={ sprintf(
																/* translators: %s: Service. */
																__(
																	'Remove %s',
																	'blubiq'
																),
																service.name
															) }
															icon={
																<PIcon
																	name="trash"
																	size={ 14 }
																/>
															}
															isBusy={
																`${
																	service.custom
																		? 'delete'
																		: 'remove'
																}:${ service.id }` ===
																busy
															}
															disabled={ !! busy }
															onClick={ () =>
																void change(
																	{
																		action: service.custom
																			? 'delete'
																			: 'remove',
																		service:
																			service.id,
																	},
																	__(
																		'Service removed. Documents and banner updated.',
																		'blubiq'
																	)
																)
															}
														/>
													</Tooltip>
												) }
											</li>
										) ) }
									</ul>
								) : (
									<p className="zz-pv-muted zz-pv-category__empty">
										{ __( 'No services.', 'blubiq' ) }
									</p>
								) }
							</section>
						);
					} ) }
				</div>
			</section>

			<CookiesCard
				cookies={ state.scan.cookies }
				services={ state.services }
				onSave={ ( cookies, text ) =>
					change( { action: 'cookies', cookies }, text )
				}
			/>

			{ state.scan.unknownHost.length > 0 && (
				<section className="zz-stats-card">
					<h2>{ __( 'Unrecognized external domains', 'blubiq' ) }</h2>
					<p className="zz-pv-muted">
						{ __(
							'The pages load resources from these domains. If they are services that collect data, look for them in the catalog or add them by hand with the address to block.',
							'blubiq'
						) }
					</p>
					<ul className="zz-pv-hosts">
						{ state.scan.unknownHost.map( ( host ) => (
							<li key={ host }>
								<code>{ host }</code>
							</li>
						) ) }
					</ul>
				</section>
			) }

			{ state.dismissed.length > 0 && (
				<section className="zz-stats-card">
					<h2>{ __( 'Discarded services', 'blubiq' ) }</h2>
					<ul className="zz-pv-chips">
						{ state.dismissed.map( ( service ) => (
							<li key={ service.id }>
								<span>{ service.name }</span>
								<Button
									variant="link"
									isBusy={
										`restore:${ service.id }` === busy
									}
									disabled={ !! busy }
									onClick={ () =>
										void change(
											{
												action: 'restore',
												service: service.id,
											},
											__(
												'Service put back among the suggestions.',
												'blubiq'
											)
										)
									}
								>
									{ __( 'Put back', 'blubiq' ) }
								</Button>
							</li>
						) ) }
					</ul>
				</section>
			) }

			{ modal === 'catalog' && catalog && (
				<CatalogModal
					catalog={ catalog }
					languages={ config.languages }
					onCatalog={ setCatalog }
					onClose={ () => setModal( null ) }
					onAdd={ async ( id ) => {
						await change(
							{ action: 'add', service: id },
							__(
								'Service added. Documents and banner updated.',
								'blubiq'
							)
						);
					} }
					onCustom={ ( custom: Partial< CustomService > ) =>
						change(
							{ action: 'custom', custom },
							__( 'Service added.', 'blubiq' )
						)
					}
				/>
			) }
			{ modal === 'custom' && (
				<CustomModal
					languages={ config.languages }
					onClose={ () => setModal( null ) }
					onSave={ ( custom ) =>
						change(
							{ action: 'custom', custom },
							__( 'Service added.', 'blubiq' )
						)
					}
				/>
			) }
		</>
	);
}

function CustomModal( {
	onClose,
	onSave,
	initial,
	languages,
}: {
	onClose: () => void;
	onSave: ( custom: Partial< CustomService > ) => Promise< boolean >;
	initial?: Partial< CustomService >;
	languages?: LegalLanguage[];
} ) {
	return (
		<Modal
			title={ __( 'Service not in the catalog', 'blubiq' ) }
			onRequestClose={ onClose }
			className="zz-pv-modal"
			size="large"
		>
			<CustomForm
				initial={ initial }
				languages={ languages }
				onCancel={ onClose }
				onSave={ async ( data ) => {
					if ( await onSave( data ) ) {
						onClose();
					}
				} }
			/>
		</Modal>
	);
}






function CookiesCard( {
	cookies,
	services,
	onSave,
}: {
	cookies: FoundCookie[];
	services: Array< { id: string; name: string } >;
	onSave: (
		cookies: Record< string, Partial< DescribedCookie > >,
		text: string
	) => Promise< boolean >;
} ) {
	const [ edits, setEdits ] = useState<
		Record< string, Partial< DescribedCookie > >
	>( {} );
	const [ busy, setBusy ] = useState( false );
	
	const [ confirming, setConfirming ] = useState( false );
	const unknown = cookies.filter( ( cookie ) => ! cookie.known );
	const proposals = unknown.filter( ( cookie ) => cookie.suggestion );
	const name = ( id: string ) =>
		services.find( ( s ) => s.id === id )?.name ?? id;

	const value = ( cookie: FoundCookie ): DescribedCookie => ( {
		category: ( cookie.category || 'necessary' ) as Category,
		duration: cookie.duration,
		purpose: cookie.purpose,
		service: cookie.service,
		...edits[ cookie.name ],
	} );
	const edit = ( cookie: FoundCookie, patch: Partial< DescribedCookie > ) =>
		setEdits( {
			...edits,
			[ cookie.name ]: { ...value( cookie ), ...patch },
		} );
	const applySuggestion = ( cookie: FoundCookie ) =>
		cookie.suggestion &&
		edit( cookie, {
			category: cookie.suggestion.category,
			duration:
				cookie.duration && cookie.duration !== 'session'
					? cookie.duration
					: cookie.suggestion.duration,
			purpose: `${ cookie.suggestion.purpose } (${ cookie.suggestion.platform })`,
			service: cookie.suggestion.service || cookie.service,
		} );
	const save = async (
		all: Record< string, Partial< DescribedCookie > >,
		text: string
	) => {
		setBusy( true );
		if ( await onSave( all, text ) ) {
			setEdits( {} );
		}
		setBusy( false );
	};

	return (
		<section className="zz-stats-card zz-pv-cookies">
			<header className="zz-pv-card__head">
				<div>
					<h2>{ __( 'Cookies found', 'blubiq' ) }</h2>
					<p className="zz-pv-muted">
						{ unknown.length
							? sprintf(
									/* translators: 1: To describe, 2: With a suggestion. */
									__(
										'%1$d to describe, %2$d with a suggestion from the Open Cookie Database. Confirmed descriptions go into the cookie policy.',
										'blubiq'
									),
									unknown.length,
									proposals.length
								)
							: __(
									'All the cookies found are described.',
									'blubiq'
								) }
					</p>
				</div>
				<div className="zz-pv-actions">
					{ proposals.length > 0 && (
						<Button
							variant="secondary"
							isBusy={ confirming }
							disabled={ busy }
							onClick={ () => {
								const all: Record<
									string,
									Partial< DescribedCookie >
								> = {};
								for ( const cookie of proposals ) {
									all[ cookie.name ] = {
										category: cookie.suggestion!.category,
										duration: cookie.suggestion!.duration,
										purpose: `${ cookie.suggestion!.purpose } (${ cookie.suggestion!.platform })`,
										service:
											cookie.suggestion!.service ||
											cookie.service,
									};
								}
								setConfirming( true );
								void save(
									all,
									__(
										'Suggestions confirmed: the cookie policy is updated.',
										'blubiq'
									)
								).finally( () => setConfirming( false ) );
							} }
						>
							{ __( 'Confirm all suggestions', 'blubiq' ) }
						</Button>
					) }
					<FloatingSaveBar
						dirty={ Object.keys( edits ).length > 0 }
						busy={ busy && ! confirming }
						text={ __(
							'You changed some cookie descriptions.',
							'blubiq'
						) }
						label={ __( 'Save the descriptions', 'blubiq' ) }
						onSave={ () =>
							void save(
								edits,
								__( 'Cookie descriptions saved.', 'blubiq' )
							)
						}
						onReset={ () => setEdits( {} ) }
					/>
				</div>
			</header>
			{ cookies.length ? (
				<DataTable
					label={ __( 'Site cookies', 'blubiq' ) }
					id="privacy-cookies"
					className="zz-pv-table"
					rows={ cookies }
					rowKey={ ( cookie ) => cookie.name }
					
					sortBy="order"
					rowClass={ ( cookie ) =>
						cookie.known ? '' : 'is-unknown'
					}
					columns={ [
						{
							key: 'name',
							label: __( 'Name', 'blubiq' ),
							value: ( cookie ) => cookie.name,
							render: ( cookie ) => {
								const current = value( cookie );
								return (
									<>
										<span className="zz-pv-service__name">
											<code>{ cookie.name }</code>
											<CategoryInfo
												name={ cookie.name }
												category={ current.category }
												kind="cookie"
												purpose={ current.purpose }
												provider={
													cookie.service
														? name( cookie.service )
														: cookie.suggestion
																?.platform
												}
												chosen={
													!! edits[ cookie.name ]
												}
												known={ cookie.known }
												suggested={
													!! cookie.suggestion
												}
											/>
										</span>
										<span className="zz-pv-muted">
											{ storageLabel( cookie.type ) }
										</span>
										{ ! cookie.known && (
											<span className="zz-pv-badge is-warning">
												{ __(
													'To describe',
													'blubiq'
												) }
											</span>
										) }
									</>
								);
							},
						},
						{
							key: 'service',
							label: __( 'Service', 'blubiq' ),
							value: ( cookie ) =>
								cookie.service
									? name( cookie.service )
									: ( cookie.suggestion?.platform ?? '—' ),
						},
						{
							key: 'category',
							label: __( 'Category', 'blubiq' ),
							sortable: false,
							value: ( cookie ) => value( cookie ).category,
							render: ( cookie ) => {
								const current = value( cookie );
								return (
									<>
										<Select
											compact
											aria-label={ sprintf(
												/* translators: %s: Cookie. */
												__(
													'Category of %s',
													'blubiq'
												),
												cookie.name
											) }
											value={ current.category }
											options={ CATEGORIES.map(
												( c ) => ( {
													value: c,
													label: categoryLabel( c ),
												} )
											) }
											onChange={ ( category ) =>
												edit( cookie, {
													category:
														category as Category,
												} )
											}
											search="off"
										/>
									</>
								);
							},
						},
						{
							key: 'duration',
							label: __( 'Duration', 'blubiq' ),
							sortable: false,
							value: ( cookie ) => value( cookie ).duration,
							render: ( cookie ) => {
								const current = value( cookie );
								return (
									<>
										<TextControl
											__next40pxDefaultSize
											__nextHasNoMarginBottom
											hideLabelFromVision
											label={ sprintf(
												/* translators: %s: Cookie. */
												__(
													'Duration of %s',
													'blubiq'
												),
												cookie.name
											) }
											value={ current.duration }
											onChange={ ( duration ) =>
												edit( cookie, { duration } )
											}
											help={ durationLabel(
												current.duration
											) }
										/>
									</>
								);
							},
						},
						{
							key: 'purpose',
							label: __( 'What it’s for', 'blubiq' ),
							sortable: false,
							value: ( cookie ) => value( cookie ).purpose,
							render: ( cookie ) => {
								const current = value( cookie );
								return (
									<>
										<TextControl
											__next40pxDefaultSize
											__nextHasNoMarginBottom
											hideLabelFromVision
											label={ sprintf(
												/* translators: %s: Cookie. */
												__(
													'What %s is for',
													'blubiq'
												),
												cookie.name
											) }
											value={ current.purpose }
											onChange={ ( purpose ) =>
												edit( cookie, { purpose } )
											}
										/>
										{ ! cookie.known &&
											cookie.suggestion &&
											! edits[ cookie.name ] && (
												<div className="zz-pv-proposal">
													<span>
														<strong>
															{
																cookie
																	.suggestion
																	.platform
															}
														</strong>
														{ ' · ' }
														{ categoryLabel(
															cookie.suggestion
																.category
														) }
														{ ' · ' }
														{ durationLabel(
															cookie.suggestion
																.duration
														) }
														{ ': ' }
														{
															cookie.suggestion
																.purpose
														}
													</span>
													<Button
														variant="link"
														onClick={ () =>
															applySuggestion(
																cookie
															)
														}
													>
														{ __(
															'Use the suggestion',
															'blubiq'
														) }
													</Button>
												</div>
											) }
									</>
								);
							},
						},
					] }
				/>
			) : (
				<p className="zz-stats__empty">
					{ __( 'No cookies found: analyze the site.', 'blubiq' ) }
				</p>
			) }
			<p className="zz-pv-note">
				{ __(
					'Duration: session, P1Y (one year), P6M (six months), P30D (thirty days), PT30M (thirty minutes). Suggestions from the Open Cookie Database (Apache 2.0 license), translated: check them before confirming.',
					'blubiq'
				) }
			</p>
		</section>
	);
}

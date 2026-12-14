




import { useMemo, useState } from 'react';
import { __, _n, sprintf } from '../i18n';
import {
	Button,
	CheckboxControl,
	Modal,
	Notice,
	TextControl,
	TextareaControl,
} from '@wordpress/components';
import { errorMessage, privacyApi } from './api';
import { SearchField } from '../ui/controls';
import { Select } from '../ui/Select';
import {
	CATEGORIES,
	categoryLabel,
	parseCookies,
	searchCatalog,
	transferLabel,
} from './format';
import { Details } from '../ui/Collapse';
import type {
	Catalog,
	Category,
	CustomService,
	CustomServiceTexts,
	LegalLanguage,
} from './types';

 
const PAGE = 60;






function CatalogSyncNotice( {
	catalog,
	onCatalog,
}: {
	catalog: Catalog;
	onCatalog: ( catalog: Catalog ) => void;
} ) {
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( '' );
	const sync = catalog.catalog;
	if ( ! sync.available ) {
		return (
			<Notice
				status="info"
				isDismissible={ false }
				className="zz-pv-catalog__sync"
				actions={ [
					{
						label: __( 'Connect the site', 'blubiq' ),
						url: sync.accountUrl,
						variant: 'secondary',
					},
				] }
			>
				{ sync.services > 0
					? __(
							'The services catalog is no longer updated: the site is not connected to blubiq. Connect it from the license, even with a free account.',
							'blubiq'
						)
					: __(
							'Without a connection the catalog has the service names and the addresses to block before consent. Providers, purposes, cookies and texts for the documents come from the blubiq service: connect the site from the license, even with a free account.',
							'blubiq'
						) }
			</Notice>
		);
	}
	const refresh = async () => {
		setBusy( true );
		setError( '' );
		try {
			onCatalog( await privacyApi.refreshCatalog() );
		} catch ( e ) {
			setError(
				errorMessage(
					e,
					__( 'The catalog didn’t update: try again.', 'blubiq' )
				)
			);
		}
		setBusy( false );
	};
	let message: string = __(
		'The full catalog has not yet arrived from the blubiq service.',
		'blubiq'
	);
	if ( error || sync.error ) {
		message = error || sync.error;
	} else if ( sync.pending ) {
		message = __(
			'The catalog is coming from the blubiq service: in a few minutes you will find it here.',
			'blubiq'
		);
	} else if ( sync.downloaded > 0 ) {
		message = sprintf(
			/* translators: %s: Date. */
			__(
				'Catalog updated by the blubiq service on %s; it updates itself every week.',
				'blubiq'
			),
			new Date( sync.downloaded * 1000 ).toLocaleDateString()
		);
	}
	return (
		<Notice
			status={ error || sync.error ? 'warning' : 'info' }
			isDismissible={ false }
			className="zz-pv-catalog__sync"
			actions={ [
				{
					label: busy
						? __( 'Updating…', 'blubiq' )
						: __( 'Update the catalog', 'blubiq' ),
					onClick: refresh,
					variant: 'secondary',
					disabled: busy,
				},
			] }
		>
			{ message }
		</Notice>
	);
}

export function CatalogModal( {
	catalog,
	onAdd,
	onCustom,
	onCatalog,
	onClose,
	languages = [],
}: {
	catalog: Catalog;
	onAdd: ( id: string ) => Promise< void >;
	onCatalog: ( catalog: Catalog ) => void;
	onCustom: ( custom: Partial< CustomService > ) => Promise< boolean >;
	onClose: () => void;
	languages?: LegalLanguage[];
} ) {
	const [ query, setQuery ] = useState( '' );
	const [ group, setGroup ] = useState( '' );
	const [ limit, setLimit ] = useState( PAGE );
	const [ adding, setAdding ] = useState( '' );
	const [ added, setAdded ] = useState< string[] >( [] );
	const [ custom, setCustom ] = useState( false );
	const results = useMemo(
		() => searchCatalog( catalog.services, query, group ),
		[ catalog, query, group ]
	);
	const groupOptions = [
		{ value: '', label: __( 'All groups', 'blubiq' ) },
		...Object.entries( catalog.groups )
			.filter( ( [ key ] ) => key !== 'custom' )
			.map( ( [ value, label ] ) => ( {
				value,
				label: `${ label } (${
					catalog.services.filter( ( s ) => s.group === value ).length
				})`,
			} ) ),
	];

	return (
		<Modal
			title={ __( 'Add a service', 'blubiq' ) }
			onRequestClose={ onClose }
			className="zz-pv-modal zz-pv-catalog"
			size="large"
		>
			{ custom ? (
				<CustomForm
					languages={ languages }
					onCancel={ () => setCustom( false ) }
					onSave={ async ( data ) => {
						if ( await onCustom( data ) ) {
							onClose();
						}
					} }
				/>
			) : (
				<>
					<p className="zz-pv-muted">
						{ sprintf(
							/* translators: 1: Services, 2: Date. */
							__(
								'%1$d services with provider, purposes, cookies and addresses to block (data reviewed on %2$s).',
								'blubiq'
							),
							catalog.services.length,
							catalog.reviewed
						) }
					</p>
					<CatalogSyncNotice
						catalog={ catalog }
						onCatalog={ onCatalog }
					/>
					<div className="zz-pv-catalog__filters">
						<SearchField
							value={ query }
							onChange={ ( value ) => {
								setQuery( value );
								setLimit( PAGE );
							} }
							label={ __( 'Search for a service', 'blubiq' ) }
							placeholder={ __(
								'Search: Hotjar, Calendly, Aruba, Stripe…',
								'blubiq'
							) }
						/>
						<Select
							label={ __( 'Group', 'blubiq' ) }
							hideLabelFromVision
							value={ group }
							options={ groupOptions }
							onChange={ ( value ) => {
								setGroup( value );
								setLimit( PAGE );
							} }
							search="off"
						/>
					</div>
					<p className="screen-reader-text" role="status">
						{ sprintf(
							/* translators: %d: Results. */
							_n(
								'%d result',
								'%d results',
								results.length,
								'blubiq'
							),
							results.length
						) }
					</p>
					<ul className="zz-pv-catalog__list">
						{ results.slice( 0, limit ).map( ( service ) => (
							<li key={ service.id }>
								<div className="zz-pv-catalog__text">
									<strong>{ service.name }</strong>
									<span className="zz-pv-muted">
										{ [
											service.provider,
											catalog.countries[
												service.country
											] ?? service.country,
											transferLabel( service.transfer ),
										]
											.filter( Boolean )
											.join( ' · ' ) }
									</span>
									{ service.purpose && (
										<span>{ service.purpose }</span>
									) }
								</div>
								<span
									className={ `zz-pv-cat is-${ service.category }` }
								>
									{ categoryLabel( service.category ) }
								</span>
								{ service.used ||
								added.includes( service.id ) ? (
									<span className="zz-pv-catalog__used">
										{ __( 'In use', 'blubiq' ) }
									</span>
								) : (
									<Button
										variant="secondary"
										size="compact"
										isBusy={ adding === service.id }
										disabled={ !! adding }
										onClick={ async () => {
											setAdding( service.id );
											await onAdd( service.id );
											setAdded( [
												...added,
												service.id,
											] );
											setAdding( '' );
										} }
									>
										{ __( 'Add', 'blubiq' ) }
									</Button>
								) }
							</li>
						) ) }
					</ul>
					{ ! results.length && (
						<p className="zz-stats__empty">
							{ __(
								'No service with this name. Add it by hand below.',
								'blubiq'
							) }
						</p>
					) }
					{ results.length > limit && (
						<Button
							variant="link"
							onClick={ () => setLimit( limit + PAGE ) }
						>
							{ __( 'Show more', 'blubiq' ) }
						</Button>
					) }
					<footer className="zz-pv-catalog__foot">
						<Button
							variant="secondary"
							onClick={ () => setCustom( true ) }
						>
							{ __( 'Service not in the catalog', 'blubiq' ) }
						</Button>
					</footer>
				</>
			) }
		</Modal>
	);
}

 
export function CustomForm( {
	initial,
	onSave,
	onCancel,
	languages = [],
}: {
	initial?: Partial< CustomService >;
	onSave: ( data: Partial< CustomService > ) => Promise< void >;
	onCancel: () => void;
	 
	languages?: LegalLanguage[];
} ) {
	const [ data, setData ] = useState< Partial< CustomService > >( {
		category: 'marketing',
		transfer: 'eu',
		role: 'controller',
		...initial,
	} );
	const [ cookies, setCookies ] = useState(
		( initial?.cookies ?? [] )
			.map( ( cookie ) => `${ cookie.name } ${ cookie.duration }` )
			.join( ', ' )
	);
	const [ hosts, setHosts ] = useState(
		( initial?.hosts ?? [] ).join( ', ' )
	);
	const [ busy, setBusy ] = useState( false );
	const set = ( key: keyof CustomService, value: unknown ) =>
		setData( { ...data, [ key ]: value } );
	const others = languages.filter( ( language ) => ! language.default );
	const setText = (
		code: string,
		key: keyof Omit< CustomServiceTexts, 'cookies' >,
		value: string
	) =>
		setData( {
			...data,
			translations: {
				...data.translations,
				[ code ]: { ...data.translations?.[ code ], [ key ]: value },
			},
		} );
	return (
		<form
			className="zz-pv-form"
			onSubmit={ async ( event ) => {
				event.preventDefault();
				setBusy( true );
				await onSave( {
					...data,
					cookies: parseCookies( cookies ),
					hosts: hosts
						.split( ',' )
						.map( ( host ) => host.trim() )
						.filter( Boolean ),
				} );
				setBusy( false );
			} }
		>
			<div className="zz-pv-grid2">
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Service name', 'blubiq' ) }
					value={ data.name ?? '' }
					onChange={ ( value ) => set( 'name', value ) }
					required
				/>
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Provider', 'blubiq' ) }
					help={ __(
						'Company name. Empty if it is a site tool.',
						'blubiq'
					) }
					value={ data.provider ?? '' }
					onChange={ ( value ) => set( 'provider', value ) }
				/>
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Provider’s country', 'blubiq' ) }
					help={ __( 'Two-letter code, e.g. US.', 'blubiq' ) }
					value={ data.country ?? '' }
					onChange={ ( value ) =>
						set( 'country', value.toUpperCase().slice( 0, 2 ) )
					}
				/>
				<Select
					label={ __( 'Category', 'blubiq' ) }
					value={ data.category }
					options={ CATEGORIES.map( ( value ) => ( {
						value,
						label: categoryLabel( value ),
					} ) ) }
					onChange={ ( value ) =>
						set( 'category', value as Category )
					}
					search="off"
				/>
				<Select
					label={ __( 'Data transfer', 'blubiq' ) }
					value={ data.transfer }
					options={ [ 'eu', 'dpf', 'adequacy', 'extra', 'none' ].map(
						( value ) => ( {
							value,
							label: transferLabel( value ),
						} )
					) }
					onChange={ ( value ) => set( 'transfer', value ) }
					search="off"
				/>
				<Select
					label={ __( 'Provider’s role', 'blubiq' ) }
					value={ data.role }
					options={ [
						{
							value: 'processor',
							label: __(
								'Processor (handles data on behalf of the site)',
								'blubiq'
							),
						},
						{
							value: 'controller',
							label: __( 'Independent controller', 'blubiq' ),
						},
						{
							value: 'joint',
							label: __( 'Joint controller', 'blubiq' ),
						},
						{
							value: 'self',
							label: __( 'Site tool', 'blubiq' ),
						},
					] }
					onChange={ ( value ) => set( 'role', value ) }
					search="off"
				/>
			</div>
			<TextareaControl
				__nextHasNoMarginBottom
				label={ __( 'What it’s for', 'blubiq' ) }
				value={ data.purpose ?? '' }
				onChange={ ( value ) => set( 'purpose', value ) }
				rows={ 2 }
			/>
			<TextareaControl
				__nextHasNoMarginBottom
				label={ __( 'Data processed', 'blubiq' ) }
				value={ data.data ?? '' }
				onChange={ ( value ) => set( 'data', value ) }
				rows={ 2 }
			/>
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				type="url"
				label={ __( "Provider's privacy notice", 'blubiq' ) }
				value={ data.privacy ?? '' }
				onChange={ ( value ) => set( 'privacy', value ) }
			/>
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Cookies', 'blubiq' ) }
				help={ __(
					'Name and duration separated by commas, e.g. “_abc 1y, _abc_s 30min, sess session”: y years, m months, d days, h hours, min minutes.',
					'blubiq'
				) }
				value={ cookies }
				onChange={ setCookies }
			/>
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Addresses to block', 'blubiq' ) }
				help={ __(
					'Domains or domains with a path of scripts and iframes, separated by commas, e.g. widget.example.com, example.com/embed.',
					'blubiq'
				) }
				value={ hosts }
				onChange={ setHosts }
			/>
			{ others.length > 0 && (
				<Details
					defaultOpen={ !! data.translations }
					summary={ __( 'Texts in the other languages', 'blubiq' ) }
					className="zz-pv-details"
				>
					{ others.map( ( language ) => (
						<div key={ language.code } className="zz-pv-grid2">
							<TextControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={ sprintf(
									/* translators: %s: Language name. */
									__( 'Service name (%s)', 'blubiq' ),
									language.name
								) }
								value={
									data.translations?.[ language.code ]
										?.name ?? ''
								}
								onChange={ ( value ) =>
									setText( language.code, 'name', value )
								}
							/>
							<TextareaControl
								__nextHasNoMarginBottom
								label={ sprintf(
									/* translators: %s: Language name. */
									__( 'What it’s for (%s)', 'blubiq' ),
									language.name
								) }
								value={
									data.translations?.[ language.code ]
										?.purpose ?? ''
								}
								onChange={ ( value ) =>
									setText( language.code, 'purpose', value )
								}
								rows={ 2 }
							/>
							<TextareaControl
								__nextHasNoMarginBottom
								label={ sprintf(
									/* translators: %s: Language name. */
									__( 'Data processed (%s)', 'blubiq' ),
									language.name
								) }
								value={
									data.translations?.[ language.code ]
										?.data ?? ''
								}
								onChange={ ( value ) =>
									setText( language.code, 'data', value )
								}
								rows={ 2 }
							/>
						</div>
					) ) }
				</Details>
			) }
			<CheckboxControl
				__nextHasNoMarginBottom
				label={ __(
					'The service’s iframes are content to show (box with “Accept and show”)',
					'blubiq'
				) }
				checked={ !! data.embed }
				onChange={ ( value ) => set( 'embed', value ) }
			/>
			<footer className="zz-pv-form__actions">
				<Button variant="tertiary" onClick={ onCancel }>
					{ __( 'Cancel', 'blubiq' ) }
				</Button>
				<Button
					variant="primary"
					type="submit"
					isBusy={ busy }
					disabled={ busy || ! data.name }
				>
					{ __( 'Add the service', 'blubiq' ) }
				</Button>
			</footer>
		</form>
	);
}

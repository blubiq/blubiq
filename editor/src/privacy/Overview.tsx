




import { useState } from 'react';
import { __, _n, sprintf } from '../i18n';
import { Button } from '@wordpress/components';
import { CountUp } from '../ui/motion';
import { errorMessage, privacyApi } from './api';
import { formatDateTime } from './format';
import { PIcon } from './icons';
import { CheckBadgeButton, CheckModal } from './CheckModal';
import { ProSlot } from '../proSlots';
import { ModuleProLock } from '../ui/ProLock';
import { DocumentsInfoCard } from './DocumentsInfo';
import type { View, ViewProps } from './PrivacyApp';
import type { Check } from './types';

 
export const checkView = ( tab: string ): View | null =>
	(
		( {
			owner: 'settings',
			shop: 'settings',
			settings: 'settings',
			accessibility: 'accessibility',
			services: 'services',
			banner: 'banner',
			documents: 'documents',
			records: 'documents',
			consents: 'consents',
			requests: 'requests',
		} ) as Record< string, View >
	 )[ tab ] ?? null;

export function Overview( { config, state, setState, notify, go }: ViewProps ) {
	const [ busy, setBusy ] = useState( false );
	const [ open, setOpen ] = useState< Check | null >( null );
	const locale = config.locale;
	const counts = { error: 0, warning: 0, info: 0, ok: 0 };
	for ( const check of state.checks ) {
		counts[ check.status ]++;
	}
	const publicDocs = state.documents.filter(
		( doc ) => doc.available && doc.public
	);
	const published = publicDocs.filter( ( doc ) => doc.url ).length;
	const consentServices = state.services.filter(
		( service ) => service.category !== 'necessary'
	).length;
	const lastScan = [ state.scan.at, state.scan.browserAt ].sort().pop() ?? '';

	const createPages = async () => {
		setBusy( true );
		try {
			const result = await privacyApi.createMissing();
			setState( await privacyApi.state() );
			notify( {
				status: 'success',
				text: result.created
					? sprintf(
							/* translators: %d: Number of pages. */
							_n(
								'Created and published %d page.',
								'Created and published %d pages.',
								result.created,
								'blubiq'
							),
							result.created
						)
					: __( 'All pages already exist.', 'blubiq' ),
			} );
		} catch ( error ) {
			notify( {
				status: 'error',
				text: errorMessage(
					error,
					__( 'Pages not created.', 'blubiq' )
				),
			} );
		}
		setBusy( false );
	};

	return (
		<>
			<div className="zz-stats__tiles zz-pv-summary">
				<div
					className={ `zz-pv-figure${ counts.error ? ' is-bad' : ' is-good' }` }
				>
					<span className="zz-stats-tile__label">
						{ __( 'To do', 'blubiq' ) }
					</span>
					<CountUp
						className="zz-stats-tile__value"
						value={ counts.error }
					/>
					<span className="zz-pv-figure__sub">
						{ sprintf(
							/* translators: %d: Notices. */
							_n(
								'%d notice',
								'%d notices',
								counts.warning,
								'blubiq'
							),
							counts.warning
						) }
					</span>
				</div>
				<div className="zz-pv-figure">
					<span className="zz-stats-tile__label">
						{ __( 'Published documents', 'blubiq' ) }
					</span>
					<span className="zz-stats-tile__value">
						<CountUp value={ published } />/{ publicDocs.length }
					</span>
					<span className="zz-pv-figure__sub">
						{ __( 'they update by themselves', 'blubiq' ) }
					</span>
				</div>
				<div className="zz-pv-figure">
					<span className="zz-stats-tile__label">
						{ __( 'Services in use', 'blubiq' ) }
					</span>
					<CountUp
						className="zz-stats-tile__value"
						value={ state.services.length }
					/>
					<span className="zz-pv-figure__sub">
						{ sprintf(
							/* translators: %d: Services. */
							_n(
								'%d requires consent',
								'%d require consent',
								consentServices,
								'blubiq'
							),
							consentServices
						) }
					</span>
				</div>
				<div className="zz-pv-figure">
					<span className="zz-stats-tile__label">
						{ __( 'Last scan', 'blubiq' ) }
					</span>
					<span className="zz-stats-tile__value zz-pv-figure__date">
						{ lastScan
							? formatDateTime( lastScan, locale )
							: __( 'Never', 'blubiq' ) }
					</span>
					<span className="zz-pv-figure__sub">
						{ sprintf(
							/* translators: %d: Cookies found. */
							_n(
								'%d cookie found',
								'%d cookies found',
								state.scan.cookies.length,
								'blubiq'
							),
							state.scan.cookies.length
						) }
					</span>
				</div>
			</div>

			<div className="zz-pv-columns">
				<section className="zz-stats-card zz-pv-checks">
					<header className="zz-pv-card__head">
						<h2>{ __( 'Checks', 'blubiq' ) }</h2>
						<div className="zz-pv-actions">
							<Button
								variant="primary"
								isBusy={ busy }
								disabled={ busy }
								onClick={ () => void createPages() }
							>
								{ __( 'Create the missing pages', 'blubiq' ) }
							</Button>
							<Button
								variant="secondary"
								onClick={ () => go( 'services' ) }
							>
								{ __( 'Scan the site', 'blubiq' ) }
							</Button>
						</div>
					</header>
					<ul className="zz-pv-checklist zz-pv-stagger">
						{ state.checks.map( ( check ) => {
							const target = checkView( check.tab );
							return (
								<li
									key={ check.id }
									className={ `is-${ check.status }` }
								>
									<CheckBadgeButton
										check={ check }
										onOpen={ setOpen }
									/>
									<div className="zz-pv-checklist__text">
										<strong>{ check.label }</strong>
										{ check.description && (
											<span>{ check.description }</span>
										) }
									</div>
									{ target && check.status !== 'ok' && (
										<Button
											variant="tertiary"
											className="zz-pv-checklist__go"
											onClick={ () => go( target ) }
										>
											{ __( 'Fix', 'blubiq' ) }
											<PIcon
												name="arrow-right"
												size={ 16 }
											/>
										</Button>
									) }
								</li>
							);
						} ) }
					</ul>
				</section>

				<aside className="zz-pv-side">
					<DocumentsInfoCard
						documents={ state.documents }
						norms={ state.norms }
						locale={ locale }
					/>
					{   }
					<ProSlot
						name="privacy.consentsCard"
						state={ state }
						locale={ locale }
						go={ go }
						locks={ config.locks }
						fallback={
							<section className="zz-stats-card">
								<ModuleProLock
									locks={ config.locks }
									feature="legal_consents"
									title={ __( 'Cookie choices', 'blubiq' ) }
									text={ __(
										'How many accept, customize or refuse cookies in the last 30 days, with the consent log.',
										'blubiq'
									) }
								/>
							</section>
						}
					/>
					<section className="zz-stats-card zz-pv-links">
						<h2>{ __( 'On the site', 'blubiq' ) }</h2>
						{   }
						<Button
							variant="secondary"
							className="zz-pv-card-button"
							href={ config.previewUrl }
							target="_blank"
							rel="noreferrer"
							icon={ <PIcon name="cookie" size={ 16 } /> }
						>
							{ __( 'See the banner on the site', 'blubiq' ) }
						</Button>
						{ state.documents
							.filter( ( doc ) => doc.url )
							.map( ( doc ) => (
								<a
									key={ doc.id }
									href={ doc.url }
									target="_blank"
									rel="noreferrer"
								>
									<PIcon name="file" size={ 16 } />
									{ doc.title }
								</a>
							) ) }
					</section>
				</aside>
			</div>
			{ open && (
				<CheckModal
					check={ open }
					checks={ state.checks }
					onClose={ () => setOpen( null ) }
					onOpen={ setOpen }
					onFix={
						checkView( open.tab )
							? ( item ) => {
									setOpen( null );
									go( checkView( item.tab ) as View );
								}
							: undefined
					}
				/>
			) }
		</>
	);
}

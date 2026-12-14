





import { DataTable } from '../ui/DataTable';
import { usePerPage } from '../ui/TableTools';
import { useEffect, useState } from 'react';
import { __, _n, sprintf } from '../i18n';
import { Button } from '@wordpress/components';
import { CountUp } from '../ui/motion';
import { errorMessage, privacyApi } from './api';
import { formatDateTime, formatNumber } from './format';
import { PIcon } from './icons';
import { LoadError, LoadingPill, Skeleton } from './loading';
import type { ViewProps } from './PrivacyApp';
import type { Withdrawal } from './types';

export function RequestsView( { config, state }: ViewProps ) {
	const locale = config.locale;
	const [ page, setPage ] = useState( 1 );
	const [ perPage, setPerPage ] = usePerPage( 'privacy-requests' );
	const [ data, setData ] = useState< {
		items: Withdrawal[];
		total: number;
		requests: {
			pending: number;
			confirmed: number;
			exportUrl: string;
			eraseUrl: string;
		};
	} | null >( null );
	const [ loading, setLoading ] = useState( true );
	const [ error, setError ] = useState( '' );
	const [ attempt, setAttempt ] = useState( 0 );

	useEffect( () => {
		let stale = false;
		setLoading( true );
		setError( '' );
		privacyApi
			.withdrawals( page, perPage )
			.then( ( result ) => ! stale && setData( result ) )
			.catch(
				( e ) =>
					! stale &&
					setError(
						errorMessage(
							e,
							__(
								'It wasn’t possible to read the requests.',
								'blubiq'
							)
						)
					)
			)
			.finally( () => ! stale && setLoading( false ) );
		return () => {
			stale = true;
		};
	}, [ page, perPage, attempt ] );

	const open =
		( data?.requests.pending ?? 0 ) + ( data?.requests.confirmed ?? 0 );

	return (
		<>
			<LoadError
				error={ error }
				onRetry={ () => setAttempt( ( n ) => n + 1 ) }
			/>
			<section className="zz-stats-card zz-pv-requests">
				<header className="zz-pv-card__head">
					<div>
						<h2>{ __( 'Personal data requests', 'blubiq' ) }</h2>
						<p className="zz-pv-muted">
							{ __(
								'Copy and deletion requests from the “Exercise your rights” form arrive in WordPress’s privacy tools after email confirmation; the others (rectification, objection, restriction) arrive by email at the privacy address. They must be handled within one month (Art. 12 GDPR).',
								'blubiq'
							) }
						</p>
					</div>
				</header>
				{ ! data && ! error && <Skeleton shape="tiles" count={ 2 } /> }
				{ data && (
					<div className="zz-stats__tiles zz-view-in">
						<div
							className={ `zz-pv-figure${ open ? ' is-bad' : '' }` }
						>
							<span className="zz-stats-tile__label">
								{ __( 'To handle', 'blubiq' ) }
							</span>
							<CountUp
								className="zz-stats-tile__value"
								value={ open }
								format={ ( n ) => formatNumber( n, locale ) }
							/>
							<span className="zz-pv-figure__sub">
								{ sprintf(
									/* translators: %d: Requests awaiting email confirmation. */
									_n(
										'%d awaiting confirmation',
										'%d awaiting confirmation',
										data.requests.pending,
										'blubiq'
									),
									data.requests.pending
								) }
							</span>
						</div>
						<div className="zz-pv-figure">
							<span className="zz-stats-tile__label">
								{ __( 'Withdrawals received', 'blubiq' ) }
							</span>
							<CountUp
								className="zz-stats-tile__value"
								value={ data.total }
								format={ ( n ) => formatNumber( n, locale ) }
							/>
							<span className="zz-pv-figure__sub">
								{ state.shop
									? __( 'from the site’s form', 'blubiq' )
									: __(
											'the site doesn’t sell online',
											'blubiq'
										) }
							</span>
						</div>
					</div>
				) }
				{   }
				<div className="zz-pv-actions">
					<Button
						variant="secondary"
						size="compact"
						href={ data?.requests.exportUrl }
						icon={ <PIcon name="download" size={ 14 } /> }
					>
						{ __( 'Export personal data', 'blubiq' ) }
					</Button>
					<Button
						variant="secondary"
						size="compact"
						href={ data?.requests.eraseUrl }
						icon={ <PIcon name="trash" size={ 14 } /> }
					>
						{ __( 'Erase personal data', 'blubiq' ) }
					</Button>
				</div>
			</section>

			<section className="zz-stats-card">
				<h2>{ __( 'Withdrawal statements', 'blubiq' ) }</h2>
				<p className="zz-pv-muted">
					{ __(
						'The customer immediately received an email confirmation with the text of the statement, the date and the time; with WooCommerce you also find a note on the order. The rows stay even if the customer asks for their data to be deleted: they are needed to prove the withdrawal.',
						'blubiq'
					) }
				</p>
				{ ! data && ! error && <Skeleton shape="table" count={ 4 } /> }
				{ data && data.items.length > 0 && (
					<div
						className={ `zz-pv-requests__data zz-view-in${
							loading ? ' is-loading' : ''
						}` }
						aria-busy={ loading }
					>
						{ loading && <LoadingPill /> }
						<DataTable
							label={ __( 'Withdrawal statements', 'blubiq' ) }
							className="zz-pv-table"
							rows={ data.items }
							rowKey={ ( row ) => row.id }
							
							server={ {
								page,
								total: data.total,
								perPage,
								onPage: setPage,
								onPerPage: ( next ) => {
									setPage( 1 );
									setPerPage( next );
								},
							} }
							columns={ [
								{
									key: 'createdAt',
									label: __( 'Receipt', 'blubiq' ),
									sortable: false,
									value: ( row ) =>
										formatDateTime( row.createdAt, locale ),
								},
								{
									key: 'customer',
									label: __( 'Customer', 'blubiq' ),
									sortable: false,
									value: ( row ) =>
										`${ row.name } ${ row.email }`,
									render: ( row ) => (
										<>
											{ row.name }
											<br />
											<a href={ `mailto:${ row.email }` }>
												{ row.email }
											</a>
										</>
									),
								},
								{
									key: 'order',
									label: __( 'Order', 'blubiq' ),
									sortable: false,
									value: ( row ) =>
										[ row.orderRef, row.orderDate ]
											.filter( Boolean )
											.join( ' · ' ),
									render: ( row ) => (
										<>
											{ row.orderUrl ? (
												<a href={ row.orderUrl }>
													{ row.orderRef }
												</a>
											) : (
												row.orderRef
											) }
											{ row.orderDate && (
												<span className="zz-pv-muted">
													{ ' ' }
													· { row.orderDate }
												</span>
											) }
										</>
									),
								},
								{
									key: 'items',
									label: __( 'Goods or services', 'blubiq' ),
									sortable: false,
									value: ( row ) =>
										row.items ||
										__( 'The whole order', 'blubiq' ),
								},
								{
									key: 'notes',
									label: __( 'Notes', 'blubiq' ),
									sortable: false,
									value: ( row ) => row.notes,
								},
							] }
						/>
					</div>
				) }
				{ data && ! data.items.length && (
					<p className="zz-stats__empty zz-fade">
						{ __(
							'No withdrawal statement received from the site.',
							'blubiq'
						) }
					</p>
				) }
			</section>
		</>
	);
}

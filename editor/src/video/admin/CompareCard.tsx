





import { __, sprintf, _x } from '../../i18n';
import { DataTable } from '../../ui/DataTable';
import { Card } from '../../pixels/admin/ui';
import {
	PRICES_DATE,
	SCENARIO,
	compareCosts,
	withListPrices,
	type CompareRow,
} from './compare';
import { Logos } from './Logos';
import type { Provider, VideoAdminConfig } from './types';
import { uiLocale } from '../../ui/locale';

const money = new Intl.NumberFormat( uiLocale(), {
	style: 'currency',
	currency: 'EUR',
	maximumFractionDigits: 0,
} );

const date = new Intl.DateTimeFormat( uiLocale(), {
	dateStyle: 'long',
} ).format( new Date( `${ PRICES_DATE }T12:00:00` ) );

export function CompareCard( {
	config,
	providers,
}: {
	config: VideoAdminConfig;
	providers: Provider[];
} ) {
	const byId = new Map( providers.map( ( p ) => [ p.id, p ] ) );
	const rows = compareCosts(
		SCENARIO,
		withListPrices( config.prices )
	).filter( ( row ) => byId.has( row.id ) );
	if ( rows.length < 2 || ! byId.has( 'service' ) ) {
		return null;
	}
	const part = ( row: CompareRow, value: number ) => {
		if ( 'service' === row.id ) {
			return __( 'Included', 'blubiq' );
		}
		return 0 === value ? __( 'Free', 'blubiq' ) : money.format( value );
	};
	const columns = [
		{
			key: 'name',
			label: __( 'Connection', 'blubiq' ),
			value: ( row: CompareRow ) => byId.get( row.id )?.label ?? '',
			render: ( row: CompareRow ) => {
				const provider = byId.get( row.id );
				return (
					<span className="bqvideo-compare__name">
						<Logos
							logos={ config.logos }
							names={ provider?.logos ?? [] }
							size={ 20 }
						/>
						<span>{ provider?.label }</span>
					</span>
				);
			},
		},
		{
			key: 'storage',
			label: __( 'Space', 'blubiq' ),
			numeric: true,
			value: ( row: CompareRow ) => row.storage,
			render: ( row: CompareRow ) => part( row, row.storage ),
		},
		{
			key: 'encoding',
			label: _x(
				'Transcoding',
				'noun, video comparison label',
				'blubiq'
			),
			numeric: true,
			value: ( row: CompareRow ) => row.encoding,
			render: ( row: CompareRow ) => part( row, row.encoding ),
		},
		{
			key: 'delivery',
			label: _x( 'Views', 'page views, statistics', 'blubiq' ),
			numeric: true,
			value: ( row: CompareRow ) => row.delivery,
			render: ( row: CompareRow ) => part( row, row.delivery ),
		},
		{
			key: 'total',
			label: __( 'Per month, with Pro features', 'blubiq' ),
			numeric: true,
			value: ( row: CompareRow ) => row.total,
			render: ( row: CompareRow ) => (
				<strong>{ money.format( row.total ) }</strong>
			),
		},
	];
	return (
		<Card
			title={ __( 'How much it costs, compared', 'blubiq' ) }
			sub={ sprintf(
				/* translators: 1: Hours in the library, 2: New hours per month, 3: Hours watched per month, 4: Pricing date. */
				__(
					'A typical month: %1$d hours of video in the library, %2$d new hours in HD, %3$s hours watched. Prices read on %4$s from the providers’ pages.',
					'blubiq'
				),
				SCENARIO.libraryHours,
				SCENARIO.newHours,
				SCENARIO.watchedHours.toLocaleString( uiLocale() ),
				date
			) }
		>
			<div className="bqvideo-compare">
				<DataTable< CompareRow >
					label={ __( 'Cost comparison', 'blubiq' ) }
					rows={ rows }
					rowKey={ ( row ) => row.id }
					columns={ columns }
					select={ false }
					perPage={ false }
					
					sortBy="order"
					rowClass={ ( row ) =>
						'service' === row.id ? 'is-ours' : ''
					}
				/>
			</div>
			<p className="bqvideo-compare__note">
				{ __(
					'With the bqVideo service (Video Pro plan) storage, transcoding and bandwidth are in the price, with no accounts or cards to connect. With your own tools you pay the providers, in dollars (here $1 counts as €1), plus the Pro license with your own tools to get the same features. Bunny with the lowest prices, AWS with MediaConvert Basic, S3 and CloudFront. Taxes are not included.',
					'blubiq'
				) }
			</p>
		</Card>
	);
}

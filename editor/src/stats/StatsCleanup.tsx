







import { DateField } from '../ui/DateTimeField';
import { useEffect, useState } from 'react';
import { __, sprintf, _x } from '../i18n';
import { Button, Notice, TextControl } from '@wordpress/components';
import { Details } from '../ui/Collapse';
import { Skeleton } from '../ui/Loader';
import { DataTable } from '../ui/DataTable';
import { PagePicker, type SitePage } from '../ui/PagePicker';
import { confirmMessage } from '../ui/confirm';
import { statsApi } from './api';
import { formatNumber } from './format';
import { Card } from './Panels';
import type { CleanAction, Storage } from './types';







export function formatBytes( bytes: number, locale: string ): string {
	const units = [ 'B', 'KB', 'MB', 'GB' ];
	let value = bytes;
	let unit = 0;
	while ( value >= 1024 && unit < units.length - 1 ) {
		value /= 1024;
		unit++;
	}
	return `${ value.toLocaleString( locale, {
		maximumFractionDigits: unit ? 1 : 0,
	} ) } ${ units[ unit ] }`;
}

 
const tableLabel = ( name: string ): string =>
	(
		( {
			paths: __( 'Page addresses', 'blubiq' ),
			visits: __( 'Visits one by one', 'blubiq' ),
			hits: __( 'Pages viewed one by one', 'blubiq' ),
			events: __( 'Actions one by one', 'blubiq' ),
			daily: __( 'Totals per day', 'blubiq' ),
			sections: __( 'Page sections', 'blubiq' ),
			clicks: __( 'Click map', 'blubiq' ),
			people: __( 'Recognized people (returning)', 'blubiq' ),
			cohorts: __( 'Returning cohorts', 'blubiq' ),
		} ) as Record< string, string >
	 )[ name ] ?? name;

 
const message = ( error: unknown ): string =>
	( error as { message?: string } )?.message ??
	__( 'The cleanup could not be done: try again.', 'blubiq' );








function Row( {
	text,
	children,
}: {
	text: string;
	children: React.ReactNode;
} ) {
	return (
		<div className="zz-stats-cleanup__row">
			<p>{ text }</p>
			<div className="zz-stats-cleanup__controls">{ children }</div>
		</div>
	);
}

export function StatsCleanup( {
	siteName,
	locale,
}: {
	siteName: string;
	locale: string;
} ) {
	const [ storage, setStorage ] = useState< Storage | null >( null );
	const [ busy, setBusy ] = useState< CleanAction | '' >( '' );
	const [ notice, setNotice ] = useState< {
		status: 'success' | 'error';
		text: string;
	} | null >( null );
	const [ days, setDays ] = useState( '30' );
	const [ from, setFrom ] = useState( '' );
	const [ to, setTo ] = useState( '' );
	const [ page, setPage ] = useState< SitePage[] >( [] );
	const [ confirm, setConfirm ] = useState( '' );
	const n = ( value: number ) => formatNumber( value, locale );
	const postId = page[ 0 ]?.id ?? 0;

	useEffect( () => {
		statsApi
			.storage()
			.then( setStorage )
			.catch( ( e ) =>
				setNotice( { status: 'error', text: message( e ) } )
			);
	}, [] );

	const run = async (
		action: CleanAction,
		question: string,
		args: Parameters< typeof statsApi.clean >[ 1 ] = {}
	) => {
		if (
			action !== 'optimize' &&
			! ( await confirmMessage( question, {
				confirmLabel: _x( 'Delete', 'verb, erase data', 'blubiq' ),
				tone: 'danger',
			} ) )
		) {
			return;
		}
		setBusy( action );
		setNotice( null );
		try {
			const next = await statsApi.clean( action, args );
			setStorage( next );
			setNotice( {
				status: 'success',
				text:
					action === 'optimize'
						? __( 'Tables optimized.', 'blubiq' )
						: sprintf(
								/* translators: %s: Deleted rows. */
								__( 'Done: %s rows deleted.', 'blubiq' ),
								n( next.deleted ?? 0 )
							),
			} );
			setConfirm( '' );
		} catch ( e ) {
			setNotice( { status: 'error', text: message( e ) } );
		}
		setBusy( '' );
	};

	return (
		<div className="zz-stats-view zz-stats-cleanup">
			<Card
				title={ __( 'Statistics data', 'blubiq' ) }
				subtitle={
					storage
						? sprintf(
								/* translators: 1: Table size, 2: City database size, 3: First day with visits. */
								__(
									'The statistics tables weigh %1$s in the database; the city database %2$s on disk. Visits one by one start from %3$s.',
									'blubiq'
								),
								formatBytes( storage.total, locale ),
								formatBytes( storage.geo, locale ),
								storage.oldest || '—'
							)
						: undefined
				}
			>
				{ ! storage && ! notice && (
					<Skeleton shape="lines" count={ 3 } />
				) }
				{ storage && (
					<Details
						defaultOpen={ false }
						chevron
						className="zz-stats-cleanup__tables"
						summary={ __( 'Table by table', 'blubiq' ) }
					>
						<DataTable< Storage[ 'tables' ][ number ] >
							id="stats:storage"
							label={ __( 'Statistics tables', 'blubiq' ) }
							rows={ storage.tables }
							rowKey={ ( row ) => row.table }
							sortBy="bytes"
							compact
							columns={ [
								{
									key: 'name',
									label: __( 'Data', 'blubiq' ),
									value: ( row ) => tableLabel( row.name ),
									render: ( row ) => (
										<>
											{ tableLabel( row.name ) }{ ' ' }
											<code>{ row.table }</code>
										</>
									),
								},
								{
									key: 'rows',
									label: __( 'Rows', 'blubiq' ),
									numeric: true,
									value: ( row ) => row.rows,
									format: ( value ) => n( value ),
								},
								{
									key: 'bytes',
									label: __( 'Size', 'blubiq' ),
									numeric: true,
									bar: true,
									value: ( row ) => row.bytes,
									format: ( value ) =>
										formatBytes( value, locale ),
								},
							] }
						/>
					</Details>
				) }
				{ notice && (
					<Notice status={ notice.status } isDismissible={ false }>
						{ notice.text }
					</Notice>
				) }
			</Card>

			<Card title={ __( 'Lighten', 'blubiq' ) } index={ 1 }>
				<Row
					text={ __(
						'Remove visits one by one older than this many days. The totals per day remain: only the cross filters change on the removed days.',
						'blubiq'
					) }
				>
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						type="number"
						min={ 1 }
						label={ __( 'Days to keep', 'blubiq' ) }
						value={ days }
						onChange={ setDays }
					/>
					<Button
						variant="secondary"
						__next40pxDefaultSize
						isBusy={ busy === 'detail' }
						disabled={ !! busy }
						onClick={ () =>
							void run(
								'detail',
								__(
									'Delete the older visits one by one?',
									'blubiq'
								),
								{ days: Number( days ) }
							)
						}
					>
						{ __( 'Remove old detail', 'blubiq' ) }
					</Button>
				</Row>
				<Row
					text={ __(
						'Deletes a whole period, for example a spike of fake visits or tests before publishing: visits, totals, sections and the map for those days.',
						'blubiq'
					) }
				>
					<DateField
						label={ _x(
							'From',
							'date start, masculine',
							'blubiq'
						) }
						value={ from }
						max={ to || undefined }
						onChange={ ( value ) => setFrom( value ?? '' ) }
					/>
					<DateField
						label={ __( 'To', 'blubiq' ) }
						value={ to }
						min={ from || undefined }
						onChange={ ( value ) => setTo( value ?? '' ) }
					/>
					<Button
						variant="primary"
						__next40pxDefaultSize
						isDestructive
						isBusy={ busy === 'range' }
						disabled={ !! busy || ! from || ! to }
						onClick={ () =>
							void run(
								'range',
								__(
									'Delete all statistics for these days? They can’t be recovered.',
									'blubiq'
								),
								{ from, to }
							)
						}
					>
						{ __( 'Delete the period', 'blubiq' ) }
					</Button>
				</Row>
				<Row
					text={ __(
						'Deletes a page’s statistics (sections, map, pages viewed, actions and totals), for example after rebuilding it from scratch.',
						'blubiq'
					) }
				>
					<div className="zz-stats-cleanup__page">
						<PagePicker
							label={ __( 'Page', 'blubiq' ) }
							placeholder={ __( 'Search a page…', 'blubiq' ) }
							value={ page }
							onChange={ setPage }
							max={ 1 }
						/>
					</div>
					<Button
						variant="primary"
						__next40pxDefaultSize
						isDestructive
						isBusy={ busy === 'page' }
						disabled={ !! busy || ! postId }
						onClick={ () =>
							void run(
								'page',
								sprintf(
									/* translators: %s: Page title. */
									__(
										'Delete all statistics for “%s”?',
										'blubiq'
									),
									page[ 0 ]?.title ?? ''
								),
								{ postId }
							)
						}
					>
						{ __( 'Delete the page', 'blubiq' ) }
					</Button>
				</Row>
				<Row
					text={ __(
						'Empties only part of it: the click map, returning visitors (recognized people and cohorts; the code in browsers no longer works) or regions and cities with their database.',
						'blubiq'
					) }
				>
					<Button
						variant="secondary"
						__next40pxDefaultSize
						isBusy={ busy === 'heatmap' }
						disabled={ !! busy }
						onClick={ () =>
							void run(
								'heatmap',
								__( 'Empty the click map?', 'blubiq' )
							)
						}
					>
						{ __( 'Empty the click map', 'blubiq' ) }
					</Button>
					<Button
						variant="secondary"
						__next40pxDefaultSize
						isBusy={ busy === 'returning' }
						disabled={ !! busy }
						onClick={ () =>
							void run(
								'returning',
								__( 'Forget all recognized people?', 'blubiq' )
							)
						}
					>
						{ __( 'Forget returning visitors', 'blubiq' ) }
					</Button>
					<Button
						variant="secondary"
						__next40pxDefaultSize
						isBusy={ busy === 'geo' }
						disabled={ !! busy }
						onClick={ () =>
							void run(
								'geo',
								__(
									'Remove regions and cities from the statistics and the city database?',
									'blubiq'
								)
							)
						}
					>
						{ __( 'Remove regions and cities', 'blubiq' ) }
					</Button>
				</Row>
				<Row
					text={ __(
						'After a big cleanup, optimize the tables: the database returns the freed space.',
						'blubiq'
					) }
				>
					<Button
						variant="secondary"
						__next40pxDefaultSize
						isBusy={ busy === 'optimize' }
						disabled={ !! busy }
						onClick={ () => void run( 'optimize', '' ) }
					>
						{ __( 'Optimize tables', 'blubiq' ) }
					</Button>
				</Row>
			</Card>

			<Card
				title={ _x(
					'Start from scratch',
					'stats cleanup, restart',
					'blubiq'
				) }
				className="zz-stats-cleanup__danger"
				index={ 2 }
			>
				<Row
					text={ sprintf(
						/* translators: %s: Site name. */
						__(
							'Deletes all statistics and starts from scratch. To confirm, enter the site name: %s',
							'blubiq'
						),
						siteName
					) }
				>
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Site name', 'blubiq' ) }
						value={ confirm }
						onChange={ setConfirm }
					/>
					<Button
						variant="primary"
						__next40pxDefaultSize
						isDestructive
						isBusy={ busy === 'all' }
						disabled={
							!! busy || confirm.trim() !== siteName.trim()
						}
						onClick={ () =>
							void run(
								'all',
								__(
									'Delete all statistics? They can’t be recovered.',
									'blubiq'
								),
								{ confirm }
							)
						}
					>
						{ __( 'Delete everything', 'blubiq' ) }
					</Button>
				</Row>
			</Card>
		</div>
	);
}

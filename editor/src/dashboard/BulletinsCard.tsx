








import { useState } from 'react';
import { __, _n, sprintf, _x } from '../i18n';
import { Details } from '../ui/Collapse';
import { Icon } from '../ui/Icon';
import { Skeleton } from '../ui/Loader';
import { dashboardApi, useRemote } from './api';
import { ActionButton, Badge, ErrorState, errorMessage } from './parts';
import type { Bulletin, Bulletins, DashboardConfig } from './types';







const day = ( iso: string, locale: string ): string => {
	if ( ! iso ) {
		return '';
	}
	try {
		return new Intl.DateTimeFormat( locale, {
			day: 'numeric',
			month: 'short',
			year: 'numeric',
		} ).format( new Date( iso ) );
	} catch {
		return '';
	}
};






const workStatus = ( item: Bulletin ): string => {
	if ( 'risolto' !== item.status ) {
		return __( 'We’re working on it', 'blubiq' );
	}
	return item.fixedIn
		? sprintf(
				/* translators: %s: Version with the fix. */
				__( 'Fixed in version %s', 'blubiq' ),
				item.fixedIn
			)
		: __( 'Fixed', 'blubiq' );
};







function OfficialLink( { item }: { item: Bulletin } ) {
	const link = item.link[ 0 ];
	if ( ! link ) {
		return null;
	}
	return (
		<a
			className="zz-dash-alert__link"
			href={ link.url }
			target="_blank"
			rel="noopener noreferrer"
		>
			{ link.title || __( 'Read the official bulletin', 'blubiq' ) }
			<Icon name="external" size={ 13 } />
			<span className="screen-reader-text">
				{ __( '(new tab)', 'blubiq' ) }
			</span>
		</a>
	);
}









function BulletinItem( {
	item,
	locale,
	onRead,
}: {
	item: Bulletin;
	locale: string;
	onRead: ( id: string ) => Promise< void >;
} ) {
	const [ busy, setBusy ] = useState( false );
	const meta = [
		item.products.join( ', ' ),
		item.versions &&
			sprintf(
				/* translators: %s: Affected versions. */
				__( 'versions %s', 'blubiq' ),
				item.versions
			),
		day( item.updated || item.sent, locale ),
	].filter( Boolean );

	return (
		<li className={ `zz-dash-bulletin is-${ item.tone }` }>
			<span className="zz-dash-alert__title">
				{ item.title }
				<Badge tone={ item.tone }>{ item.severityLabel }</Badge>
			</span>
			{ meta.length > 0 && (
				<span className="zz-dash-alert__meta">
					{ meta.join( ' · ' ) }
				</span>
			) }
			{ item.what && (
				<span className="zz-dash-alert__fix">{ item.what }</span>
			) }
			{ item.risks && (
				<span className="zz-dash-alert__fix">
					<strong>{ __( 'Risks:', 'blubiq' ) }</strong> { item.risks }
				</span>
			) }
			{ item.action ? (
				<span className="zz-dash-bulletin__todo is-action">
					<Icon name="triangle-alert" size={ 14 } />
					<span>
						<strong>{ __( 'To do now:', 'blubiq' ) }</strong>{ ' ' }
						{ item.action }
					</span>
				</span>
			) : (
				<span className="zz-dash-bulletin__todo is-calm">
					<Icon name="check" size={ 14 } />
					<span>
						<strong>
							{ __( 'No action needed on your part', 'blubiq' ) }
						</strong>
						{ item.calm && ` ${ item.calm }` }
					</span>
				</span>
			) }
			<span className="zz-dash-alert__meta">{ workStatus( item ) }</span>
			<span className="zz-dash-bulletin__foot">
				<OfficialLink item={ item } />
				<ActionButton
					busy={ busy }
					onClick={ () => {
						setBusy( true );
						onRead( item.id ).finally( () => setBusy( false ) );
					} }
				>
					{ _x( 'Mark as read', 'masculine, bulletin', 'blubiq' ) }
				</ActionButton>
			</span>
		</li>
	);
}

export function BulletinsCard( { config }: { config: DashboardConfig } ) {
	const { locale } = config;
	const { data, error, retry } = useRemote(
		dashboardApi.bulletins,
		'bulletins'
	);
	const [ local, setLocal ] = useState< Bulletins | null >( null );
	const [ readError, setReadError ] = useState( '' );
	const current = local ?? data;

	if ( ! current ) {
		return error ? (
			<ErrorState message={ error } onRetry={ retry } />
		) : (
			<Skeleton
				shape="panel"
				count={ 2 }
				label={ __( 'Loading security bulletins…', 'blubiq' ) }
			/>
		);
	}

	const fresh = current.items.filter( ( item ) => ! item.read );
	const read = current.items.filter( ( item ) => item.read );

	const markRead = async ( id: string ) => {
		try {
			setLocal( await dashboardApi.readBulletin( id ) );
			setReadError( '' );
		} catch ( reason ) {
			setReadError( errorMessage( reason ) );
		}
	};

	return (
		<div className="zz-dash-bulletins zz-view-in">
			{ fresh.length > 0 ? (
				<>
					<p className="zz-dash-alert__lead">
						<Icon name="shield-alert" size={ 16 } />
						{ sprintf(
							/* translators: %d: New bulletins. */
							_n(
								'%d new bulletin',
								'%d new bulletins',
								fresh.length,
								'blubiq'
							),
							fresh.length
						) }
					</p>
					<ul className="zz-dash-bulletins__list">
						{ fresh.map( ( item ) => (
							<BulletinItem
								key={ item.id }
								item={ item }
								locale={ locale }
								onRead={ markRead }
							/>
						) ) }
					</ul>
				</>
			) : (
				<p className="zz-dash__note is-ok">
					{ __(
						'No new bulletins: blubiq has no open vulnerabilities that affect you.',
						'blubiq'
					) }
				</p>
			) }
			{ readError && (
				<p className="zz-dash__note is-error" role="alert">
					{ readError }
				</p>
			) }
			{ current.error && (
				<p className="zz-dash__note">
					{ sprintf(
						/* translators: %s: Error from the management system. */
						__( 'Last update failed: %s', 'blubiq' ),
						current.error
					) }
				</p>
			) }
			{ read.length > 0 && (
				<Details
					defaultOpen={ false }
					chevron
					className="zz-dash-bulletins__read"
					summary={ sprintf(
						/* translators: %d: Bulletins already read. */
						__( 'Already read (%d)', 'blubiq' ),
						read.length
					) }
				>
					<ul className="zz-dash-bulletins__past">
						{ read.map( ( item ) => (
							<li key={ item.id }>
								<span className="zz-dash-alert__title">
									{ item.title }
									<Badge
										tone={
											'risolto' === item.status
												? 'ok'
												: item.tone
										}
									>
										{ 'risolto' === item.status
											? __( 'Fixed', 'blubiq' )
											: __(
													'We’re working on it',
													'blubiq'
												) }
									</Badge>
								</span>
								<OfficialLink item={ item } />
							</li>
						) ) }
					</ul>
				</Details>
			) }
		</div>
	);
}

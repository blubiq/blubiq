












import { useCallback, useEffect, useState } from 'react';
import { Button, Notice, TextControl } from '@wordpress/components';
import { __, _n, sprintf, _x } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { Select } from '../../ui/Select';
import { Skeleton } from '../../ui/Loader';
import { Pill } from '../../pixels/admin/ui';
import { errorText } from '../../security/admin/api';
import { backupApi } from './api';
import { useBackup } from './context';
import { bytes, dateTime, filesCount } from './format';
import { ActionButton, Empty } from './parts';
import { PhraseModal, when } from './CloudPhrase';
import { busyReason, useJob } from './useJob';
import type {
	BackupJob,
	CloudKeyAsk,
	CloudKeys,
	CloudSite,
	RemoteSet,
} from './types';






const stateLabel = ( state: CloudKeyAsk[ 'state' ] ): string =>
	( {
		codice: __( 'Waiting for the code', 'blubiq' ),
		attesa: __( 'Pending', 'blubiq' ),
		pronta: _x( 'Ready', 'feminine', 'blubiq' ),
		ritirata: __( 'Withdrawn', 'blubiq' ),
		annullata: __( 'Canceled', 'blubiq' ),
		rifiutata: _x( 'Rejected', 'feminine, site request', 'blubiq' ),
		scaduta: __( 'Expired', 'blubiq' ),
	} )[ state ];








export function CloudSitesPanel( {
	onJob,
	onChoose,
}: {
	onJob: ( job: BackupJob ) => void;
	onChoose: ( set: string ) => void;
} ) {
	const { config, notify } = useBackup();
	const control = useJob();
	const [ sites, setSites ] = useState< CloudSite[] | null >( null );
	const [ keys, setKeys ] = useState< CloudKeys >( {
		requests: [],
		recovered: [],
	} );
	const [ install, setInstall ] = useState( '' );
	const [ sets, setSets ] = useState< RemoteSet[] | null >( null );
	const [ error, setError ] = useState( '' );
	const [ phrase, setPhrase ] = useState( '' );
	const [ code, setCode ] = useState( '' );
	const [ shown, setShown ] = useState( '' );

	const loadSites = useCallback( async () => {
		setError( '' );
		try {
			const out = await backupApi.cloudSites();
			setSites( out.sites );
			setKeys( { requests: out.requests, recovered: out.recovered } );
			setInstall( ( current ) =>
				out.sites.some( ( site ) => site.install === current )
					? current
					: ( out.sites[ 0 ]?.install ?? '' )
			);
		} catch ( failure ) {
			setSites( [] );
			setError(
				errorText(
					failure,
					__(
						'bqBackup Cloud isn’t responding: try again.',
						'blubiq'
					)
				)
			);
		}
	}, [] );

	useEffect( () => {
		void loadSites();
	}, [ loadSites ] );

	useEffect( () => {
		if ( ! install ) {
			return;
		}
		setSets( null );
		backupApi
			.cloudSiteSets( install )
			.then( ( out ) => setSets( out.sets ) )
			.catch( ( failure ) => {
				setSets( [] );
				setError(
					errorText(
						failure,
						__(
							'That site’s backups can’t be read: try again.',
							'blubiq'
						)
					)
				);
			} );
	}, [ install ] );

	




	const keyCall = async < T extends CloudKeys >(
		call: () => Promise< T >
	): Promise< T | null > => {
		try {
			const out = await call();
			setKeys( { requests: out.requests, recovered: out.recovered } );
			return out;
		} catch ( failure ) {
			notify(
				errorText(
					failure,
					__( 'It didn’t work: try again.', 'blubiq' )
				),
				'error'
			);
			return null;
		}
	};

	if ( sites === null ) {
		return (
			<Skeleton
				shape="table"
				count={ 3 }
				label={ __(
					'Looking for the account’s other sites…',
					'blubiq'
				) }
			/>
		);
	}

	if ( ! sites.length ) {
		return (
			<Empty icon="layers" title={ __( 'No other sites', 'blubiq' ) }>
				{ error ? (
					<Notice status="error" isDismissible={ false }>
						{ error }
					</Notice>
				) : (
					<p className="zz-px-muted">
						{ __(
							'No other site connected to your blubiq account has backups in bqBackup Cloud.',
							'blubiq'
						) }
					</p>
				) }
			</Empty>
		);
	}

	const site = sites.find( ( item ) => item.install === install );
	const known = !! site?.known.length;
	const missing =
		site?.keyIds.find( ( id ) => ! site.known.includes( id ) ) ?? '';
	const asks = keys.requests.filter( ( item ) => item.other === install );
	const open = asks.find( ( item ) =>
		[ 'codice', 'attesa', 'pronta' ].includes( item.state )
	);

	




	const fetchReason = ( set: RemoteSet ): string => {
		if ( control.running ) {
			return busyReason();
		}
		return ! set.local && ! known && ! phrase
			? __( 'Enter the recovery phrase first.', 'blubiq' )
			: '';
	};

	const fetch = async ( set: RemoteSet ) => {
		try {
			onJob( await backupApi.cloudSiteFetch( install, set.id, phrase ) );
		} catch ( failure ) {
			notify(
				errorText(
					failure,
					__( 'It didn’t start: try again.', 'blubiq' )
				),
				'error'
			);
		}
	};

	const collect = async ( item: CloudKeyAsk ) => {
		const out = await keyCall( () =>
			backupApi.cloudKeyCollect( item.request )
		);
		if ( out?.phrase ) {
			setShown( out.phrase );
			void loadSites();
		}
	};

	return (
		<div className="zz-bk-remote zz-bk-cloud-sites">
			<div className="zz-px-fields">
				<Select
					label={ __( 'Site', 'blubiq' ) }
					value={ install }
					options={ sites.map( ( item ) => ( {
						value: item.install,
						label: `${ item.site } · ${ sprintf(
							/* translators: %d: Number of backups. */
							_n(
								'%d backup',
								'%d backups',
								item.backups,
								'blubiq'
							),
							item.backups
						) } · ${ bytes( item.bytes ) }`,
					} ) ) }
					onChange={ setInstall }
				/>
			</div>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }

			{ site && (
				<div className="zz-bk-phrase">
					{ known ? (
						<p className="zz-bk-ok">
							<Icon name="check" size={ 16 } />
							{ __(
								'This site knows the key to these backups: they open on their own.',
								'blubiq'
							) }
						</p>
					) : (
						<>
							<p className="zz-bk-phrase__note">
								<Icon name="lock" size={ 16 } />
								<span>
									{ __(
										'The backups are encrypted: enter the previous site’s recovery phrase.',
										'blubiq'
									) }
								</span>
							</p>
							<TextControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								type="password"
								autoComplete="off"
								label={ __( 'Recovery phrase', 'blubiq' ) }
								value={ phrase }
								onChange={ setPhrase }
							/>
						</>
					) }

					{ ! known && ! open && missing && site.copy && (
						<div className="zz-bk-cloud-sites__lost">
							<span className="zz-px-muted">
								{ __(
									'Don’t have the phrase? The service keeps a copy: it gives it to you after an email code and a 24-hour wait, for security.',
									'blubiq'
								) }
							</span>
							<ActionButton
								icon="lock"
								onClick={ () =>
									keyCall( () =>
										backupApi.cloudKeyAsk(
											install,
											missing,
											site.site
										)
									)
								}
							>
								{ __( 'I lost the phrase', 'blubiq' ) }
							</ActionButton>
						</div>
					) }
					{ ! known && ! site.copy && (
						<p className="zz-px-muted">
							{ __(
								'The previous site turned off the key copy: without its phrase these backups can’t be opened.',
								'blubiq'
							) }
						</p>
					) }

					{ asks.map( ( item ) => (
						<div key={ item.request } className="zz-bk-cloud-ask">
							<div className="zz-bk-cloud-ask__head">
								<strong>
									{ __( 'Key request', 'blubiq' ) }
								</strong>
								<Pill
									tone={
										item.state === 'pronta' ||
										item.state === 'ritirata'
											? 'ok'
											: 'off'
									}
								>
									{ stateLabel( item.state ) }
								</Pill>
							</div>
							{ item.state === 'codice' && (
								<>
									<p className="zz-px-muted">
										{ __(
											'We sent a 6-digit code to your blubiq account’s email (valid for 30 minutes). If the account has two-step verification, that code works too.',
											'blubiq'
										) }
									</p>
									<div className="zz-bk-phrase__row">
										<TextControl
											__next40pxDefaultSize
											__nextHasNoMarginBottom
											label={ __( 'Code', 'blubiq' ) }
											inputMode="numeric"
											autoComplete="one-time-code"
											value={ code }
											onChange={ setCode }
										/>
										<ActionButton
											icon="check"
											reason={
												code.replace( /\D/g, '' )
													.length === 6
													? ''
													: __(
															'Enter the 6 digits.',
															'blubiq'
														)
											}
											onClick={ async () => {
												if (
													await keyCall( () =>
														backupApi.cloudKeyConfirm(
															item.request,
															code
														)
													)
												) {
													setCode( '' );
												}
											} }
										>
											{ __( 'Confirm', 'blubiq' ) }
										</ActionButton>
									</div>
								</>
							) }
							{ item.state === 'attesa' && (
								<>
									<p className="zz-px-muted">
										{ sprintf(
											/* translators: %s: Date and time. */
											__(
												'For security, the key arrives after 24 hours: it will be ready on %s. Your account received an email with “Cancel”, in case it wasn’t you.',
												'blubiq'
											),
											when(
												item.ready,
												config.timezone
											) || '…'
										) }
									</p>
									<ActionButton
										icon="refresh"
										onClick={ () =>
											keyCall( backupApi.cloudKeys )
										}
									>
										{ __( 'Check now', 'blubiq' ) }
									</ActionButton>
								</>
							) }
							{ item.state === 'pronta' && (
								<ActionButton
									variant="primary"
									icon="lock"
									onClick={ () => collect( item ) }
								>
									{ __( 'Withdraw the key', 'blubiq' ) }
								</ActionButton>
							) }
							{ ! [ 'codice', 'attesa', 'pronta' ].includes(
								item.state
							) && (
								<Button
									variant="link"
									onClick={ () =>
										void keyCall( () =>
											backupApi.cloudKeyDrop(
												item.request
											)
										)
									}
								>
									{ __( 'Remove from the list', 'blubiq' ) }
								</Button>
							) }
						</div>
					) ) }
				</div>
			) }

			{ sets === null && (
				<Skeleton
					shape="table"
					count={ 4 }
					label={ __( 'Reading the site’s backups…', 'blubiq' ) }
				/>
			) }
			{ sets && ! sets.length && (
				<p className="zz-px-muted">
					{ __( 'This site has no backups in the Cloud.', 'blubiq' ) }
				</p>
			) }
			{ !! sets?.length && (
				<ul className="zz-bk-files">
					{ [ ...sets ]
						.sort( ( a, b ) => b.created - a.created )
						.map( ( set ) => (
							<li key={ set.id }>
								<span className="zz-bk-files__name">
									<Icon name="layers" size={ 16 } />
									<strong>
										{ dateTime(
											set.created,
											config.timezone
										) }
									</strong>
								</span>
								<span className="zz-bk-files__meta">
									<span className="zz-px-muted">
										{ bytes( set.size ) }
										{ ' · ' }
										{ filesCount( set.files ) }
									</span>
									{ set.local && (
										<Pill tone="ok">
											{ __(
												'Already on the server',
												'blubiq'
											) }
										</Pill>
									) }
								</span>
								<span className="zz-bk-files__actions">
									<ActionButton
										variant="primary"
										icon={
											set.local ? undefined : 'download'
										}
										reason={ fetchReason( set ) }
										onClick={ () =>
											set.local
												? onChoose( set.id )
												: fetch( set )
										}
									>
										{ set.local
											? __( 'Use this backup', 'blubiq' )
											: __(
													'Download to the server',
													'blubiq'
												) }
									</ActionButton>
								</span>
							</li>
						) ) }
				</ul>
			) }

			{ shown && (
				<PhraseModal
					phrase={ shown }
					title={ __(
						'The previous site’s recovery phrase',
						'blubiq'
					) }
					text={ __(
						'Here is the previous site’s backup phrase. This site has already kept it and uses it on its own to open those backups; save it too, away from the site: the service won’t give it to you again.',
						'blubiq'
					) }
					onDone={ () => setShown( '' ) }
				/>
			) }
		</div>
	);
}

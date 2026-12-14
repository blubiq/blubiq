








import { useEffect, useState } from 'react';
import { Button, Modal, Notice, TextControl } from '@wordpress/components';
import { __, sprintf, _x } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { InfoToggle } from '../../ui/InfoTip';
import { CardHead } from '../../ui/CardHead';
import { zzConfirm } from '../../ui/confirm';
import { Pill } from '../../pixels/admin/ui';
import { errorText } from '../../security/admin/api';
import { backupApi } from './api';
import { useBackup } from './context';
import { bytes } from './format';
import { ArchiveLogo } from './parts';
import { PhraseModal, when } from './CloudPhrase';
import type { CloudState } from './types';

export function CloudCard() {
	const { config, refresh, notify } = useBackup();
	const [ state, setState ] = useState< CloudState | null >( null );
	const [ busy, setBusy ] = useState( '' );
	const [ error, setError ] = useState( '' );
	const [ copy, setCopy ] = useState( true );
	const [ phrase, setPhrase ] = useState( '' );
	const [ saved, setSaved ] = useState( false );
	const [ asking, setAsking ] = useState( false );
	const [ password, setPassword ] = useState( '' );

	useEffect( () => {
		backupApi
			.cloud( true )
			.then( setState )
			.catch( ( failure ) =>
				setError(
					errorText(
						failure,
						__( 'bqBackup Cloud isn’t responding.', 'blubiq' )
					)
				)
			);
	}, [] );

	const run = async (
		name: string,
		action: () => Promise< CloudState >
	): Promise< CloudState | null > => {
		setBusy( name );
		setError( '' );
		try {
			const next = await action();
			setState( next );
			void refresh();
			return next;
		} catch ( failure ) {
			setError(
				errorText(
					failure,
					__( 'It didn’t work: try again.', 'blubiq' )
				)
			);
			return null;
		} finally {
			setBusy( '' );
		}
	};

	const turnOn = async () => {
		const next = await run( 'on', () => backupApi.cloudOn( copy ) );
		if ( next?.phrase ) {
			setPhrase( next.phrase );
			setSaved( false );
		}
		if ( next?.notice ) {
			setError( next.notice );
		}
	};

	const turnOff = async () => {
		const ok = await zzConfirm( {
			title: __( 'Turn off bqBackup Cloud?', 'blubiq' ),
			text: __(
				'New backups will no longer go to the Cloud. The ones already uploaded stay there and count toward your space until you delete them.',
				'blubiq'
			),
			confirmLabel: __( 'Turn off', 'blubiq' ),
			tone: 'danger',
		} );
		if ( ok ) {
			await run( 'off', () => backupApi.cloudOff() );
		}
	};

	const setCopyOn = async ( on: boolean ) => {
		if ( ! on ) {
			const ok = await zzConfirm( {
				title: __( 'Turn off the key copy in the service?', 'blubiq' ),
				text: __(
					'From now on only you will be able to open the Cloud backups, with the recovery phrase. If you lose the phrase and the site, the backups can no longer be opened: no one, not even blubiq, will be able to help you.',
					'blubiq'
				),
				confirmLabel: __( 'Turn off the copy', 'blubiq' ),
				tone: 'danger',
			} );
			if ( ! ok ) {
				return;
			}
		}
		await run( 'copy', () => backupApi.cloudCopy( on ) );
	};

	const reveal = async () => {
		setBusy( 'phrase' );
		setError( '' );
		try {
			const out = await backupApi.cloudPhrase( password );
			setPhrase( out.phrase );
			setSaved( true );
			setAsking( false );
			setPassword( '' );
		} catch ( failure ) {
			setError(
				errorText(
					failure,
					__( 'The password is not correct.', 'blubiq' )
				)
			);
		} finally {
			setBusy( '' );
		}
	};

	const deny = async ( id: string ) => {
		const next = await run( `deny-${ id }`, () =>
			backupApi.cloudDeny( id )
		);
		if ( next ) {
			notify(
				__(
					'Request rejected: the key won’t reach that site.',
					'blubiq'
				)
			);
		}
	};

	const status = (): React.ReactNode => {
		if ( ! state ) {
			return <Pill tone="off">{ __( 'Checking…', 'blubiq' ) }</Pill>;
		}
		if ( ! state.connected ) {
			return <Pill tone="off">{ __( 'To connect', 'blubiq' ) }</Pill>;
		}
		if ( ! state.on ) {
			return (
				<Pill tone="off">
					{ _x( 'Off', 'status, masculine', 'blubiq' ) }
				</Pill>
			);
		}
		if ( state.state === 'grace' || state.state === 'sola_lettura' ) {
			return <Pill tone="warn">{ __( 'Read-only', 'blubiq' ) }</Pill>;
		}
		return (
			<Pill tone="ok">{ _x( 'On', 'status, masculine', 'blubiq' ) }</Pill>
		);
	};

	const percent =
		state && state.limitBytes > 0
			? Math.min( 100, ( state.usedBytes / state.limitBytes ) * 100 )
			: 0;

	return (
		<section className="zz-px-card zz-bk-cloud">
			<CardHead
				logo={ <ArchiveLogo logo={ config.cloudLogo } size={ 24 } /> }
				title="bqBackup Cloud"
				state={ status() }
				sub={
					state?.plan
						? state.plan
						: __( 'Our space, in the European Union', 'blubiq' )
				}
			/>

			{ state?.requests.map( ( item ) => (
				<Notice
					key={ item.request }
					status="warning"
					isDismissible={ false }
					className="zz-bk-cloud__request"
				>
					<p>
						{ sprintf(
							/* translators: 1: Requesting site, 2: Date when the key will be ready. */
							__(
								'%1$s asked for this site’s backup key: it will receive it on %2$s. If it wasn’t you, reject it.',
								'blubiq'
							),
							item.site,
							when( item.ready, config.timezone )
						) }
					</p>
					<Button
						variant="primary"
						isDestructive
						isBusy={ busy === `deny-${ item.request }` }
						disabled={ busy !== '' }
						onClick={ () => void deny( item.request ) }
					>
						{ __( 'It wasn’t me', 'blubiq' ) }
					</Button>
				</Notice>
			) ) }

			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }

			{ state && ! state.connected && (
				<>
					<p className="zz-bk-cloud__lead">
						{ __(
							'Saves backups in our space, on Backblaze B2 in the European Union, encrypted with a key created by your site. With the free blubiq account you get 5 GB; with BackupPro 25 GB. To get started, connect the site to your account.',
							'blubiq'
						) }
					</p>
					<div className="zz-px-actions">
						<Button variant="primary" href={ state.licenseUrl }>
							<Icon name="user" size={ 16 } />
							{ __( 'Connect to blubiq', 'blubiq' ) }
						</Button>
					</div>
				</>
			) }

			{ state && state.connected && ! state.on && (
				<>
					<p className="zz-bk-cloud__lead">
						{ __(
							'Cloud backups are always encrypted: when you turn it on, if the site doesn’t have a passphrase yet, it creates one and shows it to you only once. It’s your recovery phrase: keep it in a safe place.',
							'blubiq'
						) }
					</p>
					<InfoToggle
						label={ __(
							'Keep a copy of the key in the service',
							'blubiq'
						) }
						info={ __(
							'If you lose the phrase, you can ask for the key from another site connected to the same account, with an email code and a 24-hour wait. Without the copy, only you can open the backups.',
							'blubiq'
						) }
						checked={ copy }
						onChange={ setCopy }
					/>
					<div className="zz-px-actions">
						<Button
							variant="primary"
							isBusy={ busy === 'on' }
							disabled={ busy !== '' }
							onClick={ () => void turnOn() }
						>
							<Icon name="upload" size={ 16 } />
							{ __( 'Turn on bqBackup Cloud', 'blubiq' ) }
						</Button>
					</div>
				</>
			) }

			{ state && state.connected && state.on && (
				<>
					<div className="zz-bk-cloud__usage">
						<div
							className="zz-bk-cloud__bar"
							role="progressbar"
							aria-valuemin={ 0 }
							aria-valuemax={ 100 }
							aria-valuenow={ Math.round( percent ) }
							aria-label={ __( 'Space used', 'blubiq' ) }
						>
							<span style={ { width: `${ percent }%` } } />
						</div>
						<p className="zz-bk-cloud__numbers">
							{ state.limitBytes > 0
								? sprintf(
										/* translators: 1: Used by this site, 2: Used in total, 3: Space. */
										__(
											'%1$s from this site, %2$s in total out of %3$s',
											'blubiq'
										),
										bytes( state.siteBytes ),
										bytes( state.usedBytes ),
										bytes( state.limitBytes )
									)
								: __( 'Space to check.', 'blubiq' ) }
						</p>
						{ state.lockDays > 0 && (
							<p className="zz-bk-cloud__numbers">
								{ sprintf(
									/* translators: %d: Number of days. */
									__(
										'Each backup is locked against deletion for %d days, even if someone gets into the site.',
										'blubiq'
									),
									state.lockDays
								) }
							</p>
						) }
					</div>
					{ ( state.state === 'grace' ||
						state.state === 'sola_lettura' ) && (
						<Notice status="warning" isDismissible={ false }>
							{ __(
								'The Cloud isn’t accepting new backups right now: the license has expired or the space is full. The existing ones can be downloaded and deleted.',
								'blubiq'
							) }
						</Notice>
					) }
					<InfoToggle
						label={ __(
							'Keep a copy of the key in the service',
							'blubiq'
						) }
						info={ __(
							'If you lose the phrase, you can ask for the key from another site connected to the same account, with an email code and a 24-hour wait. Without the copy, only you can open the backups.',
							'blubiq'
						) }
						checked={ state.copy }
						disabled={ busy !== '' }
						onChange={ ( on ) => void setCopyOn( on ) }
					/>
					<div className="zz-px-actions">
						{ state.upgradeUrl && (
							<Button
								variant="secondary"
								href={ state.upgradeUrl }
								target="_blank"
								rel="noopener noreferrer"
							>
								<Icon name="external" size={ 16 } />
								{ __( 'More space', 'blubiq' ) }
							</Button>
						) }
						{ state.hasPhrase && (
							<Button
								variant="secondary"
								disabled={ busy !== '' }
								onClick={ () => setAsking( true ) }
							>
								<Icon name="eye" size={ 16 } />
								{ __( 'Show the recovery phrase', 'blubiq' ) }
							</Button>
						) }
						<Button
							variant="primary"
							isDestructive
							isBusy={ busy === 'off' }
							disabled={ busy !== '' }
							onClick={ () => void turnOff() }
						>
							{ __( 'Turn off', 'blubiq' ) }
						</Button>
					</div>
				</>
			) }

			{ asking && (
				<Modal
					title={ __( 'Show the recovery phrase', 'blubiq' ) }
					onRequestClose={ () => setAsking( false ) }
					size="small"
				>
					<p>
						{ __(
							'To see the phrase, enter your WordPress password.',
							'blubiq'
						) }
					</p>
					<TextControl
						label={ __( 'Password', 'blubiq' ) }
						type="password"
						autoComplete="current-password"
						value={ password }
						onChange={ setPassword }
						__nextHasNoMarginBottom
						__next40pxDefaultSize
					/>
					<div className="zz-px-actions">
						<Button
							variant="primary"
							isBusy={ busy === 'phrase' }
							disabled={ ! password || busy !== '' }
							onClick={ () => void reveal() }
						>
							{ __( 'Show', 'blubiq' ) }
						</Button>
					</div>
				</Modal>
			) }

			{ phrase && (
				<PhraseModal
					phrase={ phrase }
					saved={ saved }
					title={ __( 'Your recovery phrase', 'blubiq' ) }
					text={ __(
						'This phrase opens the Cloud backups, even on a new site. Copy or print it and keep it away from the site: in a password manager or on a sheet of paper in a safe place.',
						'blubiq'
					) }
					onDone={ () => setPhrase( '' ) }
				/>
			) }
		</section>
	);
}

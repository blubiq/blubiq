





import { useEffect, useRef, useState } from 'react';
import { Notice, TextareaControl } from '@wordpress/components';
import { __, sprintf } from '../../i18n';
import { CopyField } from '../../ui/CopyBlock';
import { Select } from '../../ui/Select';
import { confirmMessage } from '../../ui/confirm';
import { errorText } from '../../security/admin/api';
import { backupApi } from './api';
import { useBackup } from './context';
import { bytes, dateTime, setTypeLabel, timeLeft } from './format';
import { ActionButton } from './parts';
import { busyReason, useJob } from './useJob';
import type { BackupSet, MigrationKey } from './types';

 
const ARRIVAL_MS = 15000;








export function PushForm( {
	set,
	onSent,
}: {
	set?: BackupSet;
	onSent?: () => void;
} ) {
	const { sets, config } = useBackup();
	const control = useJob();
	const local = ( sets ?? [] ).filter( ( item ) => item.local );
	const [ key, setKey ] = useState( '' );
	const [ picked, setChosen ] = useState( set?.id ?? '' );
	const [ error, setError ] = useState( '' );
	
	const chosen = picked || local[ 0 ]?.id || '';

	let reason = '';
	if ( control.running ) {
		reason = busyReason();
	} else if ( ! chosen ) {
		reason = __( 'Choose the backup to send.', 'blubiq' );
	} else if ( ! key.trim() ) {
		reason = __( 'Paste the new site’s key.', 'blubiq' );
	}

	const send = async () => {
		setError( '' );
		try {
			const job = await backupApi.push( key.trim(), chosen );
			control.start( job );
			setKey( '' );
			onSent?.();
		} catch ( failure ) {
			setError(
				errorText(
					failure,
					__(
						'The new site didn’t accept the key: check that you copied all of it and that it hasn’t expired.',
						'blubiq'
					)
				)
			);
		}
	};

	return (
		<div className="zz-bk-push">
			{ ! set && (
				<Select
					label={ __( 'Backup to send', 'blubiq' ) }
					value={ chosen }
					options={ local.map( ( item ) => ( {
						value: item.id,
						label: `${ dateTime(
							item.created,
							config.timezone
						) } · ${ setTypeLabel( item.type ) } · ${ bytes(
							item.size
						) }`,
					} ) ) }
					onChange={ setChosen }
				/>
			) }
			{ ! set && ! local.length && (
				<p className="zz-px-muted">
					{ __(
						'There are no backups on the server: make one first in the Overview.',
						'blubiq'
					) }
				</p>
			) }
			<TextareaControl
				__nextHasNoMarginBottom
				label={ __( 'New site’s migration key', 'blubiq' ) }
				help={ __(
					'On the new site: blubiq › bqMagic › bqBackup › Restore and migrate › From another site, “Generate the key”. It’s valid for 24 hours.',
					'blubiq'
				) }
				value={ key }
				rows={ 3 }
				className="zz-bk-key-field"
				onChange={ setKey }
			/>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			<div className="zz-px-actions">
				<ActionButton
					variant="primary"
					icon="send"
					reason={ reason }
					onClick={ send }
				>
					{ __( 'Send the backup', 'blubiq' ) }
				</ActionButton>
			</div>
		</div>
	);
}








export function MigrationKeyPanel( {
	onArrived,
}: {
	onArrived: ( set: string ) => void;
} ) {
	const { config, sets, notify, refresh } = useBackup();
	const [ key, setKey ] = useState< MigrationKey | null >( null );
	const [ error, setError ] = useState( '' );
	const arrived = useRef( onArrived );
	arrived.current = onArrived;
	
	const known = useRef< string[] >( [] );

	useEffect( () => {
		if ( ! key ) {
			return undefined;
		}
		const timer = window.setInterval( async () => {
			if ( Date.now() / 1000 > key.expires ) {
				window.clearInterval( timer );
				return;
			}
			try {
				const response = await backupApi.sets();
				const fresh = response.sets.find(
					( item ) =>
						! known.current.includes( item.id ) &&
						item.type === 'migration'
				);
				if ( fresh ) {
					window.clearInterval( timer );
					known.current.push( fresh.id );
					notify(
						__(
							'The backup from the old site has arrived: check it and restore it.',
							'blubiq'
						)
					);
					await refresh();
					arrived.current( fresh.id );
				}
			} catch {
				
			}
		}, ARRIVAL_MS );
		return () => window.clearInterval( timer );
	}, [ key, notify, refresh ] );

	const generate = async () => {
		setError( '' );
		try {
			known.current = ( sets ?? [] ).map( ( item ) => item.id );
			setKey( await backupApi.migrationKey() );
		} catch ( failure ) {
			setError(
				errorText(
					failure,
					__( 'The key wasn’t created: try again.', 'blubiq' )
				)
			);
		}
	};

	const revoke = async () => {
		const ok = await confirmMessage(
			__(
				'Cancel the key? The old site will no longer be able to send backups with this key.',
				'blubiq'
			),
			{ confirmLabel: __( 'Cancel the key', 'blubiq' ) }
		);
		if ( ! ok ) {
			return;
		}
		try {
			await backupApi.revokeMigrationKey();
			setKey( null );
			notify( __( 'Key canceled.', 'blubiq' ) );
		} catch ( failure ) {
			notify(
				errorText(
					failure,
					__( 'It didn’t work: try again.', 'blubiq' )
				),
				'error'
			);
		}
	};

	if ( ! key ) {
		return (
			<div className="zz-bk-keybox">
				<p>
					{ __(
						'Generate the key here, on the site you want to move the site to. Then copy it to the old site: the backup arrives directly here, without going through your computer.',
						'blubiq'
					) }
				</p>
				{ error && (
					<Notice status="error" isDismissible={ false }>
						{ error }
					</Notice>
				) }
				<div className="zz-px-actions">
					<ActionButton
						variant="primary"
						icon="link"
						onClick={ generate }
					>
						{ __( 'Generate the key', 'blubiq' ) }
					</ActionButton>
				</div>
			</div>
		);
	}

	return (
		<div className="zz-bk-keybox">
			<p className="zz-bk-keybox__label">
				{ sprintf(
					/* translators: 1: Expiry date and time, 2: Time left. */
					__( 'The key is valid until %1$s (%2$s left).', 'blubiq' ),
					dateTime( key.expires, config.timezone ),
					timeLeft( key.expires )
				) }
			</p>
			<CopyField text={ key.key } what={ __( 'the key', 'blubiq' ) } />
			<div className="zz-px-actions">
				<ActionButton variant="tertiary" onClick={ revoke }>
					{ __( 'Cancel the key', 'blubiq' ) }
				</ActionButton>
			</div>
			<p className="zz-bk-wait" aria-live="polite">
				<span className="zz-bk-wait__dot" aria-hidden="true" />
				{ __(
					'Waiting for the backup from the old site: when it arrives, the procedure continues on its own.',
					'blubiq'
				) }
			</p>
		</div>
	);
}

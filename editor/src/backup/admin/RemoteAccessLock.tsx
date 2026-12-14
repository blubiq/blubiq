





import { useEffect, useState } from 'react';
import { __, sprintf } from '../../i18n';
import { Card } from '../../pixels/admin/ui';
import { errorText } from '../../security/admin/api';
import { backupApi } from './api';
import { useBackup } from './context';
import { ActionButton, BackupLock } from './parts';
import type { RemoteRestoreState } from './types';

export function RemoteAccessLock() {
	const { notify } = useBackup();
	const [ state, setState ] = useState< RemoteRestoreState | null >( null );
	useEffect( () => {
		backupApi
			.remoteRestore()
			.then( setState )
			.catch( () => setState( null ) );
	}, [] );
	const access = state?.access ?? null;
	const forget = async () => {
		try {
			setState( await backupApi.remoteRestoreForget() );
			notify(
				__(
					'Access removed from the site and from the service.',
					'blubiq'
				),
				'success'
			);
		} catch ( error ) {
			notify(
				errorText(
					error,
					__( 'It didn’t work: try again.', 'blubiq' )
				),
				'error'
			);
		}
	};
	return (
		<Card title={ __( 'Restore from outside', 'blubiq' ) }>
			<BackupLock
				feature="remote_restore"
				title={ __(
					'Restore from outside when the site is down',
					'blubiq'
				) }
				text={ __(
					'If the site no longer opens, bqBackup Cloud brings it back from outside, with the server access you save here.',
					'blubiq'
				) }
			/>
			{ access && (
				<div className="zz-px-actions zz-bk-fields">
					<p className="zz-px-muted">
						{ sprintf(
							/* translators: 1: Protocol, 2: User, 3: Server. */
							__( 'Access saved: %1$s, %2$s@%3$s.', 'blubiq' ),
							access.protocol.toUpperCase(),
							access.user,
							access.host
						) }
					</p>
					<ActionButton icon="trash" danger onClick={ forget }>
						{ __( 'Remove access', 'blubiq' ) }
					</ActionButton>
				</div>
			) }
		</Card>
	);
}

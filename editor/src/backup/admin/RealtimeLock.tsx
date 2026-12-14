




import { useEffect, useState } from 'react';
import { __ } from '../../i18n';
import { confirmMessage } from '../../ui/confirm';
import { Card } from '../../pixels/admin/ui';
import { errorText } from '../../security/admin/api';
import { backupApi } from './api';
import { useBackup } from './context';
import { ActionButton, BackupLock } from './parts';

export function RealtimeLock() {
	const { notify } = useBackup();
	const [ saved, setSaved ] = useState( false );
	useEffect( () => {
		backupApi
			.realtimeData()
			.then( ( data ) => setSaved( data.saved ) )
			.catch( () => setSaved( false ) );
	}, [] );
	const forget = async () => {
		if (
			! ( await confirmMessage(
				__(
					'Delete the real-time log? Orders recorded after the last backup can no longer be reapplied.',
					'blubiq'
				)
			) )
		) {
			return;
		}
		try {
			setSaved( ( await backupApi.realtimeForget() ).saved );
			notify( __( 'Real-time log deleted.', 'blubiq' ), 'success' );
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
		<Card title={ __( 'Real time for WooCommerce', 'blubiq' ) }>
			<BackupLock
				feature="realtime"
				title={ __( 'Real time for WooCommerce', 'blubiq' ) }
				text={ __(
					'Orders, customers, stock and coupons saved every minute: after a restore, orders that arrived after the backup come back too.',
					'blubiq'
				) }
			/>
			{ saved && (
				<div className="zz-px-actions zz-bk-fields">
					<p className="zz-px-muted">
						{ __(
							'The real-time order log is still on the site: it stays until you delete it.',
							'blubiq'
						) }
					</p>
					<ActionButton icon="trash" danger onClick={ forget }>
						{ __( 'Delete the log', 'blubiq' ) }
					</ActionButton>
				</div>
			) }
		</Card>
	);
}

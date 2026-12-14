






import { Button, Notice } from '@wordpress/components';
import { __ } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { ArchivesPanel } from '../../archives/ArchivesPanel';
import { CloudCard } from './CloudCard';
import { useBackup } from './context';

export function DestinationsView() {
	const { config, refresh } = useBackup();
	return (
		<div className="zz-px-view zz-bk-destinations">
			{   }
			<CloudCard />
			<div className="zz-px-card zz-bk-intro">
				<p className="zz-bk-intro__text">
					<Icon name="info" size={ 16 } />
					<span>
						{ config.archivesUrl
							? __(
									'External storage locations are the same as in Export and import: one connected here is also there. In the storage, a backup’s files have a name starting with bqbackup- and the backup ID: Import doesn’t list them and they don’t mix with Export’s files.',
									'blubiq'
								)
							: __(
									'In the storage, a backup’s files have a name starting with bqbackup- and the backup ID. If you install blubiq one day, the storage locations connected here are also in Export and import.',
									'blubiq'
								) }
					</span>
				</p>
				<Notice status="info" isDismissible={ false }>
					{ __(
						'A backup only on the server won’t save you if the server breaks or the host shuts down: always keep a copy in an external storage (Google Drive, Dropbox, OneDrive, pCloud, S3, FTP or SFTP).',
						'blubiq'
					) }
				</Notice>
				{   }
				{ config.archivesUrl && (
					<div className="zz-px-actions">
						<Button
							variant="secondary"
							href={ config.archivesUrl }
							className="zz-bk-btn"
						>
							<Icon name="external" size={ 16 } />
							{ __( 'Open Export and import', 'blubiq' ) }
						</Button>
					</div>
				) }
			</div>
			<ArchivesPanel from="backup" onChange={ () => void refresh() } />
		</div>
	);
}

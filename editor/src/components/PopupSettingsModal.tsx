




import { __ } from '../i18n';
import type { PopupSettings } from '../document/popup';
import { Modal } from '../ui/Modal';
import { ProLock } from '../ui/ProLock';
import { ProSlot } from '../proSlots';

export interface PopupSettingsProps {
	id: number;
	settings: PopupSettings;
	onClose: () => void;
	onSaved: ( settings: PopupSettings ) => void;
}

export function PopupSettingsModal( props: PopupSettingsProps ) {
	return (
		<ProSlot< PopupSettingsProps >
			name="template.popup"
			{ ...props }
			fallback={
				<Modal
					title={ __( 'Popup settings', 'blubiq' ) }
					onRequestClose={ props.onClose }
				>
					<ProLock
						feature="theme_builder"
						title={ __( 'Popup', 'blubiq' ) }
						text={ __(
							'When it opens, how many times and how it appears.',
							'blubiq'
						) }
						kept
					/>
				</Modal>
			}
		/>
	);
}

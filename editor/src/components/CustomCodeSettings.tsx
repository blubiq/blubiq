





import { __ } from '../i18n';
import { ProLock } from '../ui/ProLock';
import { ProSlot } from '../proSlots';

export function CustomCodeSettings() {
	return (
		<ProSlot
			name="site.customCode"
			fallback={
				<ProLock
					feature="custom_code"
					title={ __( 'Custom code', 'blubiq' ) }
					text={ __(
						'CSS and JavaScript for all pages of the site.',
						'blubiq'
					) }
					kept
				/>
			}
		/>
	);
}

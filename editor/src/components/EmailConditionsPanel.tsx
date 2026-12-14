





import { __ } from '../i18n';
import type { DocNode } from '../api/types';
import { ProLock } from '../ui/ProLock';
import { ProSlot } from '../proSlots';

export function EmailConditionsPanel( { node }: { node: DocNode } ) {
	return (
		<ProSlot< { node: DocNode } >
			name="email.conditions"
			node={ node }
			fallback={
				<ProLock
					feature="email_editor"
					title={ __( 'Show only if', 'blubiq' ) }
					text={ __(
						'Shows or hides the block based on the email data (placeholders).',
						'blubiq'
					) }
					kept={ !! node.conditions }
				/>
			}
		/>
	);
}

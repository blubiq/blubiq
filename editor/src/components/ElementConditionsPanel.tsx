





import { __ } from '../i18n';
import type { DocNode } from '../api/types';
import { ProLock } from '../ui/ProLock';
import { ProSlot } from '../proSlots';

export function ElementConditionsPanel( { node }: { node: DocNode } ) {
	return (
		<ProSlot< { node: DocNode } >
			name="node.conditions"
			node={ node }
			fallback={
				<ProLock
					feature="theme_builder"
					title={ __( 'Show only if', 'blubiq' ) }
					text={ __(
						'Shows or hides the element according to rules (user, page, date…).',
						'blubiq'
					) }
					kept={ !! node.conditions }
				/>
			}
		/>
	);
}

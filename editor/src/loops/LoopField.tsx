




import { __ } from '../i18n';
import type { PropDef } from '../api/types';
import { ProLock } from '../ui/ProLock';
import { ProSlot } from '../proSlots';

export interface LoopFieldProps {
	def: PropDef;
	value: unknown;
	onChange: ( value: unknown ) => void;
}

export function LoopField( props: LoopFieldProps ) {
	return (
		<ProSlot< LoopFieldProps >
			name="field.loop"
			{ ...props }
			fallback={
				<ProLock
					feature="dynamic_data"
					title={ props.def.label }
					text={ __(
						'The container’s children repeat for every post, product, user or term found.',
						'blubiq'
					) }
					kept={ !! props.value && typeof props.value === 'object' }
				/>
			}
		/>
	);
}

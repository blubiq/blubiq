





import type { ReactNode } from 'react';
import { __, sprintf } from '../i18n';
import type { DocNode, Operation, PropDef } from '../api/types';
import { bindingOf, tagsFor } from './dynamic';
import { Icon } from '../ui/Icon';
import { Tooltip } from '../ui/Tooltip';
import { editorConfig } from '../config';
import { ProLock, proPlanName } from '../ui/ProLock';
import { ProSlot } from '../proSlots';

export interface DynamicFieldProps {
	node: DocNode;
	 
	prop: string;
	def: PropDef;
	run: ( operations: Operation[], label: string ) => void;
	children: ReactNode;
}

export function DynamicField( props: DynamicFieldProps ) {
	return (
		<ProSlot< DynamicFieldProps >
			name="field.dynamic"
			{ ...props }
			fallback={ <LockedDynamicField { ...props } /> }
		/>
	);
}












function LockedDynamicField( {
	node,
	prop,
	def,
	children,
}: DynamicFieldProps ) {
	const catalog = editorConfig()?.dynamic?.tags ?? [];
	const tags = tagsFor( def.type, catalog );
	const binding = bindingOf( node, prop );
	if ( binding ) {
		const tag = catalog.find( ( t ) => t.name === binding.tag );
		return (
			<div className="zz-dynamic is-bound">
				<p className="zz-dynamic__bound">
					<span className="zz-dynamic__label">{ def.label }</span>
					<span className="zz-dynamic__tag">
						{ tag?.label ?? binding.tag }
						{ binding.key ? `: ${ binding.key }` : '' }
					</span>
				</p>
				<ProLock
					feature="dynamic_data"
					title={ __( 'Dynamic data', 'blubiq' ) }
					kept
				/>
				<p className="zz-dynamic__help">
					{ __(
						'The value comes from the site. If it’s missing, this is used:',
						'blubiq'
					) }
				</p>
				{ children }
			</div>
		);
	}
	if ( ! tags.length ) {
		return <>{ children }</>;
	}
	const url = editorConfig()?.upgradeUrl;
	const lockLabel = sprintf(
		/* translators: %s: Plan name, e.g. bqPro. */
		__( 'Dynamic data: from %s up', 'blubiq' ),
		proPlanName( 'dynamic_data' )
	);
	return (
		<div className="zz-dynamic">
			{ children }
			<div className="zz-dynamic__toggle">
				<Tooltip text={ lockLabel } side="top">
					{ url ? (
						<a
							className="components-button is-tertiary"
							href={ url }
							target="_blank"
							rel="noopener noreferrer"
							aria-label={ lockLabel }
						>
							<Icon name="lock" size={ 16 } />
						</a>
					) : (
						<span role="img" aria-label={ lockLabel }>
							<Icon name="lock" size={ 16 } />
						</span>
					) }
				</Tooltip>
			</div>
		</div>
	);
}

import { Button } from '../ui/Button';
import { __ } from '../i18n';
import { useEditorStore } from '../store';
import { Icon } from '../ui/Icon';
import { Navigator } from './Navigator';

 
export function StructurePanel() {
	const toggleStructure = useEditorStore( ( s ) => s.toggleStructure );
	return (
		<aside
			className="zz-panel zz-panel--right zz-structure"
			aria-label={ __( 'Structure', 'blubiq' ) }
		>
			<div className="zz-structure__head">
				<h2 className="zz-structure__title">
					{ __( 'Structure', 'blubiq' ) }
				</h2>
				<Button
					className="zz-structure__close"
					icon={ <Icon name="x" /> }
					label={ __( 'Close the structure', 'blubiq' ) }
					onClick={ toggleStructure }
				/>
			</div>
			<Navigator />
		</aside>
	);
}

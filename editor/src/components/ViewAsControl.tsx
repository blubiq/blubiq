




import { __ } from '../i18n';
import { treeHasConditions } from '../document/elementConditions';
import { setViewAs, useViewAs, type ViewAs } from '../canvas/viewAs';
import { useEditorStore } from '../store';
import { Icon } from '../ui/Icon';
import { Select } from '../ui/Select';
import { Tooltip } from '../ui/Tooltip';
import './element-conditions.css';

export function ViewAsControl() {
	const shown = useEditorStore( ( s ) =>
		treeHasConditions( s.document?.root )
	);
	const view = useViewAs();
	if ( ! shown ) {
		return null;
	}
	return (
		<div className={ `zz-viewas${ view ? ' is-active' : '' }` }>
			<Tooltip
				text={ __(
					'View as: the page as this person sees it, with the elements of “Show only if” that they can’t see removed or replaced by their text.',
					'blubiq'
				) }
				wrap
			>
				<Icon name={ view ? 'eye-off' : 'eye' } size={ 16 } />
			</Tooltip>
			<Select
				compact
				label={ __( 'View as', 'blubiq' ) }
				hideLabelFromVision
				search="off"
				
				value={ view || 'all' }
				options={ [
					{
						value: 'all',
						label: __( 'Everything (as you see it)', 'blubiq' ),
					},
					{ value: 'visitor', label: __( 'Visitor', 'blubiq' ) },
					{
						value: 'user',
						label: __( 'Logged-in user', 'blubiq' ),
					},
					{ value: 'member', label: __( 'Subscriber', 'blubiq' ) },
				] }
				onChange={ ( next ) =>
					setViewAs( next === 'all' ? '' : ( next as ViewAs ) )
				}
			/>
		</div>
	);
}

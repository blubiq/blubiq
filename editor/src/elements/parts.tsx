



import { __ } from '../i18n';
import { Crown } from 'lucide-static';
import { GROUP_TINTS } from '../components/Category';
import { Icon } from '../ui/Icon';
import { InfoTip } from '../ui/InfoTip';
import type { ElementRow } from './model';







export function WidgetTile( { row }: { row: ElementRow } ) {
	return (
		<span
			className="zz-el-tile"
			style={
				{
					'--zz-tint':
						GROUP_TINTS[ row.tintIndex % GROUP_TINTS.length ],
				} as React.CSSProperties
			}
		>
			<Icon name={ row.icon } size={ 19 } />
		</span>
	);
}




export function PremiumBadge() {
	return (
		<InfoTip
			className="zz-el-crown"
			label={ __( 'Premium widgets: what it means', 'blubiq' ) }
			text={ __(
				'Advanced blubiq widget, included in the plugin: use it with all its options.',
				'blubiq'
			) }
		>
			<span
				className="zz-el-crown__icon"
				aria-hidden="true"
				
				dangerouslySetInnerHTML={ { __html: Crown } }
			/>
		</InfoTip>
	);
}

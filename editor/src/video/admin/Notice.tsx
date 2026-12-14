







import { Icon } from '../../ui/Icon';

export type NoticeTone = 'warning' | 'error' | 'info' | 'success';

const ICONS: Record< NoticeTone, string > = {
	warning: 'triangle-alert',
	error: 'shield-alert',
	info: 'info',
	success: 'check',
};

 
const ROLES: Partial< Record< NoticeTone, string > > = {
	info: 'note',
	error: 'alert',
};







export function Notice( {
	tone = 'warning',
	children,
	action,
}: {
	tone?: NoticeTone;
	children: React.ReactNode;
	action?: React.ReactNode;
} ) {
	return (
		<div
			className={ `bqvideo-notice is-${ tone }` }
			role={ ROLES[ tone ] ?? 'status' }
		>
			<div className="bqvideo-notice__row">
				<Icon name={ ICONS[ tone ] } size={ 18 } />
				{   }
				<div className="bqvideo-notice__text">{ children }</div>
				{ action }
			</div>
		</div>
	);
}

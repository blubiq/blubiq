




import { Card } from '../../pixels/admin/ui';
import { Icon } from '../../ui/Icon';








export function EmptyState( {
	icon = 'play',
	title,
	text,
	action,
}: {
	icon?: string;
	title: string;
	text?: string;
	action?: React.ReactNode;
} ) {
	return (
		<Card className="bqvideo-empty">
			<span className="bqvideo-empty__icon">
				<Icon name={ icon } size={ 26 } />
			</span>
			<h2 className="bqvideo-empty__title">{ title }</h2>
			{ text && <p className="bqvideo-empty__text">{ text }</p> }
			{ action }
		</Card>
	);
}








import { __, sprintf } from '../i18n';
import { Icon } from './Icon';
import './pro-lock.css';








export function tierLockText(
	level: string,
	extension: string,
	has: boolean
): string {
	return has
		? sprintf(
				/* translators: %s: Level, e.g. SecurityPro. */
				__(
					'Available with %s: activate the license on the License page.',
					'blubiq'
				),
				level
			)
		: sprintf(
				/* translators: 1: Level, e.g. SecurityPro, 2: Extension, e.g. bqSecurity Pro. */
				__( 'Available with %1$s, with the %2$s extension.', 'blubiq' ),
				level,
				extension
			);
}











export function TierLock( {
	title,
	level,
	why,
	text,
	url,
}: {
	title: string;
	level: string;
	why: string;
	text?: string;
	url?: string;
} ) {
	return (
		<div className="zz-pro-lock">
			<p className="zz-pro-lock__title">
				<Icon name="lock" size={ 16 } />
				<span>{ title }</span>
				<span className="zz-pro-lock__plan">{ level }</span>
			</p>
			{ text && <p className="zz-pro-lock__text">{ text }</p> }
			<p className="zz-pro-lock__text">{ why }</p>
			{ url && (
				<a
					className="components-button is-secondary zz-pro-lock__link"
					href={ url }
				>
					{ sprintf(
						/* translators: %s: Level, e.g. SecurityPro. */
						__( 'Discover %s', 'blubiq' ),
						level
					) }
				</a>
			) }
		</div>
	);
}

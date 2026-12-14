





import { __, sprintf } from '../i18n';
import {
	editorConfig,
	proText,
	type ProFeature,
	type ProLocks,
} from '../config';
import { proPlanName } from '../proFeatures';
import { Icon } from './Icon';
import './pro-lock.css';


export { proPlanName };













export function ProLock( {
	feature,
	title,
	text,
	kept = false,
	why: reason,
	url: link,
}: {
	feature: ProFeature;
	title: string;
	text?: string;
	kept?: boolean;
	why?: string;
	url?: string;
} ) {
	const plan = proPlanName( feature );
	const url = link || editorConfig()?.upgradeUrl;
	const why =
		reason ||
		proText( feature ) ||
		
		
		sprintf(
			/* translators: 1: The feature, 2: Plan name, e.g. bqPro. */
			__( '%1$s is available from %2$s up.', 'blubiq' ),
			title,
			plan
		);
	return (
		<div className="zz-pro-lock">
			<p className="zz-pro-lock__title">
				<Icon name="lock" size={ 16 } />
				<span>{ title }</span>
				<span className="zz-pro-lock__plan">{ plan }</span>
			</p>
			{ text && <p className="zz-pro-lock__text">{ text }</p> }
			<p className="zz-pro-lock__text">{ why }</p>
			{ kept && (
				<p className="zz-pro-lock__text">
					{ __(
						'This element already has some: they stay and show on the site, but changing them requires the plan.',
						'blubiq'
					) }
				</p>
			) }
			{ url && (
				<a
					className="components-button is-secondary zz-pro-lock__link"
					href={ url }
					target="_blank"
					rel="noopener noreferrer"
				>
					{ sprintf(
						/* translators: %s: Plan name, e.g. bqPro. */
						__( 'Discover %s', 'blubiq' ),
						plan
					) }
				</a>
			) }
		</div>
	);
}











export function ModuleProLock( {
	locks,
	feature,
	title,
	text,
}: {
	locks: ProLocks | undefined;
	feature: ProFeature;
	title: string;
	text?: string;
} ) {
	return (
		<ProLock
			feature={ feature }
			title={ title }
			text={ text }
			why={ locks?.proTexts?.[ feature ] }
			url={ locks?.upgradeUrl }
		/>
	);
}

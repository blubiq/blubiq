



import { _x } from '../i18n';
import { LicenseIcon, type LicenseIconName } from './icons';










export function ExternalButton( {
	href,
	icon,
	primary = false,
	children,
}: {
	href: string;
	icon: LicenseIconName;
	primary?: boolean;
	children: React.ReactNode;
} ) {
	return (
		<a
			className={ `button${ primary ? ' button-primary' : '' }` }
			href={ href }
			target="_blank"
			rel="noopener noreferrer"
		>
			<LicenseIcon name={ icon } size={ 16 } />
			{ children }
			<span className="screen-reader-text">
				{ _x(
					'(opens in a new tab)',
					'link hint, other tab',
					'blubiq'
				) }
			</span>
		</a>
	);
}









export function Fact( {
	icon,
	label,
	children,
}: {
	icon: LicenseIconName;
	label: string;
	children: React.ReactNode;
} ) {
	return (
		<div className="zz-license-fact">
			<dt>
				<LicenseIcon name={ icon } size={ 16 } />
				{ label }
			</dt>
			<dd>{ children }</dd>
		</div>
	);
}

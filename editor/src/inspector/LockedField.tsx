import { __ } from '../i18n';

 
export function LockedField( {
	locked,
	children,
}: {
	locked: boolean;
	children: React.ReactNode;
} ) {
	if ( ! locked ) {
		return <>{ children }</>;
	}
	return (
		<fieldset className="zz-field-locked" disabled>
			{ children }
			<p className="zz-field-locked__note">
				{ __(
					'Locked: only someone with a higher level can change it.',
					'blubiq'
				) }
			</p>
		</fieldset>
	);
}

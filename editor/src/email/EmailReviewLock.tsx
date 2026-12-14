




import { __ } from '../i18n';
import { getConfig } from '../config';
import { useEditorStore } from '../store';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Tooltip } from '../ui/Tooltip';

export function EmailReviewLock() {
	
	const offered = useEditorStore( ( s ) => !! s.api.reviewEmail );
	if ( ! offered ) {
		return null;
	}
	let why = '';
	let upgrade = '';
	try {
		why = getConfig().proTexts?.email_review ?? '';
		upgrade = getConfig().upgradeUrl ?? '';
	} catch {}
	return (
		<Tooltip
			text={
				why ||
				__(
					'“Rate the email” is available from bqPro up, with the blubiq Pro extension.',
					'blubiq'
				)
			}
		>
			<Button
				className="zz-topbar__icon is-locked"
				icon={ <Icon name="lock" /> }
				aria-label={ __( 'Rate the email', 'blubiq' ) }
				href={ upgrade || undefined }
				target={ upgrade ? '_blank' : undefined }
				rel={ upgrade ? 'noreferrer' : undefined }
			/>
		</Tooltip>
	);
}

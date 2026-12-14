






import { TierLock, tierLockText } from '../../ui/TierLock';
import { planNeeded } from './format';






export function securityLockText( tier: 'pro' | 'ultra' ): string {
	const extension = window.blubiqSecurityAdmin?.extension;
	return tierLockText(
		planNeeded( tier ),
		extension?.name ?? 'bqSecurity Pro',
		extension?.has ?? false
	);
}









export function SecurityLock( {
	tier = 'pro',
	title,
	text,
}: {
	tier?: 'pro' | 'ultra';
	title: string;
	text?: string;
} ) {
	return (
		<TierLock
			title={ title }
			level={ planNeeded( tier ) }
			why={ securityLockText( tier ) }
			text={ text }
			url={ window.blubiqSecurityAdmin?.extension?.url }
		/>
	);
}

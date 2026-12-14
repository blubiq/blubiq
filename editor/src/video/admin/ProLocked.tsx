




import { Button } from '@wordpress/components';
import { __ } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { EmptyState } from './EmptyState';
import type { LockedPage } from './locked';

export function ProLocked( {
	page,
	url,
	message = '',
}: {
	page: LockedPage;
	url: string;
	 
	message?: string;
} ) {
	return (
		<div className="zz-px-view bqvideo-locked">
			<EmptyState
				icon="lock"
				title={ page.label + ' · ' + __( 'bqVideo Pro', 'blubiq' ) }
				text={
					page.text +
					' ' +
					( message ||
						__(
							'This is a bqVideo Pro feature: with the license the tab opens here, with the same library and the same settings.',
							'blubiq'
						) )
				}
				action={
					url ? (
						<Button
							variant="primary"
							href={ url }
							target="_blank"
							rel="noopener noreferrer"
							icon={ <Icon name="external" /> }
						>
							{ __( 'Discover bqVideo Pro', 'blubiq' ) }
						</Button>
					) : undefined
				}
			/>
		</div>
	);
}

import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { __, sprintf } from '../i18n';
import { currentHost } from '../host/current';
import type { PresenceEditor } from '../presence';

interface EditLockModalProps {
	 
	holder: PresenceEditor;
}





export function EditLockModal( { holder }: EditLockModalProps ) {
	const since = holder.since
		? new Date( holder.since ).toLocaleTimeString( [], {
				hour: '2-digit',
				minute: '2-digit',
			} )
		: '';
	return (
		<Modal
			className="zz-lock-modal"
			title={ __( 'Page being edited', 'blubiq' ) }
			isDismissible={ false }
			shouldCloseOnEsc={ false }
			shouldCloseOnClickOutside={ false }
			onRequestClose={ () => {} }
		>
			<div className="zz-lock-modal__who">
				{ holder.avatar && (
					<img
						className="zz-lock-modal__avatar"
						src={ holder.avatar }
						alt=""
						width={ 48 }
						height={ 48 }
					/>
				) }
				<p>
					{ since
						? sprintf(
								/* translators: 1: User name, 2: Time. */
								__(
									'%1$s has been editing this page since %2$s.',
									'blubiq'
								),
								holder.name,
								since
							)
						: sprintf(
								/* translators: %s: User name. */
								__( '%s is editing this page.', 'blubiq' ),
								holder.name
							) }
				</p>
			</div>
			<p>
				{ __(
					'To avoid overlapping changes, only one person can edit a page at a time. You’ll be able to open it when they’re done: in the page list, the “Editing in progress” badge disappears when they leave the editor.',
					'blubiq'
				) }
			</p>
			<div className="zz-lock-modal__actions">
				<Button
					variant="primary"
					onClick={ () => currentHost().exit() }
				>
					{ __( 'Exit', 'blubiq' ) }
				</Button>
			</div>
		</Modal>
	);
}

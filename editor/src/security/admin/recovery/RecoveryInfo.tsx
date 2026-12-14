






import { createPortal } from 'react-dom';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@wordpress/components';
import { __ } from '../../../i18n';
import { Icon } from '../../../ui/Icon';
import '../../../ui/confirm.css';
import './recovery.css';

 
const CLOSE_MS = 160;







export function RecoveryInfo( { onClose }: { onClose: () => void } ) {
	const ref = useRef< HTMLDialogElement >( null );
	const opener = useRef< HTMLElement | null >( null );
	const [ closing, setClosing ] = useState( false );

	useEffect( () => {
		const dialog = ref.current;
		opener.current = ( dialog?.ownerDocument.activeElement ??
			null ) as HTMLElement | null;
		if ( dialog && ! dialog.open ) {
			if ( typeof dialog.showModal === 'function' ) {
				dialog.showModal();
			} else {
				dialog.setAttribute( 'open', '' );
			}
		}
	}, [] );

	const close = useCallback( () => {
		if ( closing ) {
			return;
		}
		setClosing( true );
		const reduce = window.matchMedia?.(
			'(prefers-reduced-motion: reduce)'
		).matches;
		window.setTimeout(
			() => {
				ref.current?.close();
				if ( opener.current?.isConnected ) {
					opener.current.focus( { preventScroll: true } );
				}
				onClose();
			},
			reduce ? 0 : CLOSE_MS
		);
	}, [ closing, onClose ] );

	return createPortal(
		// eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
		<dialog
			ref={ ref }
			className={ `zz-dialog zz-modal zz-sec-info${
				closing ? ' is-closing' : ''
			}` }
			aria-labelledby="zz-sec-info-title"
			onCancel={ ( event ) => {
				event.preventDefault();
				close();
			} }
			onClick={ ( event ) => {
				
				const dialog = ref.current;
				if ( ! dialog || event.target !== dialog ) {
					return;
				}
				const box = dialog.getBoundingClientRect();
				if (
					event.clientX < box.left ||
					event.clientX > box.right ||
					event.clientY < box.top ||
					event.clientY > box.bottom
				) {
					close();
				}
			} }
			onKeyDown={ ( event ) => event.stopPropagation() }
		>
			<header className="zz-sec-info__header">
				<span className="zz-dialog__icon" aria-hidden="true">
					<Icon name="mail" size={ 22 } />
				</span>
				<h2 id="zz-sec-info-title">
					{ __( 'What the recovery email is for', 'blubiq' ) }
				</h2>
				<button
					type="button"
					className="zz-sec-info__close"
					aria-label={ __( 'Close', 'blubiq' ) }
					onClick={ close }
				>
					<Icon name="x" size={ 16 } />
				</button>
			</header>
			<div className="zz-sec-info__body">
				<p>
					{ __(
						'It is the address of the site’s original administrator. It receives the guided cleanup reports after an infection and the links to reset administrator passwords.',
						'blubiq'
					) }
				</p>
				<p>
					{ __(
						'It is needed exactly when someone has already gotten in: an attacker in the admin can change the emails of all accounts, but doesn’t know where these messages go, and can’t have the links sent to take over the passwords.',
						'blubiq'
					) }
				</p>
				<p>
					{ __(
						'That’s why the address is never shown: not here, not in the APIs, not in the page code. You only see whether it is set and since when. To change or remove it you need a 6-digit code sent to the current address (valid for 15 minutes, five attempts); the new address is confirmed with a second code.',
						'blubiq'
					) }
				</p>
				<p className="zz-sec-info__warning" role="note">
					<Icon name="triangle-alert" size={ 16 } />
					<span>
						{ __(
							'If you forget it, it can’t be recovered from the interface. Anyone with database access can delete the “blubiq_recovery_email” option (WordPress options table) and set it again.',
							'blubiq'
						) }
					</span>
				</p>
			</div>
			<footer className="zz-sec-info__footer">
				<Button variant="primary" onClick={ close }>
					{ __( 'Got it', 'blubiq' ) }
				</Button>
			</footer>
		</dialog>,
		document.body
	);
}

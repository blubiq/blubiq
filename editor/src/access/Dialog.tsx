





import { useEffect, useId, useRef, useState } from 'react';
import { __ } from '../i18n';
import { Icon } from '../ui/Icon';












export function NativeDialog( {
	className = '',
	labelledBy,
	onCancel,
	children,
}: {
	className?: string;
	labelledBy: string;
	onCancel: () => void;
	children: React.ReactNode;
} ) {
	const ref = useRef< HTMLDialogElement >( null );
	const cancel = useRef( onCancel );
	cancel.current = onCancel;

	useEffect( () => {
		const dialog = ref.current;
		if ( ! dialog ) {
			return;
		}
		if ( ! dialog.open && typeof dialog.showModal === 'function' ) {
			dialog.showModal();
		}
		const onEscape = ( event: Event ) => {
			event.preventDefault();
			cancel.current();
		};
		
		const onClick = ( event: MouseEvent ) => {
			if ( event.target !== dialog ) {
				return;
			}
			const box = dialog.getBoundingClientRect();
			const inside =
				event.clientX >= box.left &&
				event.clientX <= box.right &&
				event.clientY >= box.top &&
				event.clientY <= box.bottom;
			if ( ! inside ) {
				cancel.current();
			}
		};
		dialog.addEventListener( 'cancel', onEscape );
		dialog.addEventListener( 'click', onClick );
		return () => {
			dialog.removeEventListener( 'cancel', onEscape );
			dialog.removeEventListener( 'click', onClick );
			if ( dialog.open ) {
				dialog.close();
			}
		};
	}, [] );

	return (
		<dialog
			ref={ ref }
			className={ `zz-dialog ${ className }`.trim() }
			aria-labelledby={ labelledBy }
		>
			{ children }
		</dialog>
	);
}














export function ConfirmDialog( {
	title,
	children,
	confirmLabel,
	cancelLabel = __( 'Cancel', 'blubiq' ),
	danger = false,
	onConfirm,
	onClose,
}: {
	title: string;
	children: React.ReactNode;
	confirmLabel: string;
	cancelLabel?: string;
	danger?: boolean;
	onConfirm: () => unknown;
	onClose: () => void;
} ) {
	const [ busy, setBusy ] = useState( false );
	const id = useId();
	const close = () => {
		if ( ! busy ) {
			onClose();
		}
	};
	return (
		<NativeDialog
			className="zz-access-confirm"
			labelledBy={ id }
			onCancel={ close }
		>
			<div
				className={ `zz-dialog__icon${ danger ? ' is-danger' : '' }` }
				aria-hidden="true"
			>
				<Icon
					name={ danger ? 'trash' : 'triangle-alert' }
					size={ 22 }
				/>
			</div>
			<h2 id={ id }>{ title }</h2>
			<div className="zz-access-confirm__text">{ children }</div>
			<div className="zz-dialog__actions">
				<button
					type="button"
					className="button"
					disabled={ busy }
					onClick={ close }
				>
					{ cancelLabel }
				</button>
				<button
					type="button"
					className={ `button ${
						danger ? 'button-link-delete' : 'button-primary'
					}${ busy ? ' zz-is-loading' : '' }` }
					aria-busy={ busy || undefined }
					onClick={ () => {
						setBusy( true );
						Promise.resolve( onConfirm() ).finally( () =>
							setBusy( false )
						);
					} }
				>
					{ confirmLabel }
				</button>
			</div>
		</NativeDialog>
	);
}

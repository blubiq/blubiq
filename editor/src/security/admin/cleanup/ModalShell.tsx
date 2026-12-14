





import { createPortal } from 'react-dom';
import { useCallback, useEffect, useRef, useState } from 'react';
import { __ } from '../../../i18n';
import { Icon } from '../../../ui/Icon';
import '../../../ui/confirm.css';
import '../recovery/recovery.css';
import './cleanup.css';

 
const CLOSE_MS = 160;











export function ModalShell( {
	title,
	icon,
	onClose,
	footer,
	children,
}: {
	title: string;
	icon: string;
	onClose: () => void;
	footer: ( close: () => void ) => React.ReactNode;
	children: React.ReactNode;
} ) {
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
			className={ `zz-dialog zz-modal zz-sec-info zz-sec-clean${
				closing ? ' is-closing' : ''
			}` }
			aria-labelledby="zz-sec-clean-title"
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
					<Icon name={ icon } size={ 22 } />
				</span>
				<h2 id="zz-sec-clean-title">{ title }</h2>
				<button
					type="button"
					className="zz-sec-info__close"
					aria-label={ __( 'Close', 'blubiq' ) }
					onClick={ close }
				>
					<Icon name="x" size={ 16 } />
				</button>
			</header>
			<div className="zz-sec-info__body zz-sec-clean__body">
				{ children }
			</div>
			<footer className="zz-sec-info__footer zz-sec-clean__footer">
				{ footer( close ) }
			</footer>
		</dialog>,
		document.body
	);
}

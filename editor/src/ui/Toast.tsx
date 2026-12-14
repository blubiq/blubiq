









import { createPortal } from 'react-dom';
import { useCallback, useEffect, useState } from 'react';
import { __ } from '../i18n';
import { Icon } from './Icon';
import './toast.css';

export interface ToastMessage {
	text: string;
	status: 'success' | 'error';
	 
	id: number;
	 
	action?: ToastAction;
}

export interface ToastAction {
	label: string;
	onClick: () => void;
}

 
export const TOAST_TIME = 3500;

export function Toast( {
	toast,
	onClose,
}: {
	toast: ToastMessage | null;
	onClose: () => void;
} ) {
	useEffect( () => {
		if ( ! toast || toast.status === 'error' ) {
			return;
		}
		const timer = window.setTimeout( onClose, TOAST_TIME );
		return () => window.clearTimeout( timer );
	}, [ toast, onClose ] );

	const region = (
		<div className="zz-toast-region" role="status" aria-live="polite">
			{ toast && (
				<div
					key={ toast.id }
					className={ `zz-toast is-${ toast.status }` }
				>
					<Icon
						name={
							toast.status === 'success'
								? 'check'
								: 'triangle-alert'
						}
						size={ 16 }
					/>
					<span>{ toast.text }</span>
					{ toast.action && (
						<button
							type="button"
							className="zz-toast__action"
							onClick={ () => {
								toast.action?.onClick();
								onClose();
							} }
						>
							{ toast.action.label }
						</button>
					) }
					<button
						type="button"
						className="zz-toast__close"
						aria-label={ __( 'Close', 'blubiq' ) }
						onClick={ onClose }
					>
						<Icon name="x" size={ 14 } />
					</button>
				</div>
			) }
		</div>
	);
	return typeof document === 'undefined'
		? region
		: createPortal( region, document.body );
}

 
export function useToast(): [
	ToastMessage | null,
	(
		text: string,
		status?: ToastMessage[ 'status' ],
		action?: ToastAction
	) => void,
	() => void,
] {
	const [ toast, setToast ] = useState< ToastMessage | null >( null );
	const show = useCallback(
		(
			text: string,
			status: ToastMessage[ 'status' ] = 'success',
			action?: ToastAction
		) => setToast( { text, status, id: Date.now(), action } ),
		[]
	);
	const close = useCallback( () => setToast( null ), [] );
	return [ toast, show, close ];
}

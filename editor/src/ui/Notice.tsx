





import type { ReactNode } from 'react';
import { __ } from '../i18n';
import { VisuallyHidden } from './BaseControl';
import { Button } from './Button';
import { Icon } from './Icon';

export type NoticeStatus = 'warning' | 'success' | 'error' | 'info';

export interface NoticeAction {
	label: string;
	onClick?: ( event: React.MouseEvent ) => void;
	url?: string;
	className?: string;
	variant?: 'primary' | 'secondary' | 'link';
	noDefaultClasses?: boolean;
	disabled?: boolean;
}

export interface NoticeProps {
	status?: NoticeStatus;
	children?: ReactNode;
	className?: string;
	isDismissible?: boolean;
	onRemove?: () => void;
	onDismiss?: () => void;
	actions?: NoticeAction[];
	 
	politeness?: 'polite' | 'assertive';
}

function statusLabel( status: NoticeStatus ): string {
	switch ( status ) {
		case 'warning':
			return __( 'Warning notice', 'blubiq' );
		case 'success':
			return __( 'Success notice', 'blubiq' );
		case 'error':
			return __( 'Error notice', 'blubiq' );
		default:
			return __( 'Information notice', 'blubiq' );
	}
}

export function Notice( {
	status = 'info',
	children,
	className,
	isDismissible = true,
	onRemove,
	onDismiss,
	actions = [],
	politeness = status === 'error' ? 'assertive' : 'polite',
}: NoticeProps ) {
	return (
		<div
			className={ [ className, 'components-notice', `is-${ status }` ]
				.filter( Boolean )
				.join( ' ' ) }
			role={ politeness === 'assertive' ? 'alert' : 'status' }
		>
			<VisuallyHidden>{ statusLabel( status ) }</VisuallyHidden>
			<div className="components-notice__content">{ children }</div>
			{ actions.length > 0 && (
				<div className="components-notice__actions">
					{ actions.map( ( action, index ) => {
						let variant = action.variant;
						if (
							variant !== 'primary' &&
							! action.noDefaultClasses
						) {
							variant = action.url ? 'link' : 'secondary';
						}
						return (
							<Button
								key={ index }
								size="compact"
								href={ action.url }
								variant={ variant }
								onClick={ action.onClick }
								disabled={ action.disabled }
								accessibleWhenDisabled
								className={ [
									'components-notice__action',
									action.className,
								]
									.filter( Boolean )
									.join( ' ' ) }
							>
								{ action.label }
							</Button>
						);
					} ) }
				</div>
			) }
			{ isDismissible && (
				<Button
					size="small"
					className="components-notice__dismiss"
					icon={ <Icon name="x" /> }
					label={ __( 'Close', 'blubiq' ) }
					onClick={ () => {
						onDismiss?.();
						onRemove?.();
					} }
				/>
			) }
		</div>
	);
}

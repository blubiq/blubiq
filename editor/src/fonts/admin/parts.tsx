



import { useState } from 'react';
import { Button, Modal } from '@wordpress/components';
import { __, _x } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { Tooltip } from '../../ui/Tooltip';






export function CustomBadge() {
	return (
		<Tooltip text={ _x( 'Custom', 'font source name', 'blubiq' ) } contents>
			<span className="zz-font-badge">
				<span aria-hidden="true">C</span>
				<span className="screen-reader-text">
					{ __( 'Custom font', 'blubiq' ) }
				</span>
			</span>
		</Tooltip>
	);
}







export function FormatBadge( { format }: { format: string } ) {
	return (
		<span
			className={ `zz-fonts-format${
				format === 'woff2' ? ' is-best' : ''
			}` }
		>
			{ format.toUpperCase() }
		</span>
	);
}








export function Pill( {
	tone = 'muted',
	children,
}: {
	tone?: 'muted' | 'ok' | 'warn' | 'info';
	children: React.ReactNode;
} ) {
	return <span className={ `zz-fonts-pill is-${ tone }` }>{ children }</span>;
}









export function Notice( {
	tone,
	title,
	children,
}: {
	tone: 'warn' | 'info' | 'ok';
	title: string;
	children: React.ReactNode;
} ) {
	const icons = { warn: 'triangle-alert', info: 'info', ok: 'check' };
	return (
		<div
			className={ `zz-fonts-notice is-${ tone }` }
			role={ tone === 'warn' ? 'status' : undefined }
		>
			<Icon name={ icons[ tone ] } size={ 18 } />
			<div className="zz-fonts-notice__body">
				<strong className="zz-fonts-notice__title">{ title }</strong>
				<div className="zz-fonts-notice__text">{ children }</div>
			</div>
		</div>
	);
}













export function ConfirmModal( {
	title,
	children,
	confirmLabel,
	onConfirm,
	onClose,
}: {
	title: string;
	children: React.ReactNode;
	confirmLabel: string;
	onConfirm: () => Promise< unknown >;
	onClose: () => void;
} ) {
	const [ busy, setBusy ] = useState( false );
	return (
		<Modal
			title={ title }
			size="small"
			className="zz-modal zz-fonts-modal"
			onRequestClose={ () => {
				if ( ! busy ) {
					onClose();
				}
			} }
		>
			<div className="zz-fonts-modal__text">{ children }</div>
			<div className="zz-fonts-modal__actions">
				<Button
					variant="tertiary"
					disabled={ busy }
					onClick={ onClose }
				>
					{ __( 'Cancel', 'blubiq' ) }
				</Button>
				<Button
					variant="secondary"
					isDestructive
					isBusy={ busy }
					disabled={ busy }
					onClick={ () => {
						setBusy( true );
						onConfirm().finally( () => setBusy( false ) );
					} }
				>
					{ confirmLabel }
				</Button>
			</div>
		</Modal>
	);
}

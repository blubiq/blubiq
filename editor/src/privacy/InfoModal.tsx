





import { useId, useState } from 'react';
import {
	Button,
	Modal,
	TextControl,
	TextareaControl,
} from '@wordpress/components';
import { __, sprintf } from '../i18n';
import { FieldLabel } from '../ui/InfoTip';
import { Icon } from '../ui/Icon';










export function InfoModal( {
	title,
	onClose,
	children,
	wide = false,
}: {
	title: string;
	onClose: () => void;
	children: React.ReactNode;
	wide?: boolean;
} ) {
	return (
		<Modal
			title={ title }
			onRequestClose={ onClose }
			className={ `zz-pv-modal zz-pv-infomodal${ wide ? ' is-wide' : '' }` }
			size={ wide ? 'large' : 'medium' }
		>
			<div className="zz-pv-infomodal__body">{ children }</div>
			<footer className="zz-pv-form__actions">
				<Button variant="primary" onClick={ onClose }>
					{ __( 'Got it', 'blubiq' ) }
				</Button>
			</footer>
		</Modal>
	);
}









export function InfoModalButton( {
	title,
	children,
	wide = false,
}: {
	title: string;
	children: React.ReactNode;
	wide?: boolean;
} ) {
	const [ open, setOpen ] = useState( false );
	return (
		<>
			<button
				type="button"
				className={ `zz-cache-info${ open ? ' is-open' : '' }` }
				aria-haspopup="dialog"
				aria-label={ sprintf(
					/* translators: %s: Subject of the explanation. */
					__( 'Explanation: %s', 'blubiq' ),
					title
				) }
				onClick={ () => setOpen( true ) }
			>
				<Icon name="info" size={ 15 } />
			</button>
			{ open && (
				<InfoModal
					title={ title }
					wide={ wide }
					onClose={ () => setOpen( false ) }
				>
					{ children }
				</InfoModal>
			) }
		</>
	);
}

 
interface InfoFieldProps {
	label: string;
	info?: string;
	value: string;
	onChange: ( value: string ) => void;
	id?: string;
	type?: 'text' | 'email' | 'tel' | 'url' | 'number';
	placeholder?: string;
	maxLength?: number;
	min?: number;
	max?: number;
	'aria-invalid'?: true;
}






export function InfoTextControl( props: InfoFieldProps ) {
	const own = useId();
	const { label, info, id = own, ...rest } = props;
	return (
		<div className="zz-pv-infofield">
			<FieldLabel label={ label } info={ info } htmlFor={ id } />
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				hideLabelFromVision
				label={ label }
				id={ id }
				{ ...rest }
			/>
		</div>
	);
}







export function InfoTextareaControl(
	props: Omit< InfoFieldProps, 'type' | 'min' | 'max' > & { rows?: number }
) {
	const own = useId();
	const { label, info, id = own, ...rest } = props;
	return (
		<div className="zz-pv-infofield">
			<FieldLabel label={ label } info={ info } htmlFor={ id } />
			<TextareaControl
				__nextHasNoMarginBottom
				hideLabelFromVision
				label={ label }
				id={ id }
				{ ...rest }
			/>
		</div>
	);
}

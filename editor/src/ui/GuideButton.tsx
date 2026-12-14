





import { useState } from 'react';
import { Modal } from './Modal';
import { __, sprintf } from '../i18n';
import { Icon } from './Icon';
import { Tooltip } from './Tooltip';
import '../components/group-guide.css';










export function GuideButton( {
	title,
	label,
	wide = false,
	children,
}: {
	title: string;
	label?: string;
	wide?: boolean;
	children: () => React.ReactNode;
} ) {
	const [ open, setOpen ] = useState( false );
	const name =
		label ??
		sprintf(
			/* translators: %s: Field or item name, e.g. Text style. */
			__( 'What “%s” does', 'blubiq' ),
			title
		);
	return (
		<>
			<Tooltip text={ name } side="top">
				<button
					type="button"
					className="zz-cache-info zz-help-tip zz-group-guide"
					aria-label={ name }
					onClick={ ( event ) => {
						event.preventDefault();
						event.stopPropagation();
						setOpen( true );
					} }
				>
					<Icon name="info" size={ 14 } />
				</button>
			</Tooltip>
			{   }
			{ open && (
				<span
					className="zz-group-guide__host"
					onClick={ ( event ) => event.stopPropagation() }
					onKeyDown={ ( event ) => event.stopPropagation() }
					role="presentation"
				>
					<Modal
						title={ title }
						className={ `zz-guide-modal${
							wide ? ' zz-guide-modal--wide' : ''
						}` }
						onRequestClose={ () => setOpen( false ) }
					>
						{ children() }
					</Modal>
				</span>
			) }
		</>
	);
}











export function GuideNote( {
	tone = 'info',
	title,
	children,
}: {
	tone?: 'info' | 'warning' | 'success';
	title?: string;
	children: React.ReactNode;
} ) {
	const icon = {
		info: 'info',
		warning: 'triangle-alert',
		success: 'shield',
	}[ tone ];
	return (
		<div className={ `zz-guide-note is-${ tone }` }>
			<span className="zz-guide-note__icon" aria-hidden="true">
				<Icon name={ icon } size={ 16 } />
			</span>
			<div className="zz-guide-note__body">
				{ title && <strong>{ title }</strong> }
				<div>{ children }</div>
			</div>
		</div>
	);
}

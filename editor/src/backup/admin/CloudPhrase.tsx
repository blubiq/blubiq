



import { useState } from 'react';
import { Button, Modal } from '@wordpress/components';
import { __ } from '../../i18n';
import { InfoToggle } from '../../ui/InfoTip';
import { CopyField } from '../../ui/CopyBlock';
import { dateTime } from './format';







export const when = ( iso: string, timezone: string ): string => {
	const time = Date.parse( iso );
	return Number.isFinite( time ) && time > 0
		? dateTime( Math.floor( time / 1000 ), timezone )
		: '';
};











export function PhraseModal( {
	phrase,
	title,
	text,
	saved: initiallySaved = false,
	onDone,
}: {
	phrase: string;
	title: string;
	text: string;
	saved?: boolean;
	onDone: () => void;
} ) {
	const [ saved, setSaved ] = useState( initiallySaved );
	return (
		<Modal
			title={ title }
			onRequestClose={ () => saved && onDone() }
			isDismissible={ saved }
			shouldCloseOnClickOutside={ false }
			shouldCloseOnEsc={ saved }
		>
			<p>{ text }</p>
			<CopyField
				text={ phrase }
				what={ __( 'the recovery phrase', 'blubiq' ) }
			/>
			<InfoToggle
				label={ __( 'I saved the phrase', 'blubiq' ) }
				checked={ saved }
				onChange={ setSaved }
			/>
			<div className="zz-px-actions">
				<Button
					variant="primary"
					disabled={ ! saved }
					onClick={ onDone }
				>
					{ __( 'Done', 'blubiq' ) }
				</Button>
			</div>
		</Modal>
	);
}

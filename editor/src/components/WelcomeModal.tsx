






import { useState } from 'react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { __ } from '../i18n';
import { useEditorStore } from '../store';
import { TemplateBrowser } from './TemplateBrowser';
import { editorConfig } from '../config';

export function WelcomeOnce( { blocked }: { blocked: boolean } ) {
	const ready = useEditorStore( ( s ) => !! s.document );
	const hasSections = useEditorStore(
		( s ) => !! s.document?.root.children?.length
	);
	const [ open, setOpen ] = useState( () => !! editorConfig()?.welcome );
	if ( ! open || ! ready || blocked ) {
		return null;
	}
	const close = () => setOpen( false );
	return (
		<Modal
			title={ __( 'Where do you want to start?', 'blubiq' ) }
			className="zz-modal zz-add zz-welcome"
			size="large"
			onRequestClose={ close }
		>
			<p className="zz-welcome__intro">
				{ __(
					'Choose a full site, a ready-made page, a header or a footer: they have the site’s colors and fonts and you can edit them right away. Or start from here and add the sections yourself.',
					'blubiq'
				) }
			</p>
			<TemplateBrowser
				onDone={ close }
				footer={
					<p className="zz-add__more">
						<span>
							{ hasSections
								? __(
										'Happy with the page as it is? Keep editing it.',
										'blubiq'
									)
								: __(
										'Prefer to build it yourself? Start from the blank page: sections and widgets are in the panel on the left.',
										'blubiq'
									) }
						</span>
						<Button
							variant="secondary"
							size="compact"
							onClick={ close }
						>
							{ hasSections
								? __( 'Continue with this page', 'blubiq' )
								: __( 'Start from the blank page', 'blubiq' ) }
						</Button>
					</p>
				}
			/>
		</Modal>
	);
}

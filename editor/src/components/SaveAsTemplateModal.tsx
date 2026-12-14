





import { useState } from 'react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Notice } from '../ui/Notice';
import { TextControl } from '../ui/TextControl';
import { __, sprintf } from '../i18n';
import { getEditorStore, useEditorStore } from '../store';
import {
	rememberUserPage,
	savePageAsTemplate,
	templateEditUrl,
	type SavedPageTemplate,
} from '../templates/pageTemplates';
import { Icon } from '../ui/Icon';
import './page-templates.css';

export function SaveAsTemplateModal( { onClose }: { onClose: () => void } ) {
	const postId = useEditorStore( ( s ) => s.postId );
	const postTitle = useEditorStore( ( s ) => s.postTitle );
	const sections = useEditorStore(
		( s ) => s.document?.root.children?.length ?? 0
	);
	const [ name, setName ] = useState( postTitle );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState< string | null >( null );
	const [ saved, setSaved ] = useState< SavedPageTemplate | null >( null );
	const title = name.trim();

	const save = async ( event: React.FormEvent ) => {
		event.preventDefault();
		if ( ! title || ! sections || busy ) {
			return;
		}
		setBusy( true );
		setError( null );
		try {
			const state = getEditorStore().getState();
			
			if ( ! ( await state.saveNow() ) ) {
				throw new Error(
					__( 'The page isn’t saved: try again shortly.', 'blubiq' )
				);
			}
			const template = await savePageAsTemplate( postId, title );
			rememberUserPage( {
				id: template.id,
				title: template.title,
				sections,
			} );
			state.showNotice(
				sprintf(
					/* translators: %s: Template name. */
					__( 'Template “%s” saved', 'blubiq' ),
					template.title
				),
				4000
			);
			setSaved( template );
		} catch ( e ) {
			setError( ( e as Error ).message );
		} finally {
			setBusy( false );
		}
	};

	if ( saved ) {
		
		const editUrl = templateEditUrl( saved );
		return (
			<Modal
				title={ __( 'Template saved', 'blubiq' ) }
				onRequestClose={ onClose }
				className="zz-modal zz-save-template"
			>
				<p className="zz-save-template__done">
					<span
						className="zz-save-template__check"
						aria-hidden="true"
					>
						<Icon name="check" size={ 16 } />
					</span>
					<span>
						{ saved.listUrl
							? sprintf(
									/* translators: %s: Template name. */
									__(
										'“%s” is among the templates, in Templates › Pages.',
										'blubiq'
									),
									saved.title
								)
							: sprintf(
									/* translators: %s: Template name. */
									__(
										'“%s” is among your templates.',
										'blubiq'
									),
									saved.title
								) }
					</span>
				</p>
				<p className="zz-save-template__note">
					{ saved.listUrl
						? __(
								'From there, with “Create a page”, you make a new one that starts from this. In the editor you also find it among the full pages, in “Your templates”.',
								'blubiq'
							)
						: __(
								'In the editor you find it among the full pages, in “Your templates”.',
								'blubiq'
							) }
				</p>
				<div className="zz-modal__actions">
					<Button variant="tertiary" onClick={ onClose }>
						{ __( 'Close', 'blubiq' ) }
					</Button>
					{ saved.listUrl && (
						<Button variant="secondary" href={ saved.listUrl }>
							{ __( 'Go to Templates › Pages', 'blubiq' ) }
						</Button>
					) }
					{ editUrl && (
						<Button variant="primary" href={ editUrl }>
							{ __( 'Open the template', 'blubiq' ) }
						</Button>
					) }
				</div>
			</Modal>
		);
	}

	return (
		<Modal
			title={ __( 'Save as template', 'blubiq' ) }
			onRequestClose={ onClose }
			className="zz-modal zz-save-template"
		>
			<form onSubmit={ ( event ) => void save( event ) }>
				<p className="zz-save-template__note">
					{ __(
						'The template copies the page as it is now, with sections and content, to create new pages that start from this one. The page doesn’t change.',
						'blubiq'
					) }
				</p>
				{ ! sections && (
					<Notice status="warning" isDismissible={ false }>
						{ __(
							'The page is empty: add at least one section before saving it as a template.',
							'blubiq'
						) }
					</Notice>
				) }
				{ error && (
					<Notice status="error" isDismissible={ false }>
						{ error }
					</Notice>
				) }
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Template name', 'blubiq' ) }
					value={ name }
					required
					maxLength={ 200 }
					onChange={ setName }
				/>
				<div className="zz-modal__actions">
					<Button variant="tertiary" onClick={ onClose }>
						{ __( 'Cancel', 'blubiq' ) }
					</Button>
					<Button
						variant="primary"
						type="submit"
						isBusy={ busy }
						disabled={ busy || ! title || ! sections }
						accessibleWhenDisabled
					>
						{ __( 'Save template', 'blubiq' ) }
					</Button>
				</div>
			</form>
		</Modal>
	);
}

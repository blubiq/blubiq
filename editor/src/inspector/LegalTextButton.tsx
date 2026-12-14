






import { area } from '../api/current';
import type { LegalText } from '../api/wordpress/plugin';
import { useEffect, useState } from 'react';
import { __, sprintf } from '../i18n';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Notice } from '../ui/Notice';
import { RichText } from '../ui/RichText';
import { Skeleton } from '../ui/Loader';
import { useEditorStore } from '../store';

type DocumentText = LegalText;

 
const failureText = ( failure: unknown ): string => {
	const { code, message } = ( failure ?? {} ) as {
		code?: string;
		message?: string;
	};
	if ( code === 'rest_forbidden' ) {
		return __(
			'Only the person who manages the site (administrator) can change the text of legal documents.',
			'blubiq'
		);
	}
	return message || __( 'Operation failed.', 'blubiq' );
};

export function LegalTextButton( { doc }: { doc: string } ) {
	const [ open, setOpen ] = useState( false );
	return (
		<div className="zz-inspector__fields">
			<p className="zz-inspector__legal-hint">
				{ __(
					'The text comes from bqLegal and updates itself when data, services or regulations change. Around it, choose width, background and effects.',
					'blubiq'
				) }
			</p>
			<Button variant="secondary" onClick={ () => setOpen( true ) }>
				{ __( 'Edit text', 'blubiq' ) }
			</Button>
			{ open && (
				<LegalTextModal
					doc={ doc }
					onClose={ () => setOpen( false ) }
				/>
			) }
		</div>
	);
}

function LegalTextModal( {
	doc,
	onClose,
}: {
	doc: string;
	onClose: () => void;
} ) {
	const refreshCanvas = useEditorStore( ( s ) => s.refreshCanvas );
	const showNotice = useEditorStore( ( s ) => s.showNotice );
	const [ data, setData ] = useState< DocumentText | null >( null );
	const [ text, setText ] = useState( '' );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( '' );
	useEffect( () => {
		let alive = true;
		Promise.resolve()
			.then( () => area( 'legal' ).text( doc ) )
			.then( ( result ) => {
				if ( alive ) {
					setData( result );
					setText( result.custom ?? result.generated ?? '' );
				}
			} )
			.catch(
				( failure ) => alive && setError( failureText( failure ) )
			);
		return () => {
			alive = false;
		};
	}, [ doc ] );

	const done = ( message: string ) => {
		refreshCanvas();
		showNotice( message );
		onClose();
	};
	const save = async () => {
		setBusy( true );
		try {
			await area( 'legal' ).saveText( doc, text );
			done( __( 'Document text saved.', 'blubiq' ) );
		} catch ( failure ) {
			setError( failureText( failure ) );
			setBusy( false );
		}
	};
	const reset = async () => {
		setBusy( true );
		try {
			await area( 'legal' ).resetText( doc );
			done(
				__( 'The document uses the generated text again.', 'blubiq' )
			);
		} catch ( failure ) {
			setError( failureText( failure ) );
			setBusy( false );
		}
	};

	return (
		<Modal
			title={ sprintf(
				/* translators: %s: Document. */
				__( 'Edit text: %s', 'blubiq' ),
				data?.title ?? ''
			) }
			onRequestClose={ onClose }
			size="large"
		>
			<Notice status="info" isDismissible={ false }>
				{ __(
					'The text applies to every page that shows this document and is saved right away, without publishing the page. From here on, the document shows your text: when data, services or regulations change, bqLegal tells you and you choose whether to take the new text.',
					'blubiq'
				) }
			</Notice>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			{ ! data && ! error && <Skeleton shape="lines" count={ 8 } /> }
			{ data && (
				<RichText
					label={ __( 'Text', 'blubiq' ) }
					help={ __(
						'The withdrawal or rights form is the shortcode in square brackets: leave it where it is.',
						'blubiq'
					) }
					value={ text }
					onChange={ setText }
				/>
			) }
			<div className="zz-modal__actions">
				<Button variant="tertiary" onClick={ onClose }>
					{ __( 'Cancel', 'blubiq' ) }
				</Button>
				{ data?.custom && (
					<Button
						variant="secondary"
						disabled={ busy }
						onClick={ () => void reset() }
					>
						{ __( 'Back to generated text', 'blubiq' ) }
					</Button>
				) }
				<Button
					variant="primary"
					isBusy={ busy }
					disabled={ busy || ! data }
					onClick={ () => void save() }
				>
					{ __( 'Save', 'blubiq' ) }
				</Button>
			</div>
		</Modal>
	);
}

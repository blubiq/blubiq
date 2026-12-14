import { useEffect, useState } from 'react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Notice } from '../ui/Notice';
import { TextControl } from '../ui/TextControl';
import { __ } from '../i18n';
import type { DocNode } from '../api/types';
import {
	editorUrl,
	saveAsGlobalBlock,
	unlinkGlobalBlock,
} from '../library/globalBlocks';
import { leaveEditorTo } from './leaveEditor';
import { locate } from '../document/tree';
import { can } from '../permissions';
import { useEditorStore } from '../store';
import { method } from '../api/current';





export function GlobalBlockPanel( { node }: { node: DocNode } ) {
	const api = useEditorStore( ( s ) => s.api );
	const saveNow = useEditorStore( ( s ) => s.saveNow );
	const level = useEditorStore( ( s ) => s.level );
	const ref = Number( node.props?.ref );
	const [ title, setTitle ] = useState< string | null >( null );
	const [ missing, setMissing ] = useState( false );
	const [ busy, setBusy ] = useState( false );
	const [ opening, setOpening ] = useState( false );
	const [ error, setError ] = useState< string | null >( null );

	useEffect( () => {
		let active = true;
		setMissing( false );
		method(
			api,
			'getGlobalBlock'
		)( ref )
			.then(
				( block ) =>
					active &&
					( setTitle( block.title ),
					setMissing( block.status !== 'publish' ) )
			)
			.catch( () => active && setMissing( true ) );
		return () => {
			active = false;
		};
	}, [ api, ref ] );

	const edit = async () => {
		
		setOpening( true );
		if (
			( await saveNow() ) &&
			( await leaveEditorTo( editorUrl( ref, window.location.href ) ) )
		) {
			return;
		}
		setOpening( false );
	};
	const unlink = async () => {
		setBusy( true );
		setError( null );
		try {
			await unlinkGlobalBlock( node.id );
		} catch ( e ) {
			setError( e instanceof Error ? e.message : String( e ) );
		} finally {
			setBusy( false );
		}
	};

	return (
		<div className="zz-inspector__fields zz-global-panel">
			{ missing ? (
				<Notice status="warning" isDismissible={ false }>
					{ __(
						'The block no longer exists or isn’t published: nothing appears here on the site. You can delete this element.',
						'blubiq'
					) }
				</Notice>
			) : (
				<>
					<p className="zz-global-panel__title">{ title ?? '…' }</p>
					<p className="zz-panel__hint">
						{ __(
							'This is a global block: the content is edited in the block, and published changes apply on every page that uses it.',
							'blubiq'
						) }
					</p>
					<Button
						variant="primary"
						isBusy={ opening }
						disabled={ opening }
						onClick={ () => void edit() }
					>
						{ __( 'Edit the block', 'blubiq' ) }
					</Button>
				</>
			) }
			{   }
			{ can( 'sections', level ) && (
				<>
					<Button
						variant="secondary"
						isBusy={ busy }
						disabled={ busy || missing }
						onClick={ () => void unlink() }
					>
						{ __( 'Disconnect', 'blubiq' ) }
					</Button>
					<p className="zz-panel__hint">
						{ __(
							'When you disconnect it, a copy of its sections stays in place of the block, to edit on this page only.',
							'blubiq'
						) }
					</p>
				</>
			) }
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
		</div>
	);
}

 
export function SaveGlobalBlockModal( {
	sectionId,
	onClose,
}: {
	sectionId: string;
	onClose: () => void;
} ) {
	const section = useEditorStore(
		( s ) => locate( s.document, sectionId )?.node
	);
	const [ title, setTitle ] = useState(
		section?.label ?? __( 'Global block', 'blubiq' )
	);
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState< string | null >( null );

	const save = async () => {
		setBusy( true );
		setError( null );
		try {
			await saveAsGlobalBlock( sectionId, title.trim() );
			onClose();
		} catch ( e ) {
			setError( e instanceof Error ? e.message : String( e ) );
			setBusy( false );
		}
	};

	return (
		<Modal
			title={ __( 'Save as global block', 'blubiq' ) }
			onRequestClose={ onClose }
			size="small"
			className="zz-modal"
		>
			<p>
				{ __(
					'The section becomes a block you can reuse on other pages: when you edit and publish it, it changes everywhere.',
					'blubiq'
				) }
			</p>
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Block name', 'blubiq' ) }
				value={ title }
				onChange={ setTitle }
			/>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			<div className="zz-modal__actions">
				<Button variant="tertiary" onClick={ onClose }>
					{ __( 'Cancel', 'blubiq' ) }
				</Button>
				<Button
					variant="primary"
					isBusy={ busy }
					disabled={ busy || ! title.trim() }
					onClick={ () => void save() }
				>
					{ __( 'Save the block', 'blubiq' ) }
				</Button>
			</div>
		</Modal>
	);
}

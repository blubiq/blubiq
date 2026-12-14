







import { useState } from 'react';
import { method } from '../api/current';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Notice } from '../ui/Notice';
import { __, sprintf } from '../i18n';
import {
	type EditorConfig,
	type ProFeature,
	type TemplateConditions,
} from '../config';
import { useEditorStore } from '../store';
import { ProLock } from '../ui/ProLock';
import { ProSlot } from '../proSlots';
import './conditions-modal.css';

type Template = NonNullable< EditorConfig[ 'template' ] >;

export interface ConditionsModalProps {
	template: Template;
	onClose: () => void;
	onSaved: ( conditions: TemplateConditions, summary: string ) => void;
	 
	activate?: boolean;
}

 
const SHOP_TEMPLATE_TYPES = [
	'product',
	'shop',
	'cart',
	'checkout',
	'account',
];








export function conditionsFeature( type: string ): ProFeature {
	return SHOP_TEMPLATE_TYPES.includes( type ) ? 'shop' : 'theme_builder';
}

export function ConditionsModal( props: ConditionsModalProps ) {
	return (
		<ProSlot< ConditionsModalProps >
			name="template.conditions"
			{ ...props }
			fallback={ <LockedConditions { ...props } /> }
		/>
	);
}











function LockedConditions( {
	template,
	onClose,
	onSaved,
	activate = false,
}: ConditionsModalProps ) {
	const api = useEditorStore( ( s ) => s.api );
	const [ saving, setSaving ] = useState( false );
	const [ error, setError ] = useState< string | null >( null );
	const save = async () => {
		setSaving( true );
		setError( null );
		try {
			const result = await method( api, 'updateTemplate' )( template.id, {
				conditions: template.conditions,
				...( activate ? { publish: true } : {} ),
			} );
			onSaved( result.conditions as TemplateConditions, result.summary );
		} catch ( e ) {
			setError( ( e as Error ).message );
		} finally {
			setSaving( false );
		}
	};
	return (
		<Modal
			title={
				activate
					? sprintf(
							/* translators: %s: Template type, e.g. Header. */
							__( 'Activate: %s', 'blubiq' ),
							template.typeLabel
						)
					: `${ __( 'Conditions', 'blubiq' ) }: ${ template.typeLabel }`
			}
			onRequestClose={ onClose }
			className="zz-conditions"
		>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			{ ! template.conditions.include.length && (
				<Notice status="warning" isDismissible={ false }>
					{ __(
						'Without rules in “Show on” the template appears nowhere.',
						'blubiq'
					) }
				</Notice>
			) }
			<ProLock
				feature={ conditionsFeature( template.type ) }
				title={ __( 'Template conditions', 'blubiq' ) }
				text={ __(
					'Where the template appears, where it doesn’t and under which conditions.',
					'blubiq'
				) }
				kept
			/>
			<div className="zz-conditions__footer">
				<Button variant="tertiary" onClick={ onClose }>
					{ __( 'Cancel', 'blubiq' ) }
				</Button>
				<Button
					variant="primary"
					isBusy={ saving }
					disabled={ saving }
					onClick={ () => void save() }
				>
					{ activate
						? __( 'Activate here', 'blubiq' )
						: __( 'Save the conditions', 'blubiq' ) }
				</Button>
			</div>
		</Modal>
	);
}

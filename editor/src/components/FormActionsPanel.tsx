







import type { ReactNode } from 'react';
import { ExternalLink } from '../ui/Links';
import { Notice } from '../ui/Notice';
import { FieldLabel } from '../ui/InfoTip';
import { ToggleControl } from '../ui/Switch';
import { __ } from '../i18n';
import type {
	Api,
	DocNode,
	FormIntegration,
	Operation,
	PropDef,
} from '../api/types';
import { editorMode, getConfig, type EditorMode } from '../config';
import { hasMethod } from '../api/current';
import { ProLock } from '../ui/ProLock';
import { ProSlot } from '../proSlots';
import { Field } from '../inspector/Field';
import type { FormField } from '../inspector/formFields';

interface Props {
	node: DocNode;
	run: ( operations: Operation[], label: string ) => void;
}

 
export type IntegrationEntry = FormIntegration;

export interface Actions {
	store?: boolean;
	email?: { enabled?: boolean; to?: string; subject?: string };
	autoReply?: { enabled?: boolean; subject?: string; message?: string };
	integrations?: IntegrationEntry[];
	webhook?: { enabled?: boolean; url?: string };
}

 
export const plainLabel = ( html?: string ) =>
	( html ?? '' ).replace( /<[^>]*>/g, '' ).trim();

export const formsConfig = () => {
	try {
		return getConfig().forms;
	} catch {
		return undefined;
	}
};

export const HIDDEN_SECRET = '••••';












export function formActionsTab(
	mode: EditorMode,
	api: Api | undefined,
	canManage: boolean
): 'all' | 'integrations' | false {
	if ( mode !== 'form' ) {
		return 'all';
	}
	return canManage && hasMethod( api, 'listIntegrations' )
		? 'integrations'
		: false;
}

 
export interface FormIntegrationsProps {
	node: DocNode;
	actions: Actions;
	fields: FormField[];
	 
	canManage: boolean;
	 
	set: ( path: string, value: unknown, label: string ) => void;
	 
	integrationsOnly?: boolean;
	 
	field: (
		path: string,
		def: PropDef,
		value: unknown,
		disabled?: boolean
	) => ReactNode;
}

export function FormActionsPanel( { node, run }: Props ) {
	const config = formsConfig();
	const canManage = !! config?.canManage;
	const props = ( node.props ?? {} ) as Record< string, unknown >;
	const actions = ( props.actions ?? {} ) as Actions;
	const fields = ( props.fields as FormField[] | undefined ) ?? [];

	const set = ( path: string, value: unknown, label: string ) =>
		run(
			[
				{
					op: 'update',
					nodeId: node.id,
					...( value === undefined
						? { unset: [ `props.actions.${ path }` ] }
						: { set: { [ `props.actions.${ path }` ]: value } } ),
				},
			],
			label
		);

	const field = (
		path: string,
		def: PropDef,
		value: unknown,
		disabled = false
	) =>
		value === HIDDEN_SECRET ? (
			<div className="zz-field">
				{   }
				<FieldLabel
					label={ def.label }
					info={ __(
						'Hidden: only an administrator can see and change it.',
						'blubiq'
					) }
				/>
			</div>
		) : (
			<div
				className={ disabled ? 'zz-form-actions__disabled' : undefined }
			>
				<Field
					name={ path }
					def={ def }
					value={ value }
					onChange={ ( next ) =>
						disabled
							? undefined
							: set(
									path,
									next === '' ? undefined : next,
									def.label
								)
					}
				/>
			</div>
		);

	const emailOn = actions.email?.enabled !== false;
	
	const integrationsOnly = editorMode() === 'form';

	return (
		<div className="zz-form-actions">
			{ ! canManage && (
				<Notice status="info" isDismissible={ false }>
					{ __(
						'Only an administrator can change recipients, integrations and webhooks.',
						'blubiq'
					) }
				</Notice>
			) }

			{ ! integrationsOnly && (
				<>
					<section className="zz-form-actions__group">
						<h3>{ __( 'Email notification', 'blubiq' ) }</h3>
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __(
								'Send an email on every submission',
								'blubiq'
							) }
							checked={ emailOn }
							onChange={ ( on ) =>
								set(
									'email.enabled',
									on ? undefined : false,
									__( 'Email notification', 'blubiq' )
								)
							}
						/>
						{ emailOn &&
							field(
								'email.to',
								{
									type: 'text',
									label: __( 'Recipients', 'blubiq' ),
									help: __(
										'Comma-separated. Empty = the notification email or the administrator’s.',
										'blubiq'
									),
								},
								actions.email?.to,
								! canManage
							) }
						{ emailOn &&
							field(
								'email.subject',
								{
									type: 'text',
									label: __( 'Subject', 'blubiq' ),
									help: __(
										'You can use fields, e.g. Request from {{nome}}. Empty = "New submission: form name".',
										'blubiq'
									),
								},
								actions.email?.subject
							) }
					</section>

					<section className="zz-form-actions__group">
						<h3>{ __( 'Auto-reply', 'blubiq' ) }</h3>
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __(
								'Reply to the sender (at their email address)',
								'blubiq'
							) }
							checked={ !! actions.autoReply?.enabled }
							onChange={ ( on ) =>
								set(
									'autoReply.enabled',
									on || undefined,
									__( 'Auto-reply', 'blubiq' )
								)
							}
						/>
						{ actions.autoReply?.enabled &&
							field(
								'autoReply.subject',
								{
									type: 'text',
									label: __( 'Subject', 'blubiq' ),
								},
								actions.autoReply?.subject
							) }
						{ actions.autoReply?.enabled &&
							field(
								'autoReply.message',
								{
									type: 'richtext',
									label: __( 'Message', 'blubiq' ),
									help: __(
										'You can use fields, e.g. Hello {{nome}}.',
										'blubiq'
									),
								},
								actions.autoReply?.message
							) }
					</section>
				</>
			) }

			{   }
			<ProSlot< FormIntegrationsProps >
				name="form.integrations"
				node={ node }
				actions={ actions }
				fields={ fields }
				canManage={ canManage }
				set={ set }
				field={ field }
				integrationsOnly={ integrationsOnly }
				fallback={
					<>
						<section className="zz-form-actions__group">
							<h3>
								{ __(
									'Newsletter, CRM and notifications',
									'blubiq'
								) }
							</h3>
							<ProLock
								feature="advanced_forms"
								title={ __( 'Form integrations', 'blubiq' ) }
								text={ __(
									'Newsletter, CRM and notifications to external services.',
									'blubiq'
								) }
								kept={
									( actions.integrations ?? [] ).length > 0
								}
							/>
						</section>
						{ ! integrationsOnly && (
							<section className="zz-form-actions__group">
								<h3>
									{ __(
										'Webhook (Zapier, Make, n8n)',
										'blubiq'
									) }
								</h3>
								<ProLock
									feature="advanced_forms"
									title={ __( 'Webhook', 'blubiq' ) }
									text={ __(
										'Sends every submission to Zapier, Make or n8n.',
										'blubiq'
									) }
									kept={ !! actions.webhook?.enabled }
								/>
							</section>
						) }
					</>
				}
			/>

			{ ! integrationsOnly && (
				<section className="zz-form-actions__group">
					<h3>{ __( 'Submissions', 'blubiq' ) }</h3>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Save submissions on the site', 'blubiq' ) }
						help={ __(
							'They’re needed to review them, export them and retry failed integrations.',
							'blubiq'
						) }
						checked={ actions.store !== false }
						onChange={ ( on ) =>
							set(
								'store',
								on ? undefined : false,
								__( 'Saving submissions', 'blubiq' )
							)
						}
					/>
					{ config?.submissionsUrl && (
						<ExternalLink href={ config.submissionsUrl }>
							{ __( 'See submissions', 'blubiq' ) }
						</ExternalLink>
					) }
				</section>
			) }
		</div>
	);
}

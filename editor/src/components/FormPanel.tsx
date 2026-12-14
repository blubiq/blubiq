




import { useEffect, useRef, useState } from 'react';
import { Button } from '../ui/Button';
import { TextControl } from '../ui/TextControl';
import { __, sprintf } from '../i18n';
import type { DocNode, Operation, PropDef } from '../api/types';
import { Field } from '../inspector/Field';
import type { Level } from '../document/levels';
import { access, lockBelow, lockFor } from '../document/permissions';
import { LockedField } from '../inspector/LockedField';
import { getEditorStore, useEditorStore } from '../store';
import {
	clean,
	type FormField,
	fieldTypes,
	hasOptions,
	isDateTime,
	isStep,
	moveFieldTo,
	nameError,
	newField,
	optionsFromText,
	stepNumbers,
} from '../inspector/formFields';
import { Icon } from '../ui/Icon';
import { useSortable } from '../ui/Sortable';
import { Tooltip } from '../ui/Tooltip';
import { DateTimeOptions } from '../inspector/DateTimeOptions';
import { Select } from '../ui/Select';
import { Collapse } from '../ui/Collapse';
import { editorMode, getConfig } from '../config';
import { applyProFilter, useProSlots } from '../proSlots';

interface Props {
	node: DocNode;
	run: ( operations: Operation[], label: string ) => void;
}

const plain = ( html: string ) => html.replace( /<[^>]*>/g, '' );








export function captchaOptions(
	current: string
): { value: string; label: string }[] {
	let forms: ReturnType< typeof getConfig >[ 'forms' ];
	try {
		forms = getConfig().forms;
	} catch {
		forms = undefined;
	}
	const active = Object.entries( forms?.captchas ?? {} ) as [
		string,
		string,
	][];
	const fallback = active.find(
		( [ id ] ) => id === forms?.defaultCaptcha
	)?.[ 1 ];
	const options = [
		{
			value: '',
			label: fallback
				? sprintf(
						/* translators: %s: Default captcha name. */
						__( 'Site default (%s)', 'blubiq' ),
						fallback
					)
				: __( 'Site default (none)', 'blubiq' ),
		},
		{ value: 'none', label: __( 'No captcha', 'blubiq' ) },
		...active.map( ( [ value, label ] ) => ( { value, label } ) ),
	];
	if ( current && ! options.some( ( option ) => option.value === current ) ) {
		options.push( {
			value: current,
			label: sprintf(
				/* translators: %s: Captcha service. */
				__( '%s (off: the default applies)', 'blubiq' ),
				current
			),
		} );
	}
	return options;
}

 
function defaultHelp( type: string ): string | undefined {
	if ( type === 'hidden' ) {
		return __(
			'Useful for knowing where the contact comes from (e.g. "home" or "summer-landing").',
			'blubiq'
		);
	}
	if ( type === 'date' ) {
		return __( 'YYYY-MM-DD, or today for today’s date.', 'blubiq' );
	}
	return undefined;
}

 
function NameInput( {
	value,
	fields,
	index,
	onChange,
}: {
	value: string;
	fields: FormField[];
	index: number;
	onChange: ( name: string ) => void;
} ) {
	const [ local, setLocal ] = useState( value );
	const error = local === value ? null : nameError( local, fields, index );
	return (
		<TextControl
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			label={ __( 'Field name (in the data and in emails)', 'blubiq' ) }
			help={
				error ??
				sprintf(
					/* translators: %s: Placeholder, e.g. {{name}}. */
					__( 'In emails: %s', 'blubiq' ),
					`{{${ value }}}`
				)
			}
			className={ error ? 'is-invalid' : undefined }
			value={ local }
			onChange={ setLocal }
			onBlur={ () => {
				if ( local !== value && ! nameError( local, fields, index ) ) {
					onChange( local );
				}
			} }
		/>
	);
}

export function FormPanel( { node, run }: Props ) {
	const props = ( node.props ?? {} ) as Record< string, unknown >;
	const fields = ( props.fields as FormField[] | undefined ) ?? [];
	
	
	
	const latest = useRef( fields );
	useEffect( () => {
		if ( ! getEditorStore().getState().hasUnsavedChanges() ) {
			latest.current = fields;
		}
	}, [ fields ] );
	const [ open, setOpen ] = useState< number | null >( null );
	
	const [ moved, setMoved ] = useState< {
		from: unknown;
		items: FormField[];
	} | null >( null );
	const shown = moved && moved.from === props.fields ? moved.items : fields;
	
	
	
	const level = useEditorStore( ( st ) => st.level );
	const accessOf = ( path: string, base: Level ) =>
		access(
			level,
			base,
			lockFor( node, `props.${ path }` ),
			lockBelow( node, `props.${ path }` )
		);
	const layout = accessOf( 'fields', 'layout' ) === 'edit';
	 
	const gate = ( path: string, base: Level, control: React.ReactNode ) => {
		const result = accessOf( path, base );
		return result === 'hidden' ? null : (
			<LockedField locked={ result === 'locked' }>
				{ control }
			</LockedField>
		);
	};
	const sort = useSortable( shown.length, ( from, to ) => {
		const next = moveFieldTo( latest.current, from, to );
		setMoved( { from: props.fields, items: next } );
		setFields( next, __( 'Field moved', 'blubiq' ) );
		setOpen( null );
	} );
	const types = fieldTypes();
	
	useProSlots();
	const typeName = ( type: string ) =>
		types.find( ( t ) => t.value === type )?.label ?? type;
	
	const fieldTypeOptions = types.filter( ( t ) => t.value !== 'step' );
	const numbers = stepNumbers( shown );
	const hasSteps = fields.some( isStep );

	const setProp = ( key: string, value: unknown, label: string ) =>
		run(
			[
				{
					op: 'update',
					nodeId: node.id,
					...( value === undefined || value === ''
						? { unset: [ `props.${ key }` ] }
						: { set: { [ `props.${ key }` ]: value } } ),
				},
			],
			label
		);
	const setFields = ( next: FormField[], label: string ) => {
		latest.current = next;
		setProp( 'fields', next, label );
	};
	const updateField = ( index: number, patch: Partial< FormField > ) => {
		const current = latest.current;
		const field = { ...current[ index ], ...patch };
		
		if (
			[ 'select', 'radio' ].includes( field.type ) &&
			! field.options?.length
		) {
			field.options = [
				__( 'Option 1', 'blubiq' ),
				__( 'Option 2', 'blubiq' ),
			];
		}
		setFields(
			current.map( ( f, i ) =>
				i === index ? clean( field, Object.keys( patch ) ) : f
			),
			sprintf(
				/* translators: %s: Field label. */
				__( 'Form field: %s', 'blubiq' ),
				plain( field.label ?? field.name )
			)
		);
	};

	const text = ( key: string, label: string, def: Partial< PropDef > = {} ) =>
		gate(
			key,
			'content',
			<Field
				name={ key }
				def={ { type: 'text', label, ...def } as PropDef }
				value={ props[ key ] }
				onChange={ ( value ) => setProp( key, value, label ) }
			/>
		);

	return (
		<div className="zz-form-panel">
			{ text( 'name', __( 'Form name', 'blubiq' ), {
				help: __(
					'It appears in submissions and notification emails.',
					'blubiq'
				),
			} ) }

			<h3 className="zz-form-panel__title">
				{ __( 'Fields', 'blubiq' ) }
			</h3>
			<span id={ `${ node.id }-sort-hint` } hidden>
				{ sort.hint }
			</span>
			<ol
				className="zz-form-panel__fields"
				ref={ ( el ) => {
					sort.list.current = el;
				} }
			>
				{ shown.map( ( field, index ) =>
					isStep( field ) ? (
						<li
							key={ `${ field.name }-${ index }` }
							{ ...sort.item( index ) }
							className={ `zz-form-panel__field zz-form-panel__field--step ${
								sort.item( index ).className
							}` }
						>
							{   }
							<div
								className={ `zz-form-panel__row${
									layout ? ' zz-sortable__handle' : ''
								}` }
								{ ...( layout ? sort.handle( index ) : {} ) }
							>
								{ layout && (
									<span
										className="zz-repeater__grip"
										aria-hidden="true"
									>
										<Icon name="grip" size={ 16 } />
									</span>
								) }
								<div
									className="zz-form-panel__toggle zz-form-panel__step"
									data-zz-no-sort
								>
									<span className="zz-form-panel__type">
										{ sprintf(
											/* translators: %d: Step number. */
											__( 'Step %d', 'blubiq' ),
											numbers[ index ]
										) }
									</span>
									{ gate(
										`fields.${ index }.label`,
										'content',
										<TextControl
											__next40pxDefaultSize
											__nextHasNoMarginBottom
											hideLabelFromVision
											label={ sprintf(
												/* translators: %d: Step number. */
												__( 'Step %d title', 'blubiq' ),
												numbers[ index ]
											) }
											placeholder={ __(
												'Step title (optional)',
												'blubiq'
											) }
											aria-describedby={
												layout
													? `${ node.id }-sort-hint`
													: undefined
											}
											value={ field.label ?? '' }
											onChange={ ( label ) =>
												updateField( index, { label } )
											}
										/>
									) ?? (
										<span className="zz-form-panel__label">
											{ field.label }
										</span>
									) }
								</div>
								{ layout && (
									<Tooltip
										text={ __(
											'Delete the step',
											'blubiq'
										) }
										side="top"
									>
										<Button
											size="small"
											className="zz-repeater__delete"
											data-zz-no-sort
											icon={
												<Icon
													name="trash"
													size={ 15 }
												/>
											}
											isDestructive
											aria-label={ __(
												'Delete the step',
												'blubiq'
											) }
											disabled={ fields.length === 1 }
											onClick={ () => {
												setFields(
													latest.current.filter(
														( _, i ) => i !== index
													),
													__(
														'Step deleted',
														'blubiq'
													)
												);
												setOpen( null );
											} }
										/>
									</Tooltip>
								) }
							</div>
						</li>
					) : (
						<li
							key={ `${ field.name }-${ index }` }
							{ ...sort.item( index ) }
							className={ `zz-form-panel__field ${
								sort.item( index ).className
							}${ open === index ? ' is-open' : '' }` }
						>
							<div
								className={ `zz-form-panel__row${
									layout ? ' zz-sortable__handle' : ''
								}` }
								{ ...( layout ? sort.handle( index ) : {} ) }
							>
								{ layout && (
									<span
										className="zz-repeater__grip"
										aria-hidden="true"
									>
										<Icon name="grip" size={ 16 } />
									</span>
								) }
								<button
									type="button"
									className="zz-form-panel__toggle"
									aria-expanded={ open === index }
									aria-describedby={
										layout
											? `${ node.id }-sort-hint`
											: undefined
									}
									onClick={ () =>
										setOpen( open === index ? null : index )
									}
								>
									<span className="zz-form-panel__label">
										{ plain( field.label ?? '' ) ||
											field.name }
										{ field.required ? ' *' : '' }
									</span>
									<span className="zz-form-panel__type">
										{ typeName( field.type ) }
										{ field.width === 'half' ? ' · ½' : '' }
									</span>
								</button>
								{ layout && (
									<Tooltip
										text={ __(
											'Delete the field',
											'blubiq'
										) }
										side="top"
									>
										<Button
											size="small"
											className="zz-repeater__delete"
											data-zz-no-sort
											icon={
												<Icon
													name="trash"
													size={ 15 }
												/>
											}
											isDestructive
											aria-label={ __(
												'Delete the field',
												'blubiq'
											) }
											disabled={ fields.length === 1 }
											onClick={ () => {
												setFields(
													latest.current.filter(
														( _, i ) => i !== index
													),
													__(
														'Field deleted',
														'blubiq'
													)
												);
												setOpen( null );
											} }
										/>
									</Tooltip>
								) }
							</div>
							<Collapse open={ open === index }>
								<div className="zz-form-panel__body zz-stagger">
									{ layout && (
										<Select
											__next40pxDefaultSize
											__nextHasNoMarginBottom
											label={ __( 'Type', 'blubiq' ) }
											value={ field.type }
											options={ fieldTypeOptions }
											onChange={ ( type ) =>
												updateField( index, { type } )
											}
										/>
									) }
									{ gate(
										`fields.${ index }.label`,
										'content',
										<Field
											name="label"
											def={ {
												type:
													field.type === 'consent'
														? 'textarea'
														: 'text',
												label: __( 'Label', 'blubiq' ),
												help:
													field.type === 'consent'
														? __(
																'You can insert the link to the policy: <a href="/privacy">privacy policy</a>',
																'blubiq'
															)
														: undefined,
											} }
											value={ field.label }
											onChange={ ( label ) =>
												updateField( index, {
													label: label as string,
												} )
											}
										/>
									) }
									{ layout && (
										<>
											<NameInput
												value={ field.name }
												fields={ fields }
												index={ index }
												onChange={ ( name ) =>
													updateField( index, {
														name,
													} )
												}
											/>
											{ field.type !== 'hidden' && (
												<Field
													name="required"
													def={ {
														type: 'toggle',
														label:
															field.type ===
															'consent'
																? __(
																		'Required (must be checked to submit)',
																		'blubiq'
																	)
																: __(
																		'Required',
																		'blubiq'
																	),
													} }
													value={ field.required }
													onChange={ ( required ) =>
														updateField( index, {
															required:
																!! required,
														} )
													}
												/>
											) }
										</>
									) }
									{ hasOptions( field.type ) &&
										gate(
											`fields.${ index }.options`,
											'content',
											<Field
												name="options"
												def={ {
													type: 'textarea',
													label: __(
														'Options',
														'blubiq'
													),
													help:
														field.type ===
														'checkbox'
															? __(
																	'One per line. Without options it’s a single yes/no checkbox.',
																	'blubiq'
																)
															: __(
																	'One per line.',
																	'blubiq'
																),
												} }
												value={ (
													field.options ?? []
												).join( '\n' ) }
												onChange={ ( value ) =>
													updateField( index, {
														options:
															optionsFromText(
																String(
																	value ?? ''
																)
															),
													} )
												}
											/>
										) }
									{ [
										'text',
										'email',
										'tel',
										'textarea',
										'number',
										'date',
										'time',
									].includes( field.type ) &&
										gate(
											`fields.${ index }.placeholder`,
											'content',
											<Field
												name="placeholder"
												def={ {
													type: 'text',
													label: __(
														'Placeholder text in the field',
														'blubiq'
													),
												} }
												value={ field.placeholder }
												onChange={ ( placeholder ) =>
													updateField( index, {
														placeholder:
															placeholder as string,
													} )
												}
											/>
										) }
									{ layout && isDateTime( field.type ) && (
										<DateTimeOptions
											field={ field }
											onChange={ ( patch ) =>
												updateField( index, patch )
											}
										/>
									) }
									{ layout && field.type !== 'consent' && (
										<Field
											name="default"
											def={ {
												type: 'text',
												label:
													field.type === 'hidden'
														? __(
																'Submitted value',
																'blubiq'
															)
														: __(
																'Initial value',
																'blubiq'
															),
												help: defaultHelp( field.type ),
											} }
											value={ field.default }
											onChange={ ( value ) =>
												updateField( index, {
													default: value as string,
												} )
											}
										/>
									) }
									{ field.type !== 'hidden' && (
										<>
											{ gate(
												`fields.${ index }.help`,
												'content',
												<Field
													name="help"
													def={ {
														type: 'text',
														label: __(
															'Help text under the field',
															'blubiq'
														),
													} }
													value={ field.help }
													onChange={ ( help ) =>
														updateField( index, {
															help: help as string,
														} )
													}
												/>
											) }
											{ layout && (
												<Select
													__next40pxDefaultSize
													__nextHasNoMarginBottom
													label={ __(
														'Width',
														'blubiq'
													) }
													value={
														field.width ?? 'full'
													}
													options={ [
														{
															value: 'full',
															label: __(
																'Full row',
																'blubiq'
															),
														},
														{
															value: 'half',
															label: __(
																'Half (two fields side by side)',
																'blubiq'
															),
														},
													] }
													onChange={ ( width ) =>
														updateField( index, {
															width:
																width === 'half'
																	? 'half'
																	: undefined,
														} )
													}
												/>
											) }
										</>
									) }
								</div>
							</Collapse>
						</li>
					)
				) }
			</ol>
			{ layout && (
				<Select
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Add a field', 'blubiq' ) }
					value=""
					options={ [
						{
							value: '',
							label: __( 'Choose the type…', 'blubiq' ),
						},
						
						...applyProFilter(
							'form.fieldTypes',
							types.filter( ( t ) => t.value !== 'step' ),
							types
						),
					] }
					onChange={ ( type ) => {
						if ( ! type || fields.length >= 40 ) {
							return;
						}
						const field = newField( type, fields );
						setFields(
							[ ...latest.current, field ],
							sprintf(
								/* translators: %s: Field type. */
								__( 'Field added: %s', 'blubiq' ),
								typeName( type )
							)
						);
						setOpen( fields.length );
					} }
				/>
			) }

			<h3 className="zz-form-panel__title">
				{ __( 'Upload', 'blubiq' ) }
			</h3>
			{ text( 'submitText', __( 'Button text', 'blubiq' ), {
				help: __( 'Empty = "Submit".', 'blubiq' ),
			} ) }
			{ gate(
				'submitVariant',
				'layout',
				<Field
					name="submitVariant"
					def={ {
						type: 'select',
						label: __( 'Button style', 'blubiq' ),
						options: [
							{
								value: 'primary',
								label: __( 'Primary', 'blubiq' ),
							},
							{
								value: 'secondary',
								label: __( 'Secondary', 'blubiq' ),
							},
							{
								value: 'outline',
								label: __( 'Outline', 'blubiq' ),
							},
						],
					} }
					value={ props.submitVariant }
					onChange={ ( value ) =>
						setProp(
							'submitVariant',
							value,
							__( 'Button style', 'blubiq' )
						)
					}
				/>
			) }
			{   }
			{ hasSteps &&
				text( 'stepPrevious', __( '“Back” text', 'blubiq' ), {
					help: __( 'Empty = "Back".', 'blubiq' ),
				} ) }
			{ hasSteps &&
				text( 'stepNext', __( '“Next” text', 'blubiq' ), {
					help: __( 'Empty = "Next".', 'blubiq' ),
				} ) }
			{ hasSteps &&
				gate(
					'stepProgress',
					'layout',
					<Field
						name="stepProgress"
						def={ {
							type: 'select',
							label: __( 'Step indicator', 'blubiq' ),
							options: [
								{
									value: 'bar',
									label: __( 'Bar', 'blubiq' ),
								},
								{
									value: 'numbers',
									label: __( 'Numbers', 'blubiq' ),
								},
								{
									value: 'none',
									label: __( 'None', 'blubiq' ),
								},
							],
						} }
						value={ props.stepProgress ?? 'bar' }
						onChange={ ( value ) =>
							setProp(
								'stepProgress',
								value === 'bar' ? undefined : value,
								__( 'Step indicator', 'blubiq' )
							)
						}
					/>
				) }
			{   }
			{ editorMode() !== 'form' &&
				gate(
					'captcha',
					'layout',
					<Field
						name="captcha"
						def={ {
							type: 'select',
							label: __( 'Captcha', 'blubiq' ),
							help: __(
								'Which anti-spam check this form uses, among those turned on in Form management › Antispam. Honeypot field, minimum time and submission limit are always on.',
								'blubiq'
							),
							options: captchaOptions(
								( props.captcha as string | undefined ) ?? ''
							),
						} }
						value={ props.captcha ?? '' }
						onChange={ ( value ) =>
							setProp(
								'captcha',
								value,
								__( 'Captcha', 'blubiq' )
							)
						}
					/>
				) }
			{ gate(
				'successMessage',
				'content',
				<Field
					name="successMessage"
					def={ {
						type: 'richtext',
						label: __( 'Message after submitting', 'blubiq' ),
						help: __(
							'It appears in place of the form. You can use <strong> and links.',
							'blubiq'
						),
					} }
					value={ props.successMessage }
					onChange={ ( value ) =>
						setProp(
							'successMessage',
							value,
							__( 'Message after submitting', 'blubiq' )
						)
					}
				/>
			) }
			{   }
			{ gate(
				'redirect',
				'layout',
				<Field
					name="redirect"
					def={ {
						type: 'link',
						label: __(
							'Or go to a page (e.g. "Thank you")',
							'blubiq'
						),
					} }
					value={ props.redirect }
					onChange={ ( value ) =>
						setProp(
							'redirect',
							value,
							__( 'Page after submitting', 'blubiq' )
						)
					}
				/>
			) }
			{ gate(
				'appearance',
				'layout',
				<Field
					name="appearance"
					def={ {
						type: 'select',
						label: __( 'Field appearance', 'blubiq' ),
						options: [
							{
								value: 'outline',
								label: __( 'Bordered', 'blubiq' ),
							},
							{
								value: 'filled',
								label: __( 'Filled', 'blubiq' ),
							},
							{
								value: 'underline',
								label: __( 'Underlined', 'blubiq' ),
							},
						],
					} }
					value={ props.appearance }
					onChange={ ( value ) =>
						setProp(
							'appearance',
							value,
							__( 'Field appearance', 'blubiq' )
						)
					}
				/>
			) }
		</div>
	);
}

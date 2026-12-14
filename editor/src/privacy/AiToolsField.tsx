





import { useRef } from 'react';
import { Button } from '@wordpress/components';
import { __, sprintf } from '../i18n';
import { FieldLabel } from '../ui/InfoTip';
import { Select } from '../ui/Select';
import { Tooltip } from '../ui/Tooltip';
import { PIcon } from './icons';
import type { AiTool, AiToolChoice } from './types';

 
export const CUSTOM_TOOL = 'custom';

 
const MAX = 20;






export const cleanTools = ( list: AiTool[] ): AiTool[] =>
	list.filter( ( item ) => item.tool !== '' );










export function AiToolsField( {
	value,
	onChange,
	choices,
	errors = {},
}: {
	value: AiTool[];
	onChange: ( value: AiTool[] ) => void;
	choices: AiToolChoice[];
	errors?: Record< string, string >;
} ) {
	
	const keys = useRef< number[] >( [] );
	const next = useRef( 0 );
	while ( keys.current.length < value.length ) {
		keys.current.push( next.current++ );
	}
	keys.current.length = value.length;
	const rows = value.length ? value : [ { tool: '', name: '', purpose: '' } ];
	const set = ( index: number, patch: Partial< AiTool > ) =>
		onChange(
			rows.map( ( item, i ) =>
				i === index ? { ...item, ...patch } : item
			)
		);
	const options = [
		{ value: '', label: __( 'Choose the tool', 'blubiq' ) },
		...choices.map( ( choice ) => ( {
			value: choice.id,
			label:
				choice.name === choice.company
					? choice.name
					: `${ choice.name } · ${ choice.company }`,
			image: choice.image || undefined,
		} ) ),
		{ value: CUSTOM_TOOL, label: __( 'Custom', 'blubiq' ) },
	];
	return (
		<div
			className="zz-pv-aitools"
			role="group"
			aria-labelledby="zz-pv-aitools-label"
		>
			<FieldLabel
				id="zz-pv-aitools-label"
				label={ __( 'AI tools you use', 'blubiq' ) }
				info={ __(
					'Choose the artificial intelligence tools you use at work or for the site and write next to each what it is for (e.g. “draft texts”, “product images”). If one is not in the list, choose “Custom” and write the name. They go into the AI privacy notice.',
					'blubiq'
				) }
			/>
			<div className="zz-pv-aitools__list">
				{ rows.map( ( item, index ) => {
					const custom = item.tool === CUSTOM_TOOL;
					const path = `ai.toolList.${ index }`;
					const error =
						errors[ `${ path }.name` ] ??
						errors[ `${ path }.purpose` ];
					return (
						<div
							key={ keys.current[ index ] ?? `new-${ index }` }
							className={ `zz-pv-aitools__row${
								custom ? ' is-custom' : ''
							}${ error ? ' has-error' : '' }` }
							data-field={ `${ path }.name` }
							role="group"
							aria-label={ sprintf(
								/* translators: %d: Tool number. */
								__( 'Tool %d', 'blubiq' ),
								index + 1
							) }
						>
							<Select
								aria-label={ __( 'AI tool', 'blubiq' ) }
								hideLabelFromVision
								search="on"
								value={ item.tool }
								options={ options }
								onChange={ ( tool ) =>
									set( index, {
										tool,
										name:
											tool === CUSTOM_TOOL
												? item.name
												: '',
									} )
								}
							/>
							{ custom && (
								<input
									type="text"
									className="components-text-control__input zz-pv-aitools__name"
									aria-label={ __( 'Tool name', 'blubiq' ) }
									placeholder={ __(
										'Name, e.g. Copy.ai',
										'blubiq'
									) }
									maxLength={ 80 }
									value={ item.name }
									aria-invalid={
										errors[ `${ path }.name` ]
											? true
											: undefined
									}
									onChange={ ( event ) =>
										set( index, {
											name: event.target.value,
										} )
									}
								/>
							) }
							<input
								type="text"
								className="components-text-control__input zz-pv-aitools__purpose"
								aria-label={ __( 'What it’s for', 'blubiq' ) }
								placeholder={ __(
									'What it is for, e.g. draft texts',
									'blubiq'
								) }
								maxLength={ 200 }
								value={ item.purpose }
								onChange={ ( event ) =>
									set( index, {
										purpose: event.target.value,
									} )
								}
							/>
							<Tooltip text={ __( 'Remove the tool', 'blubiq' ) }>
								<button
									type="button"
									className="zz-pv-aitools__remove"
									aria-label={ __(
										'Remove the tool',
										'blubiq'
									) }
									onClick={ () =>
										onChange(
											rows.filter(
												( _, i ) => i !== index
											)
										)
									}
								>
									<PIcon name="trash" size={ 14 } />
								</button>
							</Tooltip>
							{ error && (
								<p className="zz-pv-field__error zz-pv-aitools__error">
									<PIcon name="alert" size={ 14 } />
									<span>{ error }</span>
								</p>
							) }
						</div>
					);
				} ) }
			</div>
			<Button
				variant="secondary"
				className="zz-pv-aitools__add"
				icon={ <PIcon name="plus" size={ 16 } /> }
				disabled={ rows.length >= MAX }
				onClick={ () =>
					onChange( [ ...rows, { tool: '', name: '', purpose: '' } ] )
				}
			>
				{ __( 'Add tool', 'blubiq' ) }
			</Button>
		</div>
	);
}

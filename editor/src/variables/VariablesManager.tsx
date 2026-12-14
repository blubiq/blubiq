






import { useMemo, useState } from 'react';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { TextControl } from '../ui/TextControl';
import { __, _n, sprintf } from '../i18n';
import type { DesignVariable, VariableType } from '../api/types';
import type { Device } from '../../../schema/breakpoints';
import { ResponsiveField } from '../components/DeviceMark';
import {
	atDevice,
	type Responsive,
	withDevice,
} from '../components/TextLookFields';
import { ColorControl } from '../inspector/ColorControl';
import { UnitSlider } from '../inspector/Dimensions';
import type { SliderRange, SliderUnit } from '../inspector/units';
import { getEditorStore, useEditorStore } from '../store';
import { Icon } from '../ui/Icon';
import { Select } from '../ui/Select';
import { Tooltip } from '../ui/Tooltip';
import { SearchField } from '../ui/controls';
import { zzConfirm, zzPrompt } from '../ui/confirm';
import { downloadJson, pickJson } from '../classes/download';
import { groupOrder } from '../classes/classes';
import { useDesignUsage, usedIn } from '../classes/usage';
import {
	countRefs,
	defaultValue,
	displayValue,
	exportVariables,
	freeKey,
	importVariables,
	refKey,
	RESPONSIVE_TYPES,
	typeLabel,
	VARIABLE_TYPES,
	type VariableMap,
	variableError,
	varRef,
} from './variables';
import '../classes/classes.css';

 
const NUMBER_SLIDERS: Partial<
	Record< VariableType, { units: SliderUnit[]; range: SliderRange } >
> = {
	number: { units: [ 'none' ], range: { min: 0, max: 10, step: 0.05 } },
	percentage: { units: [ 'none' ], range: { min: 0, max: 100, step: 1 } },
	duration: { units: [ 'none' ], range: { min: 0, max: 3000, step: 50 } },
};









export function VariablesManager( {
	variables,
	inTokens,
	onChange,
}: {
	variables: VariableMap;
	inTokens: Record< string, number >;
	onChange: ( next: VariableMap | undefined ) => void;
} ) {
	const device = useEditorStore( ( s ) => s.device ) as Device;
	const usage = useDesignUsage();
	const [ type, setType ] = useState< VariableType >( 'spacing' );
	const [ search, setSearch ] = useState( '' );
	const [ error, setError ] = useState< string | null >( null );

	const set = ( next: VariableMap ) =>
		onChange( Object.keys( next ).length ? next : undefined );
	const change = ( key: string, patch: Partial< DesignVariable > ) => {
		const next = { ...variables[ key ], ...patch };
		for ( const field of [ 'label', 'group' ] as const ) {
			if ( ! next[ field ] ) {
				delete next[ field ];
			}
		}
		set( { ...variables, [ key ]: next } );
	};

	const create = async () => {
		const name = await zzPrompt(
			{
				title: sprintf(
					/* translators: %s: Variable type, e.g. Spacing. */
					__( 'New variable: %s', 'blubiq' ),
					typeLabel( type )
				),
				text: __(
					'The name becomes the variable’s key (--zz-v-…), which never changes: renaming it only changes the name you see.',
					'blubiq'
				),
				confirmLabel: __( 'Create', 'blubiq' ),
				tone: 'info',
			},
			{ label: __( 'Name', 'blubiq' ), value: '' }
		);
		if ( ! name ) {
			return;
		}
		const key = freeKey( name, variables );
		set( {
			...variables,
			[ key ]: { type, value: defaultValue( type ), label: name },
		} );
	};

	const remove = async ( key: string ) => {
		const pages = usage?.variables[ key ];
		const tokens = inTokens[ key ] ?? 0;
		if ( tokens ) {
			
			const saved =
				getEditorStore().getState().library.tokens?.tokens.classes ??
				{};
			const names = ( usage?.byClass?.[ key ] ?? [] )
				.map( ( id ) => saved[ id ]?.name )
				.filter( Boolean )
				.map( ( name ) => `.${ name }` );
			setError(
				names.length
					? sprintf(
							/* translators: %s: Class names, e.g. .card, .hero. */
							__(
								'The classes %s (or the theme style) use it: change them before deleting it.',
								'blubiq'
							),
							names.join( ', ' )
						)
					: __(
							'Classes or theme style use this variable: change them before deleting it.',
							'blubiq'
						)
			);
			return;
		}
		const ok = await zzConfirm( {
			title: sprintf(
				/* translators: %s: Variable name. */
				__( 'Delete the variable %s?', 'blubiq' ),
				variables[ key ].label ?? key
			),
			text: pages
				? sprintf(
						/* translators: 1: Number of values, 2: Page titles. */
						__(
							'%1$d values use it in: %2$s. Those values stop applying.',
							'blubiq'
						),
						pages.count,
						usedIn( pages )
					)
				: __( 'No page uses it.', 'blubiq' ),
			confirmLabel: __( 'Delete', 'blubiq' ),
			tone: 'danger',
		} );
		if ( ok ) {
			const next = { ...variables };
			delete next[ key ];
			set( next );
		}
	};

	const groups = useMemo( () => {
		const query = search.trim().toLowerCase();
		const out = new Map< string, [ string, DesignVariable ][] >();
		for ( const [ key, each ] of Object.entries( variables ) ) {
			if (
				query &&
				! `${ key } ${ each.label ?? '' } ${ each.group ?? '' }`
					.toLowerCase()
					.includes( query )
			) {
				continue;
			}
			const group = each.group?.trim() || '';
			out.set( group, [ ...( out.get( group ) ?? [] ), [ key, each ] ] );
		}
		return Array.from( out.entries() ).sort( ( [ a ], [ b ] ) =>
			groupOrder( a, b )
		);
	}, [ variables, search ] );
	const total = Object.keys( variables ).length;

	return (
		<section className="zz-style__group zz-dslist">
			<p className="zz-design__help">
				{ __(
					'Named values you use in all style fields: sizes and spacing among the site’s values, colors among the global colors. Changing the variable changes all the elements that use it.',
					'blubiq'
				) }
			</p>
			{ error && (
				<Notice status="error" onRemove={ () => setError( null ) }>
					{ error }
				</Notice>
			) }
			<div className="zz-dslist__tools">
				{   }
				<div className="zz-dslist__row zz-dslist__row--new">
					<Select
						compact
						search="off"
						label={ __( 'Type', 'blubiq' ) }
						hideLabelFromVision
						value={ type }
						options={ VARIABLE_TYPES.map( ( each ) => ( {
							value: each,
							label: typeLabel( each ),
						} ) ) }
						onChange={ ( next ) => setType( next as VariableType ) }
					/>
					<Button
						variant="primary"
						className="is-violet"
						size="compact"
						icon={ <Icon name="plus" size={ 16 } /> }
						onClick={ () => void create() }
					>
						{ __( 'New variable', 'blubiq' ) }
					</Button>
				</div>
				<div className="zz-dslist__row">
					<Button
						variant="secondary"
						size="compact"
						icon={ <Icon name="download" size={ 16 } /> }
						disabled={ ! total }
						onClick={ () =>
							downloadJson(
								'blubiq-variabili.json',
								exportVariables( variables )
							)
						}
					>
						{ __( 'Export', 'blubiq' ) }
					</Button>
					<Button
						variant="secondary"
						size="compact"
						icon={ <Icon name="upload" size={ 16 } /> }
						onClick={ async () => {
							const text = await pickJson();
							if ( ! text ) {
								return;
							}
							try {
								set(
									importVariables( variables, text ).variables
								);
							} catch {
								setError(
									__(
										'The file is not a blubiq variables export.',
										'blubiq'
									)
								);
							}
						} }
					>
						{ __( 'Import', 'blubiq' ) }
					</Button>
				</div>
			</div>
			{ total > 6 && (
				<SearchField
					value={ search }
					onChange={ setSearch }
					label={ __( 'Search a variable', 'blubiq' ) }
					placeholder={ __( 'Search by name or group', 'blubiq' ) }
				/>
			) }
			{ ! total && (
				<p className="zz-dslist__empty">
					{ __( 'No variables.', 'blubiq' ) }
				</p>
			) }
			{ groups.map( ( [ group, items ] ) => (
				<section key={ group } className="zz-dslist__group">
					<h3 className="zz-dslist__group-title">
						{ group || __( 'No group', 'blubiq' ) }
					</h3>
					{ items.map( ( [ key, each ] ) => {
						const pages = usage?.variables[ key ]?.count ?? 0;
						const uses = pages + ( inTokens[ key ] ?? 0 );
						const problem = variableError( each );
						return (
							<div key={ key } className="zz-dslist__item">
								<div className="zz-dslist__head">
									<span className="zz-dslist__name">
										{ each.label ?? key }
										<span className="zz-dslist__label">
											{ ` --zz-v-${ key } · ${ typeLabel(
												each.type
											) }` }
										</span>
									</span>
									<Tooltip
										wrap
										text={
											usedIn( usage?.variables[ key ] ) ||
											__( 'No page uses it.', 'blubiq' )
										}
									>
										<span className="zz-dslist__count">
											{ sprintf(
												/* translators: %d: Number of uses. */
												_n(
													'%d use',
													'%d uses',
													uses,
													'blubiq'
												),
												uses
											) }
										</span>
									</Tooltip>
								</div>
								<div className="zz-dslist__fields">
									<VariableValue
										variable={ each }
										device={ device }
										onChange={ ( value ) =>
											change( key, { value } )
										}
									/>
									{ problem && (
										<p className="zz-field__help">
											{ problem }
										</p>
									) }
									<p className="zz-field__help">
										{ RESPONSIVE_TYPES.includes(
											each.type
										) && typeof each.value === 'object'
											? sprintf(
													/* translators: %s: Values per device. */
													__(
														'By device: %s',
														'blubiq'
													),
													Object.entries( each.value )
														.map(
															( [ at, v ] ) =>
																`${ at } ${ v }`
														)
														.join( ' · ' )
												)
											: displayValue( each ) }
									</p>
								</div>
								<div className="zz-dslist__actions">
									<Tooltip text={ __( 'Rename', 'blubiq' ) }>
										<Button
											size="small"
											icon={
												<Icon
													name="pencil"
													size={ 14 }
												/>
											}
											aria-label={ __(
												'Rename',
												'blubiq'
											) }
											onClick={ async () => {
												const label = await zzPrompt(
													{
														title: __(
															'Rename the variable',
															'blubiq'
														),
														text: __(
															'Only changes the name you see: the fields that use it stay linked.',
															'blubiq'
														),
														confirmLabel: __(
															'Rename',
															'blubiq'
														),
														tone: 'info',
													},
													{
														label: __(
															'Name',
															'blubiq'
														),
														value:
															each.label ?? key,
													}
												);
												if ( label !== null ) {
													change( key, {
														label: label.slice(
															0,
															80
														),
													} );
												}
											} }
										/>
									</Tooltip>
									<Tooltip text={ __( 'Group', 'blubiq' ) }>
										<Button
											size="small"
											icon={
												<Icon
													name="folder"
													size={ 14 }
												/>
											}
											aria-label={ __(
												'Group',
												'blubiq'
											) }
											onClick={ async () => {
												const value = await zzPrompt(
													{
														title: __(
															'Variable group',
															'blubiq'
														),
														confirmLabel: __(
															'Save',
															'blubiq'
														),
														tone: 'info',
													},
													{
														label: __(
															'Group',
															'blubiq'
														),
														value: each.group ?? '',
													}
												);
												if ( value !== null ) {
													change( key, {
														group: value.slice(
															0,
															40
														),
													} );
												}
											} }
										/>
									</Tooltip>
									<Tooltip
										text={ __(
											'Copy the reference to write in fields (also inside calc())',
											'blubiq'
										) }
									>
										<Button
											size="small"
											icon={
												<Icon name="copy" size={ 14 } />
											}
											aria-label={ __(
												'Copy the reference',
												'blubiq'
											) }
											onClick={ () =>
												void window.navigator.clipboard?.writeText(
													varRef( key )
												)
											}
										/>
									</Tooltip>
									<Button
										size="small"
										variant="primary"
										isDestructive
										icon={
											<Icon name="trash" size={ 14 } />
										}
										onClick={ () => void remove( key ) }
									>
										{ __( 'Delete', 'blubiq' ) }
									</Button>
								</div>
							</div>
						);
					} ) }
				</section>
			) ) }
		</section>
	);
}









function VariableValue( {
	variable,
	device,
	onChange,
}: {
	variable: DesignVariable;
	device: Device;
	onChange: ( value: DesignVariable[ 'value' ] ) => void;
} ) {
	const label = __( 'Value', 'blubiq' );
	const perDevice = ( next: string | number | undefined ) => {
		const value = withDevice(
			variable.value as Responsive< string | number >,
			device,
			next
		);
		if ( value !== undefined ) {
			onChange( value as DesignVariable[ 'value' ] );
		}
	};
	if ( variable.type === 'size' || variable.type === 'spacing' ) {
		return (
			<ResponsiveField active>
				<UnitSlider
					label={ label }
					units={ [ 'px', 'rem', 'em', '%', 'vw' ] }
					custom
					fluidAnywhere
					value={ atDevice(
						variable.value as Responsive< string >,
						device
					) }
					onChange={ ( next ) =>
						perDevice(
							next === undefined ? undefined : String( next )
						)
					}
				/>
			</ResponsiveField>
		);
	}
	const slider = NUMBER_SLIDERS[ variable.type ];
	if ( slider ) {
		const value = atDevice(
			variable.value as Responsive< string | number >,
			RESPONSIVE_TYPES.includes( variable.type ) ? device : 'desktop'
		);
		const control = (
			<UnitSlider
				label={ label }
				units={ slider.units }
				ranges={ { none: slider.range } }
				value={ value }
				onChange={ ( next ) => {
					const number =
						next === undefined || next === ''
							? undefined
							: Number( next );
					if ( RESPONSIVE_TYPES.includes( variable.type ) ) {
						perDevice( number );
					} else if ( number !== undefined ) {
						onChange( number );
					}
				} }
			/>
		);
		return RESPONSIVE_TYPES.includes( variable.type ) ? (
			<ResponsiveField active>{ control }</ResponsiveField>
		) : (
			control
		);
	}
	if ( variable.type === 'color' ) {
		return (
			<ColorControl
				label={ label }
				value={ String( variable.value ) }
				free
				required
				
				onChange={ ( next ) =>
					next !== undefined &&
					refKey( next ) === null &&
					onChange( next )
				}
			/>
		);
	}
	return (
		<TextControl
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			label={ label }
			help={
				variable.type === 'font'
					? __(
							'Family and fallbacks, e.g. Georgia, serif.',
							'blubiq'
						)
					: __(
							'A text for the content of pseudo-elements (content).',
							'blubiq'
						)
			}
			value={ String( variable.value ) }
			onChange={ ( next ) => onChange( next ) }
		/>
	);
}






export const variablesInTokens = ( tokens: Record< string, unknown > ) => {
	const { variables, ...rest } = tokens;
	void variables;
	return countRefs( rest );
};

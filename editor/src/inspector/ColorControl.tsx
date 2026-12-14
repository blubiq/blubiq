











import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../ui/Button';
import { ColorIndicator } from '../ui/ColorPicker';
import { Dropdown } from '../ui/Popover';
import { __, sprintf, _x } from '../i18n';
import { colorName, colorValue, schemeOf } from '../design/colorChoices';
import { googleFaces } from '../design/fonts';
import { pathTo } from '../document/tree';
import { getEditorStore, useEditorStore } from '../store';
import { ColorFree } from '../ui/ColorPickerParts';
import { Icon } from '../ui/Icon';
import { LabelWithHelp, useHelpTip } from '../ui/InfoTip';
import { Tooltip } from '../ui/Tooltip';
import { installTruncateTips } from '../ui/truncateTip';
import { tokensToCss, type Tokens } from '../../../schema/tokens-css';
import { isColorLiteral } from './freeValues';
import { refKey, varRef } from '../variables/variables';

 
const SAVE_AFTER = 350;

interface ColorControlProps {
	label: string;
	help?: string;
	value: unknown;
	 
	free: boolean;
	onChange: ( value: string | undefined ) => void;
	 
	onPreview?: ( css: string | undefined ) => void;
	 
	required?: boolean;
}

interface Palette {
	colors: Record< string, string >;
	schemes?: Record< string, Record< string, string > >;
	labels?: { colors?: Record< string, string > };
}

 
function useGlobals(): {
	palette: Palette | null;
	scheme: string | null;
	rows: { key: string; label: string; color: string }[];
} {
	const tokens = useEditorStore( ( s ) => s.library.tokens?.tokens ) as
		( Palette & Record< string, unknown > ) | undefined;
	const scheme = useEditorStore( ( s ) =>
		schemeOf( pathTo( s.document?.root, s.selectedId ) )
	);
	const rows = useMemo(
		() =>
			Object.keys( tokens?.colors ?? {} ).map( ( key ) => ( {
				key,
				label:
					tokens?.labels?.colors?.[ key ]?.trim() || colorName( key ),
				color: colorValue(
					{
						colors: tokens?.colors ?? {},
						schemes: tokens?.schemes,
					},
					scheme,
					key
				),
			} ) ),
		[ tokens, scheme ]
	);
	return { palette: tokens ?? null, scheme, rows };
}

 
function GlobalRow( {
	row,
	selected,
	onPick,
}: {
	row: { key: string; label: string; color: string };
	selected: boolean;
	onPick: () => void;
} ) {
	const [ editing, setEditing ] = useState< string | null >( null );
	const [ saving, setSaving ] = useState( false );
	installTruncateTips();
	const tokens = () => getEditorStore().getState().library.tokens?.tokens;
	const withColor = ( color: string ) => {
		const current = tokens();
		return current
			? {
					...current,
					colors: { ...current.colors, [ row.key ]: color },
				}
			: null;
	};
	const preview = ( color: string ) => {
		const next = withColor( color );
		if ( next ) {
			getEditorStore()
				.getState()
				.setLiveTokensCss(
					tokensToCss( next as unknown as Tokens ) + googleFaces()
				);
		}
	};
	const stop = () => {
		getEditorStore().getState().setLiveTokensCss( null );
		setEditing( null );
	};
	return (
		<li className={ `zz-color__global${ selected ? ' is-selected' : '' }` }>
			<div className="zz-color__global-row">
				<button
					type="button"
					className="zz-color__global-pick"
					aria-pressed={ selected }
					onClick={ onPick }
				>
					<ColorIndicator colorValue={ row.color } />
					{   }
					<span
						className="zz-color__global-name"
						data-zz-truncate-tip
					>
						{ row.label }
					</span>
					<span className="zz-color__global-hex">{ row.color }</span>
				</button>
				<Tooltip
					text={ sprintf(
						/* translators: %s: Global color name. */
						__( 'Change %s for the whole site', 'blubiq' ),
						row.label
					) }
				>
					<Button
						size="small"
						className="zz-color__global-edit"
						icon={ <Icon name="pencil" size={ 14 } /> }
						label={ sprintf(
							/* translators: %s: Global color name. */
							__( 'Change %s for the whole site', 'blubiq' ),
							row.label
						) }
						showTooltip={ false }
						isPressed={ editing !== null }
						onClick={ () =>
							editing === null
								? setEditing(
										tokens()?.colors?.[ row.key ] ??
											row.color
									)
								: stop()
						}
					/>
				</Tooltip>
			</div>
			{ editing !== null && (
				<div className="zz-color__global-editor">
					{   }
					<ColorFree
						color={ editing }
						enableAlpha
						label={ row.label }
						onChange={ ( next ) => {
							setEditing( next );
							preview( next );
						} }
					/>
					<p className="zz-field__help">
						{ __(
							'Change this color on all pages that use it.',
							'blubiq'
						) }
					</p>
					<div className="zz-color__global-actions">
						<Button variant="tertiary" onClick={ stop }>
							{ __( 'Cancel', 'blubiq' ) }
						</Button>
						<Button
							variant="primary"
							isBusy={ saving }
							disabled={ saving }
							onClick={ async () => {
								const next = withColor( editing );
								if ( ! next ) {
									return;
								}
								setSaving( true );
								await getEditorStore()
									.getState()
									.saveTokens( next );
								setSaving( false );
								stop();
							} }
						>
							{ __( 'Save', 'blubiq' ) }
						</Button>
					</div>
				</div>
			) }
		</li>
	);
}

export function ColorControl( {
	label,
	help,
	value,
	free,
	onChange,
	onPreview,
	required = false,
}: ColorControlProps ) {
	const { palette, scheme, rows } = useGlobals();
	
	const variables = useEditorStore(
		( s ) => s.library.tokens?.tokens.variables
	);
	const variableRows = useMemo(
		() =>
			Object.entries( variables ?? {} )
				.filter( ( [ , each ] ) => each.type === 'color' )
				.map( ( [ key, each ] ) => {
					const raw = String( each.value );
					return {
						key: varRef( key ),
						label: each.label?.trim() || key,
						color:
							isColorLiteral( raw ) || ! palette
								? raw
								: colorValue( palette, scheme, raw ),
					};
				} ),
		[ variables, palette, scheme ]
	);
	const variable =
		refKey( value ) !== null
			? variableRows.find( ( row ) => row.key === value )
			: undefined;
	const literal =
		typeof value === 'string' && isColorLiteral( value ) && ! variable
			? value
			: null;
	const global =
		typeof value === 'string' && ! literal
			? ( rows.find( ( row ) => row.key === value ) ?? variable )
			: undefined;
	const shown =
		variable?.color ??
		literal ??
		( typeof value === 'string' && palette
			? colorValue( palette, scheme, value )
			: undefined );

	
	const timer = useRef< ReturnType< typeof setTimeout > | undefined >(
		undefined
	);
	const [ draft, setDraft ] = useState< string | null >( null );
	const latest = useRef< string | null >( null );
	useEffect( () => () => clearTimeout( timer.current ), [] );
	const pickCustom = ( next: string ) => {
		setDraft( next );
		latest.current = next;
		onPreview?.( next );
		clearTimeout( timer.current );
		timer.current = setTimeout( () => onChange( next ), SAVE_AFTER );
	};

	const tip = useHelpTip();
	let note = tip ? undefined : help;
	
	let using: string | undefined;
	if ( global ) {
		using = shown
			? sprintf(
					/* translators: 1: Global color name, 2: Its value, e.g. #1f4bff. */
					__( 'Global: %1$s · %2$s', 'blubiq' ),
					global.label,
					shown
				)
			: sprintf(
					/* translators: %s: Global color name. */
					__( 'Global: %s', 'blubiq' ),
					global.label
				);
		note = using;
	} else if ( literal ) {
		note = sprintf(
			/* translators: %s: Color, e.g. #1f4bff. */
			__( 'Custom: %s', 'blubiq' ),
			literal
		);
		using = note;
	}

	return (
		<div className="zz-field zz-color">
			<div className="zz-color__row">
				<span className="zz-field__label">
					<LabelWithHelp label={ label } help={ help } />
				</span>
				<div className="zz-color__controls">
					{ value !== undefined && ! required && (
						<Tooltip text={ __( 'Remove the color', 'blubiq' ) }>
							<Button
								size="small"
								className="zz-color__clear"
								icon={ <Icon name="x" size={ 14 } /> }
								aria-label={ __(
									'Remove the color',
									'blubiq'
								) }
								onClick={ () => onChange( undefined ) }
							/>
						</Tooltip>
					) }
					<Dropdown
						popoverProps={ {
							placement: 'right-start',
							offset: 12,
						} }
						contentClassName="zz-color__popover"
						renderToggle={ ( { isOpen, onToggle } ) => (
							<Tooltip text={ __( 'Global colors', 'blubiq' ) }>
								<Button
									size="small"
									className={ `zz-color__globe${
										global ? ' is-active' : ''
									}` }
									icon={ <Icon name="globe" size={ 16 } /> }
									aria-label={ __(
										'Global colors',
										'blubiq'
									) }
									aria-expanded={ isOpen }
									onClick={ onToggle }
								/>
							</Tooltip>
						) }
						renderContent={ ( { onClose } ) => (
							<div className="zz-color__globals">
								<div className="zz-color__globals-head">
									<strong>
										{ __( 'Global colors', 'blubiq' ) }
									</strong>
									<Tooltip
										text={ __(
											'Manage the site’s colors',
											'blubiq'
										) }
									>
										<Button
											size="small"
											icon={
												<Icon
													name="settings"
													size={ 14 }
												/>
											}
											label={ __(
												'Manage the site’s colors',
												'blubiq'
											) }
											showTooltip={ false }
											onClick={ () => {
												onClose();
												getEditorStore()
													.getState()
													.openSiteSettings(
														'colors'
													);
											} }
										/>
									</Tooltip>
								</div>
								<ul className="zz-color__global-list">
									{ rows.map( ( row ) => (
										<GlobalRow
											key={ row.key }
											row={ row }
											selected={ row.key === value }
											onPick={ () => {
												onChange( row.key );
												onClose();
											} }
										/>
									) ) }
								</ul>
								{ variableRows.length > 0 && (
									<>
										<div className="zz-color__globals-head">
											<strong>
												{ __( 'Variables', 'blubiq' ) }
											</strong>
										</div>
										<ul className="zz-color__global-list">
											{ variableRows.map( ( row ) => (
												<li
													key={ row.key }
													className={ `zz-color__global${
														row.key === value
															? ' is-selected'
															: ''
													}` }
												>
													<div className="zz-color__global-row">
														<button
															type="button"
															className="zz-color__global-pick"
															aria-pressed={
																row.key ===
																value
															}
															onClick={ () => {
																onChange(
																	row.key
																);
																onClose();
															} }
														>
															<ColorIndicator
																colorValue={
																	row.color
																}
															/>
															<span className="zz-color__global-name">
																{ row.label }
															</span>
															<span className="zz-color__global-hex">
																{ row.color }
															</span>
														</button>
													</div>
												</li>
											) ) }
										</ul>
									</>
								) }
							</div>
						) }
					/>
					<Dropdown
						popoverProps={ {
							placement: 'right-start',
							offset: 12,
						} }
						contentClassName="zz-color__popover"
						onToggle={ ( open ) => {
							if ( open ) {
								setDraft( shown ?? '#000000' );
								latest.current = null;
								return;
							}
							
							if ( timer.current ) {
								clearTimeout( timer.current );
								timer.current = undefined;
								if (
									latest.current &&
									latest.current !== value
								) {
									onChange( latest.current );
								}
							}
						} }
						renderToggle={ ( { isOpen, onToggle } ) => (
							<Tooltip
								text={
									
									( tip &&
										( global
											? sprintf(
													/* translators: %s: Global color name. */
													__(
														'Global: %s',
														'blubiq'
													),
													global.label
												)
											: literal ) ) ||
									shown ||
									__( 'None', 'blubiq' )
								}
								contents
							>
								<button
									type="button"
									className={ `zz-color__swatch${
										value === undefined ? ' is-empty' : ''
									}` }
									aria-label={
										free
											? _x(
													'Custom color',
													'color control, user defined',
													'blubiq'
												)
											: __( 'Choose the color', 'blubiq' )
									}
									aria-expanded={ isOpen }
									onClick={ onToggle }
								>
									<ColorIndicator colorValue={ shown } />
								</button>
							</Tooltip>
						) }
						renderContent={ ( { onClose } ) =>
							free ? (
								<div className="zz-color__custom">
									{   }
									<ColorFree
										color={ draft ?? shown ?? '#000000' }
										enableAlpha
										label={ _x(
											'Custom color',
											'color control, user defined',
											'blubiq'
										) }
										onChange={ pickCustom }
									/>
								</div>
							) : (
								
								<ul className="zz-color__global-list">
									{ rows.map( ( row ) => (
										<li key={ row.key }>
											<button
												type="button"
												className="zz-color__global-pick"
												aria-pressed={
													row.key === value
												}
												onClick={ () => {
													onChange( row.key );
													onClose();
												} }
											>
												<ColorIndicator
													colorValue={ row.color }
												/>
												<span className="zz-color__global-name">
													{ row.label }
												</span>
											</button>
										</li>
									) ) }
								</ul>
							)
						}
					/>
				</div>
			</div>
			{ ( using || ( note && ! tip ) ) && (
				<p className="zz-color__note">{ using ?? note }</p>
			) }
		</div>
	);
}

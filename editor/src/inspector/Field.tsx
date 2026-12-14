


import { useEffect, useId, useState } from 'react';
import { Button } from '../ui/Button';
import { TextControl } from '../ui/TextControl';
import { ToggleControl } from '../ui/Switch';
import { __, sprintf, _x } from '../i18n';
import type { PropDef } from '../api/types';
import { useEditorStore } from '../store';
import { DebouncedText } from './DebouncedText';
import {
	DimensionsControl,
	RadiusControl,
	type Side,
	SIDES,
	UnitSlider,
} from './Dimensions';
import type { SliderUnit } from './units';
import { chooseMedia, mediaUrl } from './media';
import { canSuggestAlt, withAlt, type ImageValue } from './altAi';
import { StockImagesButton } from './StockImages';
import { formatDuration, parseDuration } from './duration';
import { IconField } from './IconField';
import { iconCodeError } from './icons';
import { alignIcons } from './alignIcons';
import { ProductField } from './ProductField';
import { BqVideoField } from './BqVideoField';
import { QueryField } from './QueryField';
import { variablesFor } from '../variables/variables';
import { LoopField } from '../loops/LoopField';
import { LoopTargetField } from '../loops/LoopTargetField';
import { popupAnchor, popupOfLink } from '../document/popup';
import { LinkModal } from '../ui/LinkModal';
import {
	fromModal,
	linkHref,
	type LinkValue,
	modalValues,
	withHref,
} from './linkValue';
import { Choice, choiceVariant, radioKeyDown } from '../ui/controls';
import { Icon } from '../ui/Icon';
import { plainToInline } from '../ui/richTextHtml';
import {
	type FreeKind,
	freeValueError,
	freeValuePlaceholder,
	isColorLiteral,
	parseFreeValue,
} from './freeValues';
import { shownOn, toggleDevice, type Visibility } from './visibility';
import { deviceIcon, deviceLabel } from '../document/responsive';
import { useBreakpoints, useVisibleDevices } from '../document/useBreakpoints';
import { CodeField } from '../ui/CodeField';
import { Collapse, Details } from '../ui/Collapse';
import { Select } from '../ui/Select';
import { useSortable } from '../ui/Sortable';
import { Tooltip } from '../ui/Tooltip';
import { can } from '../permissions';
import type { Measure } from './styleFields';
import { ColorControl } from './ColorControl';
import { FiltersControl, ShadowControl } from './EffectControls';
import { FontField } from './FontField';
import { OrderField } from './FlexItemFields';
import {
	BackgroundVideoField,
	GalleryField,
	GradientField,
	ShapeField,
} from './BackgroundFields';
import { LabelWithHelp } from '../ui/InfoTip';
import { fieldGuide } from './fieldGuides';
import { editorConfig } from '../config';
import { ProSlot } from '../proSlots';

 
const warningOf = ( def: PropDef ) => ( def as { warning?: string } ).warning;

export interface FieldProps {
	name: string;
	def: PropDef;
	value: unknown;
	onChange: ( value: unknown ) => void;
	 
	free?: FreeKind;
	 
	onPreview?: ( value: string | undefined ) => void;
	




	onPreviewBox?: ( value: unknown ) => void;
	



	placeholder?: string | Partial< Record< Side, string > >;
}

 
function iconCodeMessage( value: string ): string | null {
	switch ( iconCodeError( value ) ) {
		case 'format':
			return __(
				'Write set:name in lowercase, e.g. lucide:star.',
				'blubiq'
			);
		case 'set':
			return __(
				'Unknown set: use lucide, fa-solid, fa-regular, fa-brands, custom, ic-… (your sets), fapro-… (Font Awesome Pro) or ify-… (Iconify).',
				'blubiq'
			);
		default:
			return null;
	}
}

 
const CUSTOM = '__custom';





function TokenSelect( {
	label,
	hideLabel = false,
	value,
	options,
	free,
	onChange,
}: {
	label: string;
	hideLabel?: boolean;
	value: unknown;
	options: { value: string | number; label: string }[];
	free?: FreeKind;
	onChange: ( value: unknown ) => void;
} ) {
	const known =
		value === undefined ||
		value === '' ||
		options.some( ( o ) => String( o.value ) === String( value ) );
	const [ custom, setCustom ] = useState( ! known && !! free );
	return (
		<>
			<Select
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ label }
				hideLabelFromVision={ hideLabel }
				value={ custom || ! known ? CUSTOM : String( value ?? '' ) }
				options={ [
					{
						value: '',
						label: __( 'Default', 'blubiq' ),
					},
					...options.map( ( o ) => ( {
						value: String( o.value ),
						label: o.label,
					} ) ),
					...( free || ! known
						? [
								{
									value: CUSTOM,
									label: __( 'Custom…', 'blubiq' ),
								},
							]
						: [] ),
				] }
				onChange={ ( next ) => {
					if ( next === CUSTOM ) {
						setCustom( true );
						return;
					}
					setCustom( false );
					const option = options.find(
						( o ) => String( o.value ) === next
					);
					onChange(
						next === '' ? undefined : ( option?.value ?? next )
					);
				} }
			/>
			{ free && ( custom || ! known ) && (
				<DebouncedText
					label={ sprintf(
						/* translators: %s: Field name. */
						__( '%s: custom value', 'blubiq' ),
						label
					) }
					hideLabel
					value={ known ? '' : String( value ) }
					placeholder={ freeValuePlaceholder[ free ] }
					validate={ ( next ) => freeValueError( free, next ) }
					onChange={ ( next ) =>
						onChange( parseFreeValue( free, next ) )
					}
				/>
			) }
		</>
	);
}

function ImageField( { name, def, value, onChange, onPreview }: FieldProps ) {
	
	const decorative = name.startsWith( 'background.' );
	const image = ( value ?? null ) as ImageValue | null;
	
	
	
	const [ preview, setPreview ] = useState< {
		id: number;
		url: string;
	} | null >( null );
	const id = image?.id;
	useEffect( () => {
		if ( ! id || ( preview && preview.id === id ) ) {
			return undefined;
		}
		let active = true;
		void mediaUrl( id ).then(
			( url ) => active && url && setPreview( { id, url } )
		);
		return () => {
			active = false;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps -- Solo quando cambia l'immagine.
	}, [ id ] );

	const pick = async () => {
		const media = await chooseMedia(
			sprintf(
				/* translators: %s: Field name. */
				__( 'Choose: %s', 'blubiq' ),
				def.label
			)
		);
		if ( media ) {
			setPreview( { id: media.id, url: media.url } );
			
			onPreview?.( media.url );
			onChange( { id: media.id } );
		}
	};
	let src: string | null = null;
	if ( image && preview && preview.id === image.id ) {
		src = preview.url;
	} else if ( image?.url && ! image.url.startsWith( 'placeholder:' ) ) {
		src = image.url;
	}

	return (
		<div className="zz-field zz-field--image zz-field--group">
			<span className="zz-field__label">
				<LabelWithHelp label={ def.label } help={ def.help } />
			</span>
			<button type="button" className="zz-field__image" onClick={ pick }>
				{ src ? (
					<img src={ src } alt="" />
				) : (
					<span>
						{ image
							? __(
									'Placeholder image: click to choose one',
									'blubiq'
								)
							: __( 'Choose an image', 'blubiq' ) }
					</span>
				) }
			</button>
			<StockImagesButton
				title={ def.label }
				onPicked={ ( media ) => {
					setPreview( { id: media.id, url: media.url } );
					onPreview?.( media.url );
					onChange( { id: media.id } );
				} }
			/>
			{ image && (
				<>
					{ ! decorative && (
						<DebouncedText
							label={ __( 'Alternative text', 'blubiq' ) }
							help={ __(
								'Empty = the one from the media library.',
								'blubiq'
							) }
							value={ image.alt ?? '' }
							onChange={ ( alt ) =>
								onChange( withAlt( image, alt ) )
							}
						/>
					) }
					{ canSuggestAlt( image, decorative, true ) && (
						
						<ProSlot< {
							field: 'alt';
							imageId: number;
							onPick: ( alt: string ) => void;
						} >
							name="seo.suggest"
							field="alt"
							imageId={ image.id }
							onPick={ ( alt: string ) =>
								onChange( withAlt( image, alt ) )
							}
							fallback={ null }
						/>
					) }
					{ ! def.required && (
						<Button
							variant="link"
							isDestructive
							onClick={ () => onChange( undefined ) }
						>
							{ __( 'Remove image', 'blubiq' ) }
						</Button>
					) }
				</>
			) }
		</div>
	);
}







function LinkField( { def, value, onChange }: FieldProps ) {
	const link = ( value ?? {} ) as LinkValue;
	const [ settings, setSettings ] = useState( false );
	const popups = editorConfig()?.popups ?? [];
	const popup = popupOfLink( link );
	const empty = def.required ? { url: '#' } : undefined;
	const options = [
		link.newTab,
		link.nofollow,
		link.sponsored,
		link.title,
	].filter( Boolean ).length;
	return (
		<div className="zz-field zz-field--group zz-link-field">
			<div className="zz-link-field__head">
				<span className="zz-field__label">
					<LabelWithHelp label={ def.label } help={ def.help } />
				</span>
				<Tooltip text={ __( 'Link settings', 'blubiq' ) }>
					<Button
						size="small"
						className="zz-link-field__settings"
						icon={ <Icon name="settings" size={ 16 } /> }
						aria-label={ __( 'Link settings', 'blubiq' ) }
						isPressed={ options > 0 }
						disabled={ !! popup }
						onClick={ () => setSettings( true ) }
					/>
				</Tooltip>
			</div>
			<DebouncedText
				label={ def.label }
				hideLabel
				placeholder={
					link.postId
						? __( 'Linked to site content', 'blubiq' )
						: __( 'https:// or #anchor', 'blubiq' )
				}
				value={ popup ? '' : linkHref( link ) }
				onChange={ ( href ) =>
					onChange(
						withHref( link.postId ? {} : link, href ) ?? empty
					)
				}
			/>
			{ popups.length > 0 && (
				<div className="zz-link-field__popup">
					<Select
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Open a popup', 'blubiq' ) }
						value={ String( popup ?? '' ) }
						options={ [
							{
								value: '',
								label: __( 'None', 'blubiq' ),
							},
							...popups.map( ( each ) => ( {
								value: String( each.id ),
								label: each.title,
							} ) ),
						] }
						onChange={ ( id ) =>
							onChange(
								id
									? { anchor: popupAnchor( Number( id ) ) }
									: empty
							)
						}
					/>
				</div>
			) }
			{ settings && (
				<LinkModal
					initial={ modalValues( link ) }
					editing={ !! ( link.url || link.postId || link.anchor ) }
					withText={ false }
					onSave={ ( values ) => {
						setSettings( false );
						onChange( fromModal( values ) ?? empty );
					} }
					onRemove={ () => {
						setSettings( false );
						onChange( empty );
					} }
					onClose={ () => setSettings( false ) }
				/>
			) }
		</div>
	);
}

 
function ColorField( { def, value, onChange, free, onPreview }: FieldProps ) {
	
	const level = useEditorStore( ( s ) => s.level );
	return (
		<ColorControl
			label={ def.label }
			help={ def.help }
			value={ value }
			free={
				free === 'color' ||
				can( 'free_values', level ) ||
				( typeof value === 'string' && isColorLiteral( value ) )
			}
			required={ def.required }
			onChange={ onChange }
			onPreview={ onPreview }
		/>
	);
}





function MeasureField( {
	def,
	value,
	onChange,
	onPreview,
	placeholder,
}: FieldProps ) {
	const spec = ( def as { measure?: Measure } ).measure;
	const level = useEditorStore( ( s ) => s.level );
	const tokens = useEditorStore( ( s ) => s.library.tokens?.tokens );
	if ( ! spec ) {
		return null;
	}
	const options = [
		...( spec.tokens
			? Object.keys( tokens?.[ spec.tokens ] ?? {} ).map( ( key ) => ( {
					value: key,
					label: key,
				} ) )
			: [] ),
		
		...variableOptions( tokens?.variables ),
	];
	if ( ! can( 'free_values', level ) ) {
		return options.length ? (
			<TokenSelect
				label={ def.label }
				value={ value }
				options={ options }
				onChange={ onChange }
			/>
		) : null;
	}
	return (
		<UnitSlider
			label={ def.label }
			help={ def.help }
			warning={ warningOf( def ) }
			value={ value }
			onChange={ onChange }
			onPreview={ onPreview }
			units={ spec.units }
			ranges={ spec.ranges }
			tokens={ options }
			custom={ spec.custom }
			placeholder={
				typeof placeholder === 'string' ? placeholder : undefined
			}
		/>
	);
}







function variableOptions(
	variables: Parameters< typeof variablesFor >[ 0 ]
): { value: string; label: string }[] {
	return variablesFor( variables, 'length' ).map( ( each ) => ( {
		value: each.value,
		label: sprintf(
			/* translators: %s: Variable name. */
			__( 'Variable: %s', 'blubiq' ),
			each.label
		),
	} ) );
}

 
function RadiusField( {
	def,
	value,
	onChange,
	onPreviewBox,
	free,
	placeholder,
}: FieldProps ) {
	const level = useEditorStore( ( s ) => s.level );
	const radius = useEditorStore( ( s ) => s.library.tokens?.tokens.radius );
	return (
		<RadiusControl
			label={ def.label }
			help={ def.help }
			value={ value }
			onChange={ onChange }
			onPreview={ onPreviewBox }
			tokens={ Object.keys( radius ?? {} ) }
			free={ !! free || can( 'free_values', level ) }
			placeholder={
				typeof placeholder === 'string' ? placeholder : undefined
			}
		/>
	);
}

 
const SPACE_UNITS: SliderUnit[] = [ 'px', '%', 'em', 'rem', 'vw' ];

function SpaceField( {
	def,
	value,
	onChange,
	onPreview,
	free,
	placeholder,
}: FieldProps ) {
	const level = useEditorStore( ( s ) => s.level );
	const tokens = useEditorStore( ( s ) => s.library.tokens?.tokens );
	const options = Object.keys( tokens?.spacing ?? {} ).map( ( key ) => ( {
		value: key,
		label: key,
	} ) );
	if ( ! can( 'free_values', level ) ) {
		return (
			<TokenSelect
				label={ def.label }
				value={ value }
				options={ options }
				free={ free }
				onChange={ onChange }
			/>
		);
	}
	
	
	return (
		<UnitSlider
			label={ def.label }
			help={ def.help }
			warning={ warningOf( def ) }
			value={ value }
			onChange={ onChange }
			onPreview={ onPreview }
			units={ SPACE_UNITS }
			ranges={ { px: { min: 0, max: 200, step: 1 } } }
			tokens={ [ ...options, ...variableOptions( tokens?.variables ) ] }
			custom
			placeholder={
				typeof placeholder === 'string' ? placeholder : undefined
			}
		/>
	);
}






function BoxField( {
	def,
	value,
	onChange,
	onPreviewBox,
	free,
	placeholder,
}: FieldProps ) {
	const spacing = useEditorStore(
		( s ) => s.library.tokens?.tokens.spacing ?? {}
	);
	
	const variables = useEditorStore(
		( s ) => s.library.tokens?.tokens.variables
	);
	const sides =
		typeof value === 'object' && value !== null
			? ( value as Record< string, string > )
			: null;
	const [ linked, setLinked ] = useState( ! sides );
	const values = Object.fromEntries(
		SIDES.map( ( side ) => [
			side,
			sides ? sides[ side ] : ( value ?? undefined ),
		] )
	) as Record< Side, unknown >;
	 
	const merged = (
		changes: Partial< Record< Side, string | undefined > >
	) => {
		if ( linked ) {
			
			return Object.values( changes )[ 0 ];
		}
		const copy: Record< string, unknown > = { ...values };
		for ( const [ side, next ] of Object.entries( changes ) ) {
			copy[ side ] = next;
		}
		const kept = Object.fromEntries(
			Object.entries( copy ).filter(
				( [ , next ] ) => next !== undefined
			)
		);
		return Object.keys( kept ).length ? kept : undefined;
	};
	return (
		<DimensionsControl
			label={ def.label }
			help={ def.help }
			values={ values }
			defaults={
				typeof placeholder === 'object' ? placeholder : undefined
			}
			tokens={ [
				...Object.keys( spacing ),
				...variablesFor( variables, 'length' ).map(
					( each ) => each.value
				),
			] }
			free={ !! free }
			linked={ linked }
			onLink={ ( next ) => {
				if ( next && sides ) {
					
					onChange( sides.top || undefined );
				}
				setLinked( next );
			} }
			onChange={ ( changes ) => onChange( merged( changes ) ) }
			onPreview={
				onPreviewBox
					? ( changes ) => onPreviewBox( merged( changes ) )
					: undefined
			}
		/>
	);
}





function VisibilityField( { def, value, onChange }: FieldProps ) {
	const bp = useBreakpoints();
	const shown = shownOn( value as Visibility | undefined, bp );
	
	const visible = useVisibleDevices();
	const devices = bp.active
		.filter( ( each ) => visible.includes( each ) )
		.reverse();
	return (
		<div className="zz-field">
			<span className="zz-field__label">
				<LabelWithHelp label={ def.label } help={ def.help } />
			</span>
			<div className="zz-visibility">
				{ devices.map( ( device ) => (
					
					<Tooltip
						key={ device }
						side="top"
						contents
						text={
							shown[ device ]
								? sprintf(
										/* translators: %s: Device, e.g. Tablet. */
										__(
											'Visible on %s: click to hide it',
											'blubiq'
										),
										deviceLabel( device )
									)
								: sprintf(
										/* translators: %s: Device, e.g. Tablet. */
										__(
											'Hidden on %s: click to show it',
											'blubiq'
										),
										deviceLabel( device )
									)
						}
					>
						<button
							type="button"
							role="switch"
							aria-checked={ shown[ device ] }
							className={ `zz-visibility__device${
								shown[ device ] ? ' is-on' : ''
							}` }
							onClick={ () =>
								onChange(
									toggleDevice(
										value as Visibility | undefined,
										device,
										bp
									)
								)
							}
						>
							<Icon name={ deviceIcon( device ) } size={ 15 } />
							{ deviceLabel( device ) }
						</button>
					</Tooltip>
				) ) }
			</div>
		</div>
	);
}

 
function schemeLabel( value: string, fallback: string ): string {
	const labels: Record< string, string > = {
		alt: __( 'Alternative', 'blubiq' ),
		dark: __( 'Dark', 'blubiq' ),
		accent: __( 'Accent', 'blubiq' ),
	};
	return labels[ value ] ?? fallback;
}

 
function SchemeField( { def, value, onChange }: FieldProps ) {
	const tokens = useEditorStore( ( s ) => s.library.tokens?.tokens );
	const current = String( value ?? '' );
	const base = tokens?.colors ?? {};
	return (
		<div className="zz-field">
			<span className="zz-field__label" id="zz-scheme-label">
				{ def.label }
			</span>
			<div
				className="zz-schemes"
				role="radiogroup"
				aria-labelledby="zz-scheme-label"
			>
				{ ( def.options ?? [] ).map( ( option, index, all ) => {
					const key = String( option.value );
					const scheme = key
						? ( tokens?.schemes?.[ key ] ?? {} )
						: {};
					const background =
						scheme.background ?? base.background ?? '#ffffff';
					const text = scheme.text ?? base.text ?? '#14131f';
					const checked = key === current;
					return (
						<button
							key={ key }
							type="button"
							role="radio"
							aria-checked={ checked }
							tabIndex={
								checked ||
								( index === 0 &&
									! all.some(
										( o ) => String( o.value ) === current
									) )
									? 0
									: -1
							}
							className={ `zz-schemes__option${
								checked ? ' is-checked' : ''
							}` }
							onClick={ () => onChange( key || undefined ) }
							onKeyDown={ ( event ) =>
								radioKeyDown(
									event,
									index,
									all.length,
									( next ) =>
										onChange(
											String( all[ next ].value ) ||
												undefined
										)
								)
							}
						>
							<span
								className="zz-schemes__preview"
								style={ { background, color: text } }
								aria-hidden="true"
							>
								<i />
								<i />
							</span>
							{ schemeLabel( key, option.label ) }
						</button>
					);
				} ) }
			</div>
		</div>
	);
}

function MenuField( { def, value, onChange }: FieldProps ) {
	const menus = useEditorStore( ( s ) => s.library.menus );
	const id = ( value as { id?: number } | undefined )?.id;
	return (
		<Select
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			label={ def.label }
			help={
				menus.length
					? undefined
					: __( 'Create a menu in Appearance → Menus.', 'blubiq' )
			}
			value={ id ? String( id ) : '' }
			options={ [
				{
					value: '',
					label: __( '— Choose a menu —', 'blubiq' ),
				},
				...menus.map( ( m ) => ( {
					value: String( m.id ),
					label: m.name,
				} ) ),
			] }
			onChange={ ( next ) =>
				onChange( next ? { id: Number( next ) } : undefined )
			}
		/>
	);
}













export function itemGroups(
	fields: Record< string, PropDef >
): [ string, [ string, PropDef ][] ][] {
	const groups = new Map< string, [ string, PropDef ][] >();
	for ( const entry of Object.entries( fields ) ) {
		const title = entry[ 1 ].group;
		if ( title ) {
			groups.set( title, [ ...( groups.get( title ) ?? [] ), entry ] );
		}
	}
	return Array.from( groups.entries() );
}

function RepeaterField( { def, value, onChange }: FieldProps ) {
	const saved = Array.isArray( value )
		? ( value as Record< string, unknown >[] )
		: [];
	
	const [ moved, setMoved ] = useState< {
		from: unknown;
		items: Record< string, unknown >[];
	} | null >( null );
	const items = moved && moved.from === value ? moved.items : saved;
	const [ open, setOpen ] = useState< number | null >( null );
	const hintId = useId();
	const fields = def.fields ?? {};
	const max = def.maxItems ?? Infinity;
	const min = def.minItems ?? 0;

	const update = ( index: number, key: string, next: unknown ) => {
		const copy = items.map( ( item ) => ( { ...item } ) );
		if ( next === undefined || next === '' ) {
			delete copy[ index ][ key ];
		} else {
			copy[ index ][ key ] = next;
		}
		onChange( copy );
	};
	const itemField = (
		index: number,
		item: Record< string, unknown >,
		key: string,
		fieldDef: PropDef
	) => (
		<Field
			key={ key }
			name={ key }
			def={ fieldDef }
			value={ item[ key ] ?? fieldDef.default }
			onChange={ ( next ) => update( index, key, next ) }
		/>
	);
	const sort = useSortable( items.length, ( from, to ) => {
		const copy = [ ...items ];
		const [ item ] = copy.splice( from, 1 );
		copy.splice( to, 0, item );
		setMoved( { from: value, items: copy } );
		onChange( copy );
		
		if ( open !== null ) {
			const order = items.map( ( _, i ) => i );
			order.splice( to, 0, order.splice( from, 1 )[ 0 ] );
			setOpen( order.indexOf( open ) );
		}
	} );
	const titleOf = ( item: Record< string, unknown >, index: number ) =>
		
		String( ( def.itemLabel && item[ def.itemLabel ] ) || '' )
			.replace( /<[^>]+>/g, '' )
			.replace( /&nbsp;/g, ' ' )
			.trim() ||
		/* translators: %d: Item number. */
		sprintf( __( 'Item %d', 'blubiq' ), index + 1 );

	return (
		<div className="zz-field zz-field--repeater">
			<span className="zz-field__label">
				<LabelWithHelp label={ def.label } help={ def.help } />
			</span>
			<span id={ hintId } hidden>
				{ sort.hint }
			</span>
			<div
				className="zz-repeater"
				ref={ ( el ) => {
					sort.list.current = el;
				} }
			>
				{ items.map( ( item, index ) => {
					const row = sort.item( index );
					return (
						<div
							key={ index }
							{ ...row }
							className={ `zz-repeater__item ${ row.className }` }
						>
							<div
								className="zz-repeater__head zz-sortable__handle"
								{ ...sort.handle( index ) }
							>
								<span
									className="zz-repeater__grip"
									aria-hidden="true"
								>
									<Icon name="grip" size={ 16 } />
								</span>
								<button
									type="button"
									className="zz-repeater__toggle"
									aria-expanded={ open === index }
									aria-describedby={ hintId }
									onClick={ () =>
										setOpen( open === index ? null : index )
									}
								>
									{ titleOf( item, index ) }
								</button>
								<Tooltip
									text={ __( 'Delete', 'blubiq' ) }
									side="top"
								>
									<Button
										size="small"
										className="zz-repeater__delete"
										data-zz-no-sort
										icon={
											<Icon name="trash" size={ 15 } />
										}
										isDestructive
										aria-label={ __( 'Delete', 'blubiq' ) }
										disabled={ items.length <= min }
										onClick={ () => {
											onChange(
												items.filter(
													( _, i ) => i !== index
												)
											);
											setOpen( null );
										} }
									/>
								</Tooltip>
							</div>
							<Collapse open={ open === index }>
								<div className="zz-repeater__body zz-stagger">
									{ Object.entries( fields )
										.filter(
											( [ , itemDef ] ) => ! itemDef.group
										)
										.map( ( [ key, fieldDef ] ) =>
											itemField(
												index,
												item,
												key,
												fieldDef
											)
										) }
									{   }
									{ itemGroups( fields ).map(
										( [ group, grouped ] ) => (
											<Details
												key={ group }
												className="zz-style__group zz-inspector__group"
												summaryClassName="zz-style__title"
												defaultOpen={ false }
												summary={
													<span className="zz-style__title-text">
														{ group }
													</span>
												}
											>
												<div className="zz-style__fields zz-stagger">
													{ grouped.map(
														( [ key, fieldDef ] ) =>
															itemField(
																index,
																item,
																key,
																fieldDef
															)
													) }
												</div>
											</Details>
										)
									) }
								</div>
							</Collapse>
						</div>
					);
				} ) }
			</div>
			<Button
				variant="secondary"
				className="zz-repeater__add"
				icon={ <Icon name="plus" size={ 16 } /> }
				disabled={ items.length >= max }
				onClick={ () => {
					const fresh: Record< string, unknown > = {};
					for ( const [ key, fieldDef ] of Object.entries(
						fields
					) ) {
						if ( fieldDef.required && fieldDef.type === 'text' ) {
							fresh[ key ] = fieldDef.label;
						}
					}
					onChange( [ ...items, fresh ] );
					setOpen( items.length );
				} }
			>
				{ __( 'Add', 'blubiq' ) }
			</Button>
		</div>
	);
}









function DurationField( { def, value, onChange }: FieldProps ) {
	return (
		<DebouncedText
			label={ def.label }
			help={ def.help }
			placeholder={ __( 'e.g. 1:30', 'blubiq' ) }
			value={ typeof value === 'number' ? formatDuration( value ) : '' }
			validate={ ( next ) =>
				next.trim() === '' || parseDuration( next ) !== null
					? null
					: __(
							'Write seconds (45), minutes and seconds (1:30) or hours, minutes and seconds (1:02:03).',
							'blubiq'
						)
			}
			onChange={ ( next ) => {
				const seconds = parseDuration( next );
				onChange( seconds ? seconds : undefined );
			} }
		/>
	);
}










function VideoFileField( { def, value, onChange }: FieldProps ) {
	const file = ( value ?? null ) as { id?: number; url?: string } | null;
	const [ name, setName ] = useState( '' );
	const id = file?.id;
	useEffect( () => {
		if ( ! id ) {
			setName( '' );
			return undefined;
		}
		let active = true;
		void mediaUrl( id ).then(
			( url ) => active && url && setName( url.split( '/' ).pop() ?? '' )
		);
		return () => {
			active = false;
		};
	}, [ id ] );
	const pick = async () => {
		const media = await chooseMedia(
			__( 'Choose the video', 'blubiq' ),
			'video'
		);
		if ( media ) {
			setName( media.url.split( '/' ).pop() ?? '' );
			onChange( { id: media.id } );
		}
	};
	return (
		<div className="zz-field zz-field--image zz-field--group">
			<span className="zz-field__label">
				<LabelWithHelp label={ def.label } help={ def.help } />
			</span>
			{   }
			<button
				type="button"
				className="zz-field__image zz-field__video"
				onClick={ () => void pick() }
			>
				<span className="zz-field__video-icon" aria-hidden="true">
					<Icon name="bg-video" size={ 20 } />
				</span>
				<span className="zz-field__video-name">
					{ file
						? name || __( 'Video chosen', 'blubiq' )
						: __( 'Choose a video', 'blubiq' ) }
				</span>
				{ file && (
					<span className="zz-field__video-hint">
						{ __( 'Click to change it', 'blubiq' ) }
					</span>
				) }
			</button>
			{ file && (
				<Button
					variant="link"
					isDestructive
					onClick={ () => onChange( undefined ) }
				>
					{ _x(
						'Remove the video',
						'background and field, remove',
						'blubiq'
					) }
				</Button>
			) }
		</div>
	);
}

export function Field( props: FieldProps ) {
	const { def, value, onChange } = props;
	switch ( def.type ) {
		case 'text':
			return (
				<DebouncedText
					rich={ def.inline }
					inline={ def.inline }
					attributes
					label={ def.label }
					help={ def.help }
					value={ String( value ?? '' ) }
					onChange={ ( next ) =>
						onChange( next || ( def.required ? next : undefined ) )
					}
				/>
			);
		case 'icon':
			return (
				<IconField
					label={ def.label }
					value={ String( value ?? '' ) }
					required={ def.required }
					onChange={ onChange }
					codeInput={
						<DebouncedText
							code
							label={ __( 'Icon code', 'blubiq' ) }
							placeholder="lucide:star"
							help={ __(
								'If you know it: set:name, e.g. lucide:arrow-right, fa-brands:instagram or custom:logo.',
								'blubiq'
							) }
							validate={ iconCodeMessage }
							value={ String( value ?? '' ) }
							onChange={ ( next ) =>
								onChange(
									next || ( def.required ? next : undefined )
								)
							}
						/>
					}
				/>
			);
		case 'textarea':
			if ( def.inline ) {
				
				return (
					<DebouncedText
						rich
						inline
						breaks
						label={ def.label }
						help={ def.help }
						value={ plainToInline( String( value ?? '' ) ) }
						onChange={ ( next ) =>
							onChange(
								next || ( def.required ? next : undefined )
							)
						}
					/>
				);
			}
		
		case 'richtext':
			return (
				<DebouncedText
					multiline
					rich={ def.type === 'richtext' }
					attributes
					label={ def.label }
					help={
						def.help ??
						( def.type === 'richtext'
							? __(
									'You can also type directly on the page.',
									'blubiq'
								)
							: undefined )
					}
					value={ String( value ?? '' ) }
					onChange={ ( next ) =>
						onChange( next || ( def.required ? next : undefined ) )
					}
				/>
			);
		case 'code':
			
			return (
				<CodeField
					label={ def.label }
					info={ def.help }
					language={ def.language ?? 'html' }
					value={ String( value ?? '' ) }
					debounce={ 600 }
					onChange={ ( next ) =>
						onChange( next || ( def.required ? next : undefined ) )
					}
				/>
			);
		case 'number':
			
			if ( def.units?.length ) {
				return (
					<UnitSlider
						label={ def.label }
						help={ def.help }
						warning={ warningOf( def ) }
						value={
							typeof value === 'number' ? `${ value }px` : value
						}
						onChange={ onChange }
						onPreview={ props.onPreview }
						units={ def.units }
						ranges={
							def.min !== undefined && def.max !== undefined
								? {
										px: {
											min: def.min,
											max: def.max,
											step: def.step ?? 1,
										},
									}
								: undefined
						}
					/>
				);
			}
			
			if (
				def.min !== undefined &&
				def.max !== undefined &&
				def.max - def.min <= 5000
			) {
				return (
					<UnitSlider
						label={ def.label }
						help={ def.help }
						warning={ warningOf( def ) }
						value={ value }
						onChange={ onChange }
						onPreview={ props.onPreview }
						units={ [ 'none' ] }
						ranges={ {
							none: {
								min: def.min,
								max: def.max,
								step: def.step ?? 1,
							},
						} }
					/>
				);
			}
			return (
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					type="number"
					label={ def.label }
					min={ def.min }
					max={ def.max }
					step={ def.step ?? 1 }
					value={ value === undefined ? '' : String( value ) }
					onChange={ ( next ) =>
						onChange( next === '' ? undefined : Number( next ) )
					}
				/>
			);
		case 'toggle':
			return (
				<ToggleControl
					__nextHasNoMarginBottom
					label={ def.label }
					help={ def.help }
					warning={ warningOf( def ) }
					
					checked={
						value === undefined ? def.default === true : !! value
					}
					onChange={ ( next ) => {
						
						if ( def.default === true ) {
							onChange( next ? undefined : false );
							return;
						}
						
						onChange(
							next ||
								( ( def as { keepFalse?: boolean } ).keepFalse
									? false
									: undefined )
						);
					} }
				/>
			);
		case 'order':
			return (
				<OrderField
					label={ def.label }
					help={ def.help }
					value={ value }
					onChange={ onChange }
				/>
			);
		case 'length':
			return (
				<DebouncedText
					label={ def.label }
					help={ def.help }
					value={
						typeof value === 'string' || typeof value === 'number'
							? String( value )
							: ''
					}
					placeholder={
						freeValuePlaceholder[ props.free ?? 'length' ]
					}
					validate={ ( next ) =>
						freeValueError( props.free ?? 'length', next )
					}
					onChange={ ( next ) =>
						onChange(
							parseFreeValue( props.free ?? 'length', next )
						)
					}
				/>
			);
		case 'select': {
			if ( props.name === 'scheme' ) {
				return <SchemeField { ...props } />;
			}
			
			const icons =
				( def as { icons?: Record< string, string > } ).icons ??
				alignIcons( props.name, def.options );
			if ( icons ) {
				
				return (
					<Choice
						label={ def.label }
						help={ def.help }
						variant="icons"
						options={ ( def.options ?? [] ).map( ( o ) => ( {
							value: String( o.value ),
							label: o.label,
							icon: icons[ String( o.value ) ],
						} ) ) }
						value={ String( value ?? '' ) }
						onChange={ ( next ) =>
							onChange( next === '' ? undefined : next )
						}
					/>
				);
			}
			const variant = props.free
				? null
				: choiceVariant( def.options ?? [] );
			if ( variant ) {
				return (
					<Choice
						label={ def.label }
						help={ def.help }
						warning={ warningOf( def ) }
						guide={ fieldGuide( def.guide, def.label ) }
						variant={ variant }
						code={ props.name === 'tag' }
						allowUnset={ ! def.required }
						options={ ( def.options ?? [] ).map( ( o ) => ( {
							value: String( o.value ),
							label: o.label,
						} ) ) }
						value={ String( value ?? '' ) }
						onChange={ ( next ) => {
							const option = def.options?.find(
								( o ) => String( o.value ) === next
							);
							onChange(
								next === ''
									? undefined
									: ( option?.value ?? next )
							);
						} }
					/>
				);
			}
			if ( props.free ) {
				return (
					<TokenSelect
						label={ def.label }
						value={ value }
						options={ def.options ?? [] }
						free={ props.free }
						onChange={ onChange }
					/>
				);
			}
			return (
				<Select
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ def.label }
					help={ def.help }
					warning={ warningOf( def ) }
					guide={ fieldGuide( def.guide, def.label ) }
					value={ String( value ?? '' ) }
					options={ [
						
						...( value === undefined &&
						! ( def.options ?? [] ).some( ( o ) => o.value === '' )
							? [
									{
										value: '',
										label: __( 'Default', 'blubiq' ),
									},
								]
							: [] ),
						...( def.options ?? [] ).map( ( o ) => ( {
							value: String( o.value ),
							label: o.label,
							group: o.group,
						} ) ),
					] }
					onChange={ ( next ) => {
						const option = def.options?.find(
							( o ) => String( o.value ) === next
						);
						onChange(
							next === '' ? undefined : ( option?.value ?? next )
						);
					} }
				/>
			);
		}
		case 'color':
			return <ColorField { ...props } />;
		case 'space':
			return <SpaceField { ...props } />;
		case 'image':
			return <ImageField { ...props } />;
		case 'videoFile':
			return <VideoFileField { ...props } />;
		case 'duration':
			return <DurationField { ...props } />;
		case 'link':
			return <LinkField { ...props } />;
		case 'menu':
			return <MenuField { ...props } />;
		case 'query':
			return <QueryField { ...props } />;
		case 'loop':
			return <LoopField { ...props } />;
		case 'loopTarget':
			return <LoopTargetField { ...props } />;
		case 'product':
			return <ProductField { ...props } />;
		case 'bqvideo':
			return <BqVideoField { ...props } />;
		case 'repeater':
			return <RepeaterField { ...props } />;
		case 'box':
			return <BoxField { ...props } />;
		case 'measure':
			return <MeasureField { ...props } />;
		case 'radius':
			return <RadiusField { ...props } />;
		case 'font':
			return <FontField { ...props } />;
		case 'gradient':
			return <GradientField { ...props } />;
		case 'bgVideo':
			return <BackgroundVideoField { ...props } />;
		case 'shape':
			return <ShapeField { ...props } />;
		case 'gallery':
			return <GalleryField { ...props } />;
		case 'slider':
			return (
				<UnitSlider
					label={ def.label }
					help={ def.help }
					value={ value }
					onChange={ onChange }
					onPreview={ props.onPreview }
				/>
			);
		case 'visibility':
			return <VisibilityField { ...props } />;
		
		
		
		case 'interactions':
			return (
				<ProSlot< FieldProps >
					{ ...props }
					name="field.interactions"
					fallback={ null }
				/>
			);
		
		case 'shadow':
			return (
				<ShadowControl
					label={ def.label }
					help={ def.help }
					value={ value }
					tokens={ def.options ?? [] }
					free={ props.free === 'shadow' }
					onChange={ onChange }
				/>
			);
		case 'filters':
			return (
				<FiltersControl
					label={ def.label }
					help={ def.help }
					value={ value }
					onChange={ onChange }
				/>
			);
		default:
			return null;
	}
}

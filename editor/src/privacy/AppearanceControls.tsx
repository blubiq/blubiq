






import { useId, useState } from 'react';
import { Button, Dropdown, RangeControl } from '@wordpress/components';
import { __, sprintf, _x } from '../i18n';
import {
	colorChoices,
	colorName,
	type ColorRole,
} from '../design/colorChoices';
import { SliderMark, useSlider } from '../ui/motion';
import { ColorDots, ColorFree } from '../ui/ColorPickerParts';
import {
	cornerValue,
	hexOf,
	radiusCss,
	resolveColor,
	sitePalette,
	tokenKey,
	tokenValue,
} from './appearance';
import { FieldBox, fieldId } from './forms';
import { PIcon } from './icons';
import type { ColorValue, Radius } from './types';
import './appearance.css';










export function PvSwitch< T extends string >( {
	items,
	value,
	onChange,
	label,
}: {
	items: Array< [ T, string, string? ] >;
	value: T;
	onChange: ( value: T ) => void;
	label: string;
} ) {
	const [ ref, box ] = useSlider< HTMLDivElement >( [
		value,
		items.map( ( [ key, text ] ) => key + text ).join(),
	] );
	return (
		<div
			ref={ ref }
			className="zz-pv-switch"
			role="group"
			aria-label={ label }
		>
			<SliderMark box={ box } />
			{ items.map( ( [ key, text, icon ] ) => (
				<button
					key={ key }
					type="button"
					className="zz-pv-switch__item"
					aria-pressed={ value === key }
					data-active={ value === key ? 'true' : undefined }
					onClick={ () => onChange( key ) }
				>
					{ icon && <PIcon name={ icon } size={ 15 } /> }
					{ text }
				</button>
			) ) }
		</div>
	);
}







export function SiteButton( { href }: { href: string } ) {
	return (
		<Button
			variant="secondary"
			className="zz-pv-site"
			href={ href }
			target="_blank"
			rel="noreferrer"
			icon={ <PIcon name="external" size={ 15 } /> }
			iconPosition="right"
		>
			{ _x(
				'View on the site',
				'appearance controls, link to site',
				'blubiq'
			) }
			<span className="screen-reader-text">
				{ __( '(opens in a new tab)', 'blubiq' ) }
			</span>
		</Button>
	);
}

 
const roleOf = ( path: string ): ColorRole => {
	if ( /border$/i.test( path ) ) {
		return 'border';
	}
	return /(bg|background)$/i.test( path ) ? 'background' : 'text';
};

 
const swatch = ( color: string ) =>
	( { '--zz-pv-swatch': color || 'transparent' } ) as React.CSSProperties;















export function ColorField( {
	label,
	value,
	shown,
	empty,
	path,
	error,
	onChange,
}: {
	label: string;
	value: ColorValue;
	shown: string;
	empty?: string;
	path: string;
	error?: string;
	onChange: ( value: ColorValue ) => void;
} ) {
	const palette = sitePalette();
	const key = tokenKey( value );
	
	const dots = colorChoices(
		{
			colors: Object.fromEntries(
				palette.map( ( item ) => [ item.key, item.color ] )
			),
			labels: {
				colors: Object.fromEntries(
					palette.map( ( item ) => [ item.key, item.label ] )
				),
			},
		},
		null,
		roleOf( path ),
		key ?? undefined
	);
	const token = key ? palette.find( ( color ) => color.key === key ) : null;
	const color = value ? resolveColor( value, palette ) || shown : shown;
	let text = empty ?? __( 'Default', 'blubiq' );
	if ( token ) {
		text = token.label;
	} else if ( key ) {
		text = key;
	} else if ( value ) {
		text = value.toUpperCase();
	}
	return (
		<FieldBox path={ path } error={ error } className="zz-pv-cf">
			<Dropdown
				className="zz-pv-cf__dropdown"
				contentClassName="zz-pv-cf__popover"
				popoverProps={ {
					placement: 'left-start',
					offset: 10,
					shift: true,
				} }
				renderToggle={ ( { isOpen, onToggle } ) => (
					<button
						type="button"
						className={ `zz-pv-cf__toggle${ value ? '' : ' is-empty' }` }
						aria-expanded={ isOpen }
						aria-describedby={
							error ? fieldId( path ) + '__error' : undefined
						}
						onClick={ onToggle }
					>
						<span
							className="zz-pv-cf__swatch"
							style={ swatch( color ) }
							aria-hidden="true"
						/>
						<span className="zz-pv-cf__text">
							<span className="zz-pv-cf__label">{ label }</span>
							<span className="zz-pv-cf__value">{ text }</span>
						</span>
					</button>
				) }
				renderContent={ ( { onClose } ) => (
					<div className="zz-pv-cf__panel">
						<div className="zz-pv-cf__top">
							<strong>{ label }</strong>
							<Button
								variant="tertiary"
								size="small"
								disabled={ ! value }
								onClick={ () => {
									onChange( '' );
									onClose();
								} }
							>
								{ __( 'Default', 'blubiq' ) }
							</Button>
						</div>
						{ palette.length > 0 && (
							<>
								<p className="zz-pv-cf__head">
									{ __( 'Site colors', 'blubiq' ) }
								</p>
								{   }
								<ColorDots
									colors={ dots.map( ( item ) => ( {
										key: item.key,
										color: item.color,
										label: [
											item.label,
											...item.same.map( colorName ),
											item.color,
										].join( ' · ' ),
									} ) ) }
									selected={ ( dotKey ) => {
										const item = dots.find(
											( dot ) => dot.key === dotKey
										);
										return (
											!! key &&
											!! item &&
											( key === item.key ||
												item.same.includes( key ) )
										);
									} }
									onPick={ ( dotKey ) => {
										onChange( tokenValue( dotKey ) );
										onClose();
									} }
								/>
							</>
						) }
						<ColorFree
							color={
								( value && ! key ? value : '' ) ||
								hexOf( color, palette ) ||
								'#ffffff'
							}
							enableAlpha
							headClass="zz-pv-cf__head"
							onChange={ onChange }
						/>
					</div>
				) }
			/>
			{ value && (
				<Button
					size="small"
					className="zz-pv-cf__clear"
					icon={ <PIcon name="x" size={ 14 } /> }
					label={ sprintf(
						/* translators: %s: Color field name, e.g. Background. */
						__( '%s: back to default', 'blubiq' ),
						label
					) }
					onClick={ () => onChange( '' ) }
				/>
			) }
		</FieldBox>
	);
}

 
const cornerLabels = (): string[] => [
	__( 'Top left', 'blubiq' ),
	__( 'Top right', 'blubiq' ),
	__( 'Bottom right', 'blubiq' ),
	__( 'Bottom left', 'blubiq' ),
];














export function CornersField( {
	label,
	help,
	value,
	fallback,
	max = 48,
	reset,
	onChange,
}: {
	label: string;
	help?: string;
	value: Radius;
	fallback: Radius;
	max?: number;
	reset: string;
	onChange: ( value: Radius ) => void;
} ) {
	const id = useId();
	const set = value.length === 4;
	const [ linked, setLinked ] = useState(
		! set || value.every( ( px ) => px === value[ 0 ] )
	);
	
	const [ typing, setTyping ] = useState< Record< number, string > >( {} );
	const current = set ? value : fallback;
	const labels = cornerLabels();

	const change = ( index: number, px: number ) => {
		const base = [ ...current ];
		onChange(
			linked
				? base.map( () => px )
				: base.map( ( each, i ) => ( i === index ? px : each ) )
		);
	};
	const box = ( index: number, name: string ) => (
		<input
			type="number"
			className="zz-pv-corners__input"
			min={ 0 }
			max={ 999 }
			step={ 1 }
			aria-label={ name }
			placeholder={ String( fallback[ index ] ?? 0 ) }
			value={ typing[ index ] ?? ( set ? String( value[ index ] ) : '' ) }
			onChange={ ( event ) => {
				const text = event.target.value;
				setTyping( { ...typing, [ index ]: text } );
				const px = cornerValue( text );
				if ( px !== null ) {
					change( index, px );
				}
			} }
			onBlur={ () => setTyping( {} ) }
		/>
	);

	return (
		<div
			className="zz-field zz-pv-corners"
			role="group"
			aria-labelledby={ `${ id }-label` }
		>
			<div className="zz-pv-corners__head">
				<span className="zz-field__label" id={ `${ id }-label` }>
					{ label }
				</span>
				{   }
				{ set && (
					<Button
						variant="secondary"
						className="zz-pv-corners__reset zz-view-in"
						onClick={ () => onChange( [] ) }
					>
						{ reset }
					</Button>
				) }
				<Button
					size="small"
					className="zz-pv-corners__lock"
					icon={
						<PIcon
							name={ linked ? 'lock' : 'unlock' }
							size={ 13 }
						/>
					}
					isPressed={ linked }
					label={
						linked
							? __(
									'Equal corners: click to set them one by one',
									'blubiq'
								)
							: __(
									'Different corners: click to make them equal',
									'blubiq'
								)
					}
					showTooltip
					onClick={ () => {
						const next = ! linked;
						setLinked( next );
						
						if ( next && set ) {
							onChange( value.map( () => value[ 0 ] ) );
						}
					} }
				/>
			</div>
			<div className="zz-pv-corners__body">
				<span
					className="zz-pv-corners__shape"
					style={ { borderRadius: radiusCss( current ) } }
					aria-hidden="true"
				/>
				{ linked ? (
					<div className="zz-pv-corners__one">
						<RangeControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ label }
							hideLabelFromVision
							min={ 0 }
							max={ max }
							step={ 1 }
							value={ Math.min( current[ 0 ] ?? 0, max ) }
							withInputField={ false }
							onChange={ ( px ) =>
								px !== undefined && change( 0, px )
							}
						/>
						<span className="zz-pv-corners__unit">
							{ box( 0, label ) }
							<span>px</span>
						</span>
					</div>
				) : (
					<div className="zz-pv-corners__four">
						{   }
						{ [ 0, 1, 3, 2 ].map( ( index ) => (
							<span
								key={ index }
								className="zz-pv-corners__corner"
								title={ labels[ index ] }
							>
								<span
									className={ `zz-pv-corners__glyph is-${ index }` }
									aria-hidden="true"
								/>
								{ box( index, labels[ index ] ) }
								<span>px</span>
							</span>
						) ) }
					</div>
				) }
			</div>
			{ help && <p className="zz-field__help">{ help }</p> }
		</div>
	);
}

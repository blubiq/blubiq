






import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../ui/Button';
import { RangeControl } from '../ui/RangeControl';
import { __, sprintf, _x } from '../i18n';
import { Icon } from '../ui/Icon';
import { DebouncedText } from './DebouncedText';
import { isLength } from './freeValues';
import {
	convert,
	DEFAULT_RANGES,
	isNumberUnit,
	type NumberUnit,
	NUMBER_UNITS,
	parseNumber,
	parseSlider,
	placeholderFor,
	SLIDER_RANGES,
	type SliderRange,
	type SliderUnit,
	sliderValue,
	type Unit,
	unitOf,
	withUnit,
} from './units';
import { Select } from '../ui/Select';
import { Tooltip } from '../ui/Tooltip';
import {
	DeviceMarkContext,
	LabelWithHelp,
	useDeviceMark,
	useHelpTip,
} from '../ui/InfoTip';
import { FluidMark, useStoredPerDevice } from '../components/DeviceMark';
import { useBreakpoints } from '../document/useBreakpoints';
import { ClampEditor } from './ClampEditor';
import { parseClamp } from './clamp';

export const SIDES = [ 'top', 'right', 'bottom', 'left' ] as const;
export type Side = ( typeof SIDES )[ number ];
export type SideChanges = Partial< Record< Side, string | undefined > >;

 
type BoxUnit = Unit | 'clamp';

const unitLabel = ( unit: BoxUnit ): string => {
	if ( unit === 'clamp' ) {
		return __( 'fluid', 'blubiq' );
	}
	if ( unit === 'token' ) {
		return __( 'site', 'blubiq' );
	}
	return unit === 'custom' ? __( 'free', 'blubiq' ) : unit;
};

 
function UnitSelect( {
	units,
	value,
	onChange,
}: {
	units: BoxUnit[];
	value: BoxUnit;
	onChange: ( unit: BoxUnit ) => void;
} ) {
	if ( units.length < 2 ) {
		return null;
	}
	return (
		<Select
			compact
			search="off"
			className="zz-unit"
			aria-label={ __( 'Unit of measure', 'blubiq' ) }
			value={ value }
			options={ units.map( ( unit ) => ( {
				value: unit,
				label: unitLabel( unit ),
				
				...( unit === 'clamp'
					? {
							badge: __( 'What’s new', 'blubiq' ),
							badgeTone: 'new' as const,
						}
					: {} ),
			} ) ) }
			onChange={ ( next ) => onChange( next as BoxUnit ) }
		/>
	);
}







export function DimensionsControl( {
	label,
	values,
	defaults = {},
	tokens,
	free,
	linked,
	onLink,
	onChange,
	onPreview,
	labels: names,
	units: only,
	help,
}: {
	label: string;
	 
	labels?: Record< Side, string >;
	 
	units?: NumberUnit[];
	 
	help?: string;
	values: Partial< Record< Side, unknown > >;
	 
	defaults?: Partial< Record< Side, string > >;
	 
	tokens: string[];
	 
	free: boolean;
	 
	linked?: boolean;
	onLink?: ( linked: boolean ) => void;
	onChange: ( changes: SideChanges ) => void;
	 
	onPreview?: ( changes: SideChanges ) => void;
} ) {
	const id = useId();
	const tip = useHelpTip();
	
	const responsive = useDeviceMark() !== null;
	const perDevice = useStoredPerDevice();
	const bpMode = useBreakpoints().mode;
	const fluid = free && ! only && responsive && bpMode === 'fluid';
	let units: BoxUnit[] = [ 'token' ];
	if ( only ) {
		units = [ ...only ];
	} else if ( free ) {
		units = [
			...( fluid ? ( [ 'clamp' ] as const ) : [] ),
			...NUMBER_UNITS,
			'custom',
			...( tokens.length ? ( [ 'token' ] as const ) : [] ),
		];
	}
	const [ unit, setUnit ] = useState< BoxUnit >( () => {
		const all = SIDES.map( ( side ) => values[ side ] );
		if ( fluid && all.some( ( value ) => parseClamp( value ) ) ) {
			return 'clamp';
		}
		const found = unitOf( all, tokens );
		if ( found ) {
			return found;
		}
		return fluid && ! perDevice ? 'clamp' : units[ 0 ];
	} );
	const labels: Record< Side, string > = names ?? {
		top: __( 'Above', 'blubiq' ),
		right: _x( 'Right', 'noun, position label', 'blubiq' ),
		bottom: __( 'Below', 'blubiq' ),
		left: _x( 'Left', 'noun, position label', 'blubiq' ),
	};

	const chainLabel = names
		? __( 'Same value on all corners', 'blubiq' )
		: __( 'Same value on all sides', 'blubiq' );

	const changeUnit = ( next: BoxUnit ) => {
		setUnit( next );
		
		if ( next === 'clamp' || unit === 'clamp' ) {
			return;
		}
		const changes: SideChanges = {};
		for ( const side of SIDES ) {
			if ( values[ side ] !== undefined ) {
				const converted = convert( values[ side ], next, tokens );
				if ( converted !== values[ side ] ) {
					changes[ side ] = converted;
				}
			}
		}
		if ( Object.keys( changes ).length ) {
			onChange( changes );
		}
	};

	const fluidSides =
		( linked ?? true ) ? (
			<ClampEditor
				label={ label }
				value={ values.top }
				units={ NUMBER_UNITS.filter( ( each ) => each !== '%' ) }
				onChange={ ( next ) => {
					const all: SideChanges = {};
					for ( const side of SIDES ) {
						all[ side ] = next || undefined;
					}
					onChange( all );
				} }
			/>
		) : (
			SIDES.map( ( side ) => (
				<div key={ side } className="zz-field__fluid-side">
					<span className="zz-clamp__side">{ labels[ side ] }</span>
					<ClampEditor
						label={ labels[ side ] }
						value={ values[ side ] }
						units={ NUMBER_UNITS.filter(
							( each ) => each !== '%'
						) }
						onChange={ ( next ) =>
							onChange( { [ side ]: next || undefined } )
						}
					/>
				</div>
			) )
		);

	const field = ( side: Side ) => {
		const current = values[ side ];
		
		const sideChange = ( next: string ): SideChanges =>
			isNumberUnit( unit )
				? { [ side ]: withUnit( next, unit ) || undefined }
				: { [ side ]: next === '' ? undefined : next };
		const common = {
			label: labels[ side ],
			onChange: ( next: string ) => onChange( sideChange( next ) ),
			onPreview: onPreview
				? ( next: string ) => onPreview( sideChange( next ) )
				: undefined,
		};
		if ( isNumberUnit( unit ) ) {
			const parsed = parseNumber( current );
			const same = parsed?.unit === unit;
			return (
				<DebouncedText
					key={ `${ side }-${ unit }` }
					{ ...common }
					type="number"
					step="any"
					value={ same ? String( parsed.amount ) : '' }
					
					
					placeholder={
						current !== undefined && ! same
							? String( current )
							: placeholderFor( defaults[ side ], unit )
					}
				/>
			);
		}
		return (
			<DebouncedText
				key={ `${ side }-${ unit }` }
				{ ...common }
				value={ typeof current === 'string' ? current : '' }
				list={ unit === 'token' ? `${ id }-tokens` : undefined }
				placeholder={ defaults[ side ] ?? '–' }
				validate={ ( next ) => {
					if ( next === '' ) {
						return null;
					}
					const ok =
						unit === 'token'
							? tokens.includes( next )
							: isLength( next );
					return ok ? null : __( 'Not valid', 'blubiq' );
				} }
			/>
		);
	};

	
	const sitesNote =
		unit === 'token'
			? sprintf(
					/* translators: %s: Design system values, e.g. "s, m, l". */
					__( 'Site values: %s.', 'blubiq' ),
					tokens.join( ', ' )
				)
			: '';
	const info = tip ? [ sitesNote, help ].filter( Boolean ).join( ' ' ) : '';
	return (
		<div className="zz-field zz-field--box">
			<div className="zz-field__row">
				<span className="zz-field__label" id={ `${ id }-label` }>
					{ unit === 'clamp' ? (
						<DeviceMarkContext.Provider
							value={
								<FluidMark
									onClick={ () =>
										changeUnit(
											units.find(
												( each ) => each !== 'clamp'
											) ?? 'px'
										)
									}
								/>
							}
						>
							<LabelWithHelp label={ label } help={ info } />
						</DeviceMarkContext.Provider>
					) : (
						<LabelWithHelp label={ label } help={ info } />
					) }
				</span>
				<span className="zz-field__tools">
					<UnitSelect
						units={ units }
						value={ unit }
						onChange={ changeUnit }
					/>
					{ onLink && (
						<Tooltip text={ chainLabel } side="top">
							<Button
								size="small"
								icon={
									<Icon name={ linked ? 'link' : 'unlink' } />
								}
								isPressed={ linked }
								aria-label={ chainLabel }
								onClick={ () => onLink( ! linked ) }
							/>
						</Tooltip>
					) }
				</span>
			</div>
			{ unit === 'clamp' ? (
				<div className="zz-field__fluid">{ fluidSides }</div>
			) : (
				<div
					className="zz-field__sides"
					role="group"
					aria-labelledby={ `${ id }-label` }
				>
					{ SIDES.map( field ) }
				</div>
			) }
			{ unit === 'token' && (
				<datalist id={ `${ id }-tokens` }>
					{ tokens.map( ( token ) => (
						<option key={ token } value={ token } />
					) ) }
				</datalist>
			) }
			{ ! tip && sitesNote && (
				<p className="zz-field__help">{ sitesNote }</p>
			) }
			{ ! tip && help && <p className="zz-field__help">{ help }</p> }
		</div>
	);
}

export const CORNERS = [
	'topLeft',
	'topRight',
	'bottomRight',
	'bottomLeft',
] as const;
export type Corner = ( typeof CORNERS )[ number ];
 
export type RadiusValue = string | Partial< Record< Corner, string > >;

 
const CORNER_OF: Record< Side, Corner > = {
	top: 'topLeft',
	right: 'topRight',
	bottom: 'bottomRight',
	left: 'bottomLeft',
};








export function radiusCorners(
	value: unknown
): Partial< Record< Corner, string > > | null {
	if ( typeof value === 'object' && value !== null ) {
		return value as Partial< Record< Corner, string > >;
	}
	if ( typeof value === 'string' ) {
		const parts = value.trim().split( /\s+/ );
		if ( parts.length === 4 ) {
			return Object.fromEntries(
				CORNERS.map( ( corner, i ) => [ corner, parts[ i ] ] )
			) as Record< Corner, string >;
		}
	}
	return null;
}

















export function RadiusControl( {
	label,
	value,
	onChange,
	onPreview,
	tokens = [],
	free = true,
	units,
	placeholder,
	help,
}: {
	label: string;
	value: unknown;
	onChange: ( value: RadiusValue | undefined ) => void;
	 
	onPreview?: ( value: RadiusValue | undefined ) => void;
	tokens?: string[];
	free?: boolean;
	units?: NumberUnit[];
	placeholder?: string;
	help?: string;
} ) {
	const corners = radiusCorners( value );
	const [ linked, setLinked ] = useState(
		! corners ||
			CORNERS.every( ( corner ) => corners[ corner ] === corners.topLeft )
	);
	const values = Object.fromEntries(
		SIDES.map( ( side ) => [
			side,
			corners ? corners[ CORNER_OF[ side ] ] : ( value ?? undefined ),
		] )
	) as Record< Side, unknown >;
	const start = radiusCorners( placeholder );
	const defaults = placeholder
		? ( Object.fromEntries(
				SIDES.map( ( side ) => [
					side,
					start ? start[ CORNER_OF[ side ] ] : placeholder,
				] )
			) as Record< Side, string > )
		: undefined;
	 
	const merged = ( changes: SideChanges ): RadiusValue | undefined => {
		if ( linked ) {
			return Object.values( changes )[ 0 ];
		}
		const copy: Partial< Record< Corner, string > > = {};
		for ( const side of SIDES ) {
			const next = side in changes ? changes[ side ] : values[ side ];
			if ( typeof next === 'string' && next !== '' ) {
				copy[ CORNER_OF[ side ] ] = next;
			}
		}
		return Object.keys( copy ).length ? copy : undefined;
	};
	return (
		<DimensionsControl
			label={ label }
			labels={ {
				top: _x( 'Top left', 'abbreviation: top left', 'blubiq' ),
				right: _x( 'Top right', 'abbreviation: top right', 'blubiq' ),
				bottom: _x(
					'Bottom right',
					'abbreviation: bottom right',
					'blubiq'
				),
				left: _x(
					'Bottom left',
					'abbreviation: bottom left',
					'blubiq'
				),
			} }
			help={ help }
			values={ values }
			defaults={ defaults }
			tokens={ tokens }
			free={ free }
			units={ units }
			linked={ linked }
			onLink={ ( next ) => {
				if ( next && ! linked ) {
					
					onChange(
						( values.top as string | undefined ) || undefined
					);
				}
				setLinked( next );
			} }
			onChange={ ( changes ) => onChange( merged( changes ) ) }
			onPreview={
				onPreview
					? ( changes ) => onPreview( merged( changes ) )
					: undefined
			}
		/>
	);
}

 
const ICON_UNITS: SliderUnit[] = [ 'px', 'em', 'rem', 'vw' ];

type SliderMode = SliderUnit | 'token' | 'custom' | 'clamp';

const modeLabel = ( mode: SliderMode ): string => {
	switch ( mode ) {
		case 'clamp':
			return __( 'fluid', 'blubiq' );
		case 'token':
			return __( 'site', 'blubiq' );
		case 'custom':
			return __( 'free', 'blubiq' );
		case 'none':
			return __( 'number', 'blubiq' );
		default:
			return mode;
	}
};

 
function modeOf(
	value: unknown,
	units: SliderUnit[],
	tokens: { value: string }[],
	custom: boolean,
	fluid = false
): SliderMode | null {
	if ( value === undefined || value === '' ) {
		return null;
	}
	
	if ( fluid && parseClamp( value ) ) {
		return 'clamp';
	}
	if ( tokens.some( ( token ) => token.value === value ) ) {
		return 'token';
	}
	const parsed = parseSlider( value, units );
	if ( parsed ) {
		return parsed.unit;
	}
	return custom ? 'custom' : null;
}










export function UnitSlider( {
	label,
	help,
	warning,
	value,
	onChange,
	onPreview,
	units = ICON_UNITS,
	ranges = SLIDER_RANGES,
	tokens = [],
	custom = false,
	fluidAnywhere = false,
	placeholder,
}: {
	label: string;
	help?: string;
	 
	warning?: string;
	value: unknown;
	onChange: ( value: string | number | undefined ) => void;
	onPreview?: ( value: string | undefined ) => void;
	 
	units?: SliderUnit[];
	 
	ranges?: Partial< Record< SliderUnit, SliderRange > >;
	 
	tokens?: { value: string; label: string }[];
	 
	custom?: boolean;
	 
	fluidAnywhere?: boolean;
	 
	placeholder?: string;
} ) {
	const id = useId();
	const tip = useHelpTip();
	
	
	
	const responsive = useDeviceMark() !== null;
	const perDevice = useStoredPerDevice();
	const bpMode = useBreakpoints().mode;
	const fluid =
		custom && ( responsive || fluidAnywhere ) && bpMode === 'fluid';
	const saved = modeOf( value, units, tokens, custom, fluid );
	const [ mode, setMode ] = useState< SliderMode >(
		
		saved ?? ( fluid && ! perDevice ? 'clamp' : units[ 0 ] )
	);
	const parsed = parseSlider( value, units );
	const [ local, setLocal ] = useState< number | undefined >(
		parsed && parsed.unit === mode ? parsed.amount : undefined
	);
	
	const [ typing, setTyping ] = useState< string | null >( null );
	const timer = useRef< ReturnType< typeof setTimeout > | undefined >(
		undefined
	);
	
	const pending = useRef< string | number | null >( null );
	useEffect( () => {
		if ( pending.current === null ) {
			const next = parseSlider( value, units );
			setLocal( next && next.unit === mode ? next.amount : undefined );
			const nextMode = modeOf( value, units, tokens, custom, fluid );
			if ( nextMode && nextMode !== mode ) {
				setMode( nextMode );
			}
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps -- Solo quando cambia il valore salvato.
	}, [ value ] );
	const commit = () => {
		clearTimeout( timer.current );
		if ( pending.current !== null ) {
			const next = pending.current;
			pending.current = null;
			onChange( next === '' ? undefined : next );
		}
	};
	const commitRef = useRef( commit );
	commitRef.current = commit;
	const preview = ( next: string | number | '' ) =>
		onPreview?.( next === '' ? undefined : String( next ) );
	 
	const change = ( next: number, delay: number ) => {
		if ( mode === 'token' || mode === 'custom' || mode === 'clamp' ) {
			return;
		}
		setLocal( next );
		pending.current = sliderValue( next, mode );
		preview( pending.current );
		clearTimeout( timer.current );
		timer.current = setTimeout( commit, delay );
	};
	 
	const set = ( next: string | number | '' ) => {
		pending.current = next;
		preview( next );
		commit();
	};
	const box = useRef< HTMLDivElement >( null );
	useEffect( () => {
		const el = box.current;
		
		
		const now = () => commitRef.current();
		const soon = () => {
			clearTimeout( timer.current );
			timer.current = setTimeout( now, 400 );
		};
		el?.addEventListener( 'pointerup', now );
		el?.addEventListener( 'focusout', now );
		el?.addEventListener( 'keyup', soon );
		return () => {
			el?.removeEventListener( 'pointerup', now );
			el?.removeEventListener( 'focusout', now );
			el?.removeEventListener( 'keyup', soon );
			
			now();
		};
	}, [] );
	const modes: SliderMode[] = [
		...( fluid ? [ 'clamp' as const ] : [] ),
		...units,
		...( tokens.length ? [ 'token' as const ] : [] ),
		...( custom ? [ 'custom' as const ] : [] ),
	];
	const range: SliderRange =
		mode === 'token' || mode === 'custom' || mode === 'clamp'
			? DEFAULT_RANGES.px
			: ( ranges[ mode ] ?? DEFAULT_RANGES[ mode ] );
	let body: React.ReactNode;
	if ( mode === 'clamp' ) {
		body = (
			<ClampEditor
				label={ label }
				value={ value }
				units={ units.filter( ( unit ) => unit !== 'none' ) }
				onChange={ ( next ) => set( next ) }
			/>
		);
	} else if ( mode === 'token' ) {
		body = (
			<div className="zz-slider">
				<Select
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ label }
					hideLabelFromVision
					value={ saved === 'token' ? String( value ) : '' }
					options={ [
						{
							value: '',
							label: placeholder
								? sprintf(
										/* translators: %s: Starting value, e.g. 8px. */
										__( 'Default (%s)', 'blubiq' ),
										placeholder
									)
								: __( 'Default', 'blubiq' ),
						},
						...tokens,
					] }
					onChange={ ( next ) => set( next ) }
				/>
			</div>
		);
	} else if ( mode === 'custom' ) {
		body = (
			<div className="zz-slider">
				<DebouncedText
					label={ label }
					hideLabel
					value={ saved === 'custom' ? String( value ) : '' }
					
					placeholder={ placeholder ?? 'clamp(1rem, 4vw, 3rem)' }
					validate={ ( next ) =>
						next === '' || isLength( next )
							? null
							: __(
									'Invalid size: use for example 24px, 50%, auto or clamp().',
									'blubiq'
								)
					}
					onChange={ ( next ) => set( next ) }
				/>
			</div>
		);
	} else {
		body = (
			<div className="zz-slider">
				<RangeControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ label }
					hideLabelFromVision
					min={ range.min }
					max={ range.max }
					step={ range.step }
					
					value={
						local === undefined
							? undefined
							: Math.min(
									Math.max( local, range.min ),
									range.max
								)
					}
					
					
					initialPosition={ Math.min(
						Math.max( 0, range.min ),
						range.max
					) }
					withInputField={ false }
					onChange={ ( next ) => {
						if ( next !== undefined ) {
							change( next, 600 );
						}
					} }
				/>
				<input
					type="number"
					className="zz-slider__number"
					aria-label={ label }
					min={ range.min < 0 ? undefined : 0 }
					step="any"
					value={ typing ?? local ?? '' }
					placeholder={ placeholderFor( placeholder, mode ) }
					onFocus={ ( event ) => setTyping( event.target.value ) }
					onBlur={ () => setTyping( null ) }
					onChange={ ( event ) => {
						const next = event.target.value;
						setTyping( next );
						if ( next === '' ) {
							
							setLocal( undefined );
							pending.current = '';
							preview( '' );
							clearTimeout( timer.current );
							timer.current = setTimeout( commit, 600 );
							return;
						}
						const amount = Number( next );
						
						if (
							next !== '' &&
							Number.isFinite( amount ) &&
							( amount >= 0 || range.min < 0 )
						) {
							change( amount, 600 );
						}
					} }
				/>
			</div>
		);
	}
	return (
		<div className="zz-field zz-field--slider" ref={ box }>
			<div className="zz-field__row">
				<span className="zz-field__label" id={ `${ id }-label` }>
					{ mode === 'clamp' ? (
						
						<DeviceMarkContext.Provider
							value={
								<FluidMark
									onClick={ () => setMode( units[ 0 ] ) }
								/>
							}
						>
							<LabelWithHelp
								label={ label }
								help={ help }
								warning={ warning }
							/>
						</DeviceMarkContext.Provider>
					) : (
						<LabelWithHelp
							label={ label }
							help={ help }
							warning={ warning }
						/>
					) }
				</span>
				{ modes.length > 1 && (
					<Select
						compact
						search="off"
						className="zz-unit"
						aria-label={ __( 'Unit of measure', 'blubiq' ) }
						value={ mode }
						options={ modes.map( ( each ) => ( {
							value: each,
							label: modeLabel( each ),
							...( each === 'clamp'
								? {
										badge: __( 'What’s new', 'blubiq' ),
										badgeTone: 'new' as const,
									}
								: {} ),
						} ) ) }
						onChange={ ( next ) => {
							const nextMode = next as SliderMode;
							setMode( nextMode );
							
							if (
								local !== undefined &&
								nextMode !== 'token' &&
								nextMode !== 'custom' &&
								nextMode !== 'clamp'
							) {
								set( sliderValue( local, nextMode ) );
							}
						} }
					/>
				) }
			</div>
			{ body }
			{ ( value !== undefined && ! saved && mode !== 'clamp' ) ||
			( help && ! tip ) ? (
				<p className="zz-field__help">
					{ value !== undefined && ! saved
						? sprintf(
								/* translators: %s: Saved value, e.g. "l" or "clamp(…)". */
								__(
									'Now: %s. Moving the slider turns it into a size.',
									'blubiq'
								),
								String( value )
							)
						: help }
				</p>
			) : null }
		</div>
	);
}

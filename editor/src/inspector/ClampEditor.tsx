






import { useEffect, useRef, useState } from 'react';
import { Button } from '../ui/Button';
import { __, sprintf, _x } from '../i18n';
import { Select } from '../ui/Select';
import { Tooltip } from '../ui/Tooltip';
import {
	autoPreferred,
	buildClamp,
	CLAMP_FROM,
	CLAMP_TO,
	clampAt,
	type ClampParts,
	parseClamp,
} from './clamp';
import { isLength } from './freeValues';

 
const split = ( value: string, units: string[] ): [ string, string ] => {
	const match = /^(-?\d*\.?\d+)([a-z%]+)$/i.exec( value.trim() );
	if ( match && units.includes( match[ 2 ] ) ) {
		return [ match[ 1 ], match[ 2 ] ];
	}
	return [ '', units[ 0 ] ];
};










function MeasureRow( {
	label,
	value,
	units,
	onChange,
}: {
	label: string;
	value: string;
	units: string[];
	onChange: ( value: string ) => void;
} ) {
	const [ amount, unit ] = split( value, units );
	const [ chosen, setChosen ] = useState( unit );
	useEffect( () => setChosen( unit ), [ unit ] );
	return (
		<div className="zz-clamp__row">
			<span className="zz-clamp__label">{ label }</span>
			<input
				type="number"
				step="any"
				className="zz-clamp__input"
				aria-label={ label }
				value={ amount }
				onChange={ ( event ) =>
					onChange(
						event.target.value === ''
							? ''
							: `${ event.target.value }${ chosen }`
					)
				}
			/>
			<Select
				compact
				search="off"
				className="zz-unit"
				aria-label={ sprintf(
					/* translators: %s: Minimum or Maximum. */
					__( 'Unit: %s', 'blubiq' ),
					label
				) }
				value={ chosen }
				options={ units.map( ( each ) => ( {
					value: each,
					label: each,
				} ) ) }
				onChange={ ( next ) => {
					setChosen( next );
					if ( amount !== '' ) {
						onChange( `${ amount }${ next }` );
					}
				} }
			/>
		</div>
	);
}










export function ClampEditor( {
	label,
	value,
	units,
	onChange,
}: {
	label: string;
	value: unknown;
	units: string[];
	onChange: ( value: string ) => void;
} ) {
	const saved = parseClamp( value );
	
	
	let plain =
		! saved && typeof value === 'string' && isLength( value ) ? value : '';
	if (
		! saved &&
		units.includes( 'em' ) &&
		/^\d*\.?\d+$/.test( String( value ?? '' ).trim() )
	) {
		plain = `${ String( value ).trim() }em`;
	}
	const [ parts, setParts ] = useState< ClampParts >(
		saved ?? { min: plain, preferred: '', max: plain }
	);
	const timer = useRef< ReturnType< typeof setTimeout > | undefined >(
		undefined
	);
	const latest = useRef( value );
	latest.current = value;
	useEffect( () => {
		const next = parseClamp( value );
		if ( next ) {
			setParts( next );
		}
	}, [ value ] );
	useEffect( () => () => clearTimeout( timer.current ), [] );

	const lengthUnits = units.filter( ( unit ) => unit !== 'none' );
	const preferredError =
		parts.preferred.trim() !== '' && ! isLength( parts.preferred.trim() )
			? __( 'Use for example 4vw or calc(1rem + 2vw).', 'blubiq' )
			: null;
	const update = ( patch: Partial< ClampParts > ) => {
		const next = { ...parts, ...patch };
		setParts( next );
		clearTimeout( timer.current );
		timer.current = setTimeout( () => {
			if (
				next.preferred.trim() !== '' &&
				! isLength( next.preferred.trim() )
			) {
				return;
			}
			
			if ( ! next.min.trim() && ! next.max.trim() ) {
				if ( latest.current !== undefined ) {
					onChange( '' );
				}
				return;
			}
			const built = buildClamp( next );
			if ( built && built !== latest.current ) {
				onChange( built );
			}
		}, 500 );
	};
	const shown = buildClamp( parts );
	const small = shown ? clampAt( parseClamp( shown )!, CLAMP_FROM ) : null;
	const large = shown ? clampAt( parseClamp( shown )!, CLAMP_TO ) : null;
	const auto = autoPreferred( parts.min, parts.max );
	return (
		<div
			className="zz-clamp"
			role="group"
			aria-label={ sprintf(
				/* translators: %s: Size name. */
				__( '%s: minimum, preferred and maximum', 'blubiq' ),
				label
			) }
		>
			<MeasureRow
				label={ __( 'Minimum', 'blubiq' ) }
				value={ parts.min }
				units={ lengthUnits }
				onChange={ ( min ) => update( { min } ) }
			/>
			<div className="zz-clamp__row">
				<span className="zz-clamp__label">
					{ __( 'Preferred', 'blubiq' ) }
				</span>
				<input
					type="text"
					className="zz-clamp__input"
					aria-label={ __( 'Preferred value', 'blubiq' ) }
					aria-invalid={ preferredError ? true : undefined }
					placeholder={ auto ?? '4vw' }
					value={ parts.preferred }
					onChange={ ( event ) =>
						update( { preferred: event.target.value } )
					}
				/>
				<Tooltip
					text={ __(
						'Calculates the preferred value so the size goes from the minimum on a phone (360 px) to the maximum on desktop (1440 px).',
						'blubiq'
					) }
				>
					<Button
						variant="secondary"
						className="zz-clamp__auto"
						disabled={ ! auto }
						onClick={ () => auto && update( { preferred: auto } ) }
					>
						{ __( 'Auto', 'blubiq' ) }
					</Button>
				</Tooltip>
			</div>
			<MeasureRow
				label={ _x( 'Maximum', 'clamp field, masculine', 'blubiq' ) }
				value={ parts.max }
				units={ lengthUnits }
				onChange={ ( max ) => update( { max } ) }
			/>
			{ preferredError && (
				<p className="zz-clamp__preview" role="alert">
					{ preferredError }
				</p>
			) }
			{ ! preferredError && small !== null && large !== null && (
				<p className="zz-clamp__preview">
					{ sprintf(
						/* translators: 1: Size on a phone, 2: Size on desktop. */
						__(
							'On a phone (360 px) %1$s px, on desktop (1440 px) %2$s px. It applies to all devices.',
							'blubiq'
						),
						String( small ),
						String( large )
					) }
				</p>
			) }
		</div>
	);
}

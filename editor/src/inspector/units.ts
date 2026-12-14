






 
export const NUMBER_UNITS = [ 'px', '%', 'em', 'rem', 'vw', 'vh' ] as const;
export type NumberUnit = ( typeof NUMBER_UNITS )[ number ];
export type Unit = NumberUnit | 'token' | 'custom';

const NUMBER = /^(-?\d+(?:\.\d+)?)(px|%|em|rem|vw|vh)$/;

export const isNumberUnit = ( unit: string ): unit is NumberUnit =>
	( NUMBER_UNITS as readonly string[] ).includes( unit );

 
export function parseNumber(
	value: unknown
): { amount: number; unit: NumberUnit } | null {
	const match = typeof value === 'string' ? NUMBER.exec( value ) : null;
	return match
		? { amount: Number( match[ 1 ] ), unit: match[ 2 ] as NumberUnit }
		: null;
}

 
export function unitOfValue( value: unknown, tokens: string[] ): Unit | null {
	if ( value === undefined || value === '' || value === null ) {
		return null;
	}
	if ( typeof value === 'string' && tokens.includes( value ) ) {
		return 'token';
	}
	return parseNumber( value )?.unit ?? 'custom';
}

 
export function unitOf( values: unknown[], tokens: string[] ): Unit | null {
	for ( const value of values ) {
		const unit = unitOfValue( value, tokens );
		if ( unit ) {
			return unit;
		}
	}
	return null;
}





export function convert(
	value: unknown,
	unit: Unit,
	tokens: string[] = []
): string | undefined {
	const parsed = parseNumber( value );
	if ( parsed && isNumberUnit( unit ) ) {
		return `${ parsed.amount }${ unit }`;
	}
	if ( typeof value === 'string' && unitOfValue( value, tokens ) === unit ) {
		return value;
	}
	return undefined;
}

 
export const withUnit = ( amount: string, unit: NumberUnit ): string =>
	amount === '' ? '' : `${ Number( amount ) }${ unit }`;

 
export type SliderUnit = NumberUnit | 'none';

export interface SliderRange {
	min: number;
	max: number;
	step: number;
}





export const DEFAULT_RANGES: Record< SliderUnit, SliderRange > = {
	px: { min: 0, max: 500, step: 1 },
	'%': { min: 0, max: 100, step: 1 },
	em: { min: 0, max: 10, step: 0.1 },
	rem: { min: 0, max: 10, step: 0.1 },
	vw: { min: 0, max: 100, step: 1 },
	vh: { min: 0, max: 100, step: 1 },
	none: { min: 0, max: 3, step: 0.05 },
};

 
export const SLIDER_RANGES: Partial< Record< SliderUnit, SliderRange > > = {
	px: { min: 6, max: 500, step: 1 },
	em: { min: 0.1, max: 10, step: 0.1 },
	rem: { min: 0.1, max: 10, step: 0.1 },
	vw: { min: 0.1, max: 20, step: 0.1 },
};

 
export const sliderValue = (
	amount: number,
	unit: SliderUnit
): string | number => ( unit === 'none' ? amount : `${ amount }${ unit }` );

 
export function parseSlider(
	value: unknown,
	units: SliderUnit[]
): { amount: number; unit: SliderUnit } | null {
	if ( typeof value === 'number' && units.includes( 'none' ) ) {
		return { amount: value, unit: 'none' };
	}
	const parsed = parseNumber( value );
	return parsed && units.includes( parsed.unit ) ? parsed : null;
}





export function placeholderFor(
	start: string | undefined,
	unit: string
): string {
	if ( ! start ) {
		return '';
	}
	const parsed = parseNumber( start );
	return parsed && parsed.unit === unit ? String( parsed.amount ) : start;
}

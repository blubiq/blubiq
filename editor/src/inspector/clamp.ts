







import { formatNumber, WIDTHS } from '../../../schema/breakpoints';

export interface ClampParts {
	min: string;
	preferred: string;
	max: string;
}

 
export const CLAMP_FROM = WIDTHS.slim;
export const CLAMP_TO = WIDTHS.desktop;

const REM = 16;






function topLevel( text: string ): string[] {
	const parts: string[] = [];
	let depth = 0;
	let current = '';
	for ( const char of text ) {
		if ( char === '(' ) {
			depth++;
		} else if ( char === ')' ) {
			depth--;
		}
		if ( char === ',' && depth === 0 ) {
			parts.push( current.trim() );
			current = '';
		} else {
			current += char;
		}
	}
	parts.push( current.trim() );
	return parts;
}






export function parseClamp( value: unknown ): ClampParts | null {
	if ( typeof value !== 'string' ) {
		return null;
	}
	const match = /^clamp\((.*)\)$/i.exec( value.trim() );
	if ( ! match ) {
		return null;
	}
	const parts = topLevel( match[ 1 ] );
	if ( parts.length !== 3 || parts.some( ( part ) => part === '' ) ) {
		return null;
	}
	return { min: parts[ 0 ], preferred: parts[ 1 ], max: parts[ 2 ] };
}






function pixels( value: string ): number | null {
	const match = /^(-?\d*\.?\d+)(px|rem)$/.exec( value.trim() );
	if ( ! match ) {
		return null;
	}
	return Number( match[ 1 ] ) * ( match[ 2 ] === 'rem' ? REM : 1 );
}









export function autoPreferred( min: string, max: string ): string | null {
	const a = pixels( min );
	const b = pixels( max );
	if ( a === null || b === null ) {
		return null;
	}
	if ( a === b ) {
		return min.trim();
	}
	const slope = ( b - a ) / ( CLAMP_TO - CLAMP_FROM );
	const base = a - slope * CLAMP_FROM;
	const rem = /rem$/.test( min.trim() );
	const unit = rem
		? `${ formatNumber( Math.round( ( base / REM ) * 1000 ) / 1000 ) }rem`
		: `${ formatNumber( Math.round( base * 10 ) / 10 ) }px`;
	const vw = formatNumber(
		Math.round( Math.abs( slope * 100 ) * 1000 ) / 1000
	);
	return `calc(${ unit } ${ slope < 0 ? '-' : '+' } ${ vw }vw)`;
}







export function buildClamp( parts: ClampParts ): string | null {
	const min = parts.min.trim();
	const max = parts.max.trim();
	if ( ! min || ! max ) {
		return null;
	}
	const preferred =
		parts.preferred.trim() ||
		autoPreferred( min, max ) ||
		`calc((${ min } + ${ max }) / 2)`;
	return `clamp(${ min }, ${ preferred }, ${ max })`;
}








export function clampAt( parts: ClampParts, width: number ): number | null {
	const min = pixels( parts.min );
	const max = pixels( parts.max );
	if ( min === null || max === null ) {
		return null;
	}
	const preferred = parts.preferred.trim();
	let value: number | null = pixels( preferred );
	const vw = /^(-?\d*\.?\d+)vw$/.exec( preferred );
	const calc =
		/^calc\(\s*(-?\d*\.?\d+)(px|rem)\s*([+-])\s*(\d*\.?\d+)vw\s*\)$/.exec(
			preferred
		);
	if ( vw ) {
		value = ( Number( vw[ 1 ] ) * width ) / 100;
	} else if ( calc ) {
		const base = Number( calc[ 1 ] ) * ( calc[ 2 ] === 'rem' ? REM : 1 );
		const slope = ( Number( calc[ 4 ] ) * width ) / 100;
		value = calc[ 3 ] === '-' ? base - slope : base + slope;
	}
	if ( value === null ) {
		return null;
	}
	return Math.round( Math.min( Math.max( value, min ), max ) * 10 ) / 10;
}






 
export type Measure = ( text: string ) => number;

const ELLIPSIS = '…';






export function truncateToWidth(
	text: string,
	maxPx: number,
	measure: Measure
): string {
	const clean = text.replace( /\s+/g, ' ' ).trim();
	if ( measure( clean ) <= maxPx ) {
		return clean;
	}
	
	let low = 0;
	let high = clean.length;
	while ( low < high ) {
		const mid = Math.ceil( ( low + high ) / 2 );
		if ( measure( clean.slice( 0, mid ).trimEnd() + ELLIPSIS ) <= maxPx ) {
			low = mid;
		} else {
			high = mid - 1;
		}
	}
	let cut = clean.slice( 0, low );
	
	if ( low < clean.length && clean[ low ] !== ' ' ) {
		const space = cut.lastIndexOf( ' ' );
		if ( space > 0 && space >= low * 0.6 ) {
			cut = cut.slice( 0, space );
		}
	}
	return cut.trimEnd() + ELLIPSIS;
}

 
export const GOOGLE_LIMITS = {
	title: 580,
	description: { desktop: 920, mobile: 680 },
} as const;

 
export const GOOGLE_FONTS = {
	title: '20px Arial, sans-serif',
	description: '14px Arial, sans-serif',
} as const;

const contexts = new Map< string, CanvasRenderingContext2D | null >();





export function canvasMeasure( font: string ): Measure {
	if ( ! contexts.has( font ) ) {
		let context: CanvasRenderingContext2D | null = null;
		try {
			context =
				typeof document !== 'undefined'
					? document.createElement( 'canvas' ).getContext( '2d' )
					: null;
		} catch {
			context = null;
		}
		if ( context ) {
			context.font = font;
		}
		contexts.set( font, context );
	}
	const context = contexts.get( font );
	const size = parseFloat( font ) || 16;
	return ( text ) =>
		context ? context.measureText( text ).width : text.length * size * 0.5;
}






export function resolveVariables(
	template: string,
	variables: Record< string, string >
): string {
	const resolved = template.replace(
		/\{([a-z]+)\}/g,
		( match, name: string ) =>
			name in variables ? variables[ name ] : match
	);
	let text = resolved.replace( /\s+/g, ' ' ).trim();
	const sep = variables.sep?.trim();
	if ( sep ) {
		const escaped = sep.replace( /[.*+?^${}()|[\]\\]/g, '\\$&' );
		text = text
			.replace( new RegExp( `^(${ escaped }\\s*)+` ), '' )
			.replace( new RegExp( `(\\s*${ escaped })+$` ), '' )
			.replace( new RegExp( `(${ escaped }\\s*){2,}`, 'g' ), `${ sep } ` )
			.trim();
	}
	return text;
}

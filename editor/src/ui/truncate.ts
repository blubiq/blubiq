








export function truncate( text: string, max: number ): string {
	const chars = Array.from( text );
	if ( chars.length <= max ) {
		return text;
	}
	return chars.slice( 0, max ).join( '' ).trimEnd() + '…';
}

 
export const isTruncated = ( text: string, max: number ): boolean =>
	Array.from( text ).length > max;

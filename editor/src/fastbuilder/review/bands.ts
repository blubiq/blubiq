








 
export interface Band {
	id: string;
	y: number;
	h: number;
}

 
export interface Part {
	 
	id: string;
	label: string;
	top: number;
	height: number;
}

 
export interface Pair {
	id: string;
	label: string;
	 
	page: { top: number; height: number };
	 
	pdf: { y: number; h: number };
	 
	guessed: boolean;
}










export function pairSections(
	parts: Part[],
	bands: Band[],
	swaps: Record< string, string >,
	scale: number,
	pdfH: number
): Pair[] {
	const k = scale > 0 ? scale : 1;
	if ( ! bands.length ) {
		return parts
			.filter( ( p ) => p.height > 0 && p.top / k < pdfH )
			.map( ( p ) => ( {
				id: p.id,
				label: p.label,
				page: { top: p.top, height: p.height },
				pdf: {
					y: p.top / k,
					h: Math.min( p.height / k, pdfH - p.top / k ),
				},
				guessed: true,
			} ) );
	}
	const byId = new Map( parts.map( ( p ) => [ p.id, p ] ) );
	const pairs: Pair[] = [];
	for ( const band of bands ) {
		const part = byId.get( swaps[ band.id ] ?? band.id );
		if ( ! part || part.height <= 0 || band.h <= 0 ) {
			continue;
		}
		pairs.push( {
			id: part.id,
			label: part.label,
			page: { top: part.top, height: part.height },
			pdf: {
				y: band.y,
				h: Math.min( band.h, Math.max( 0, pdfH - band.y ) ),
			},
			guessed: false,
		} );
	}
	return pairs
		.filter( ( p ) => p.pdf.h > 0 )
		.sort( ( a, b ) => a.page.top - b.page.top );
}











export function pdfAt( y: number, pairs: Pair[], scale: number ): number {
	const k = scale > 0 ? scale : 1;
	let before: Pair | null = null;
	for ( const pair of pairs ) {
		const end = pair.page.top + pair.page.height;
		if ( y >= pair.page.top && y < end ) {
			return (
				pair.pdf.y +
				( ( y - pair.page.top ) * pair.pdf.h ) / pair.page.height
			);
		}
		if ( end <= y ) {
			before = pair;
		}
	}
	if ( ! before ) {
		return y / k;
	}
	return (
		before.pdf.y +
		before.pdf.h +
		( y - before.page.top - before.page.height ) / k
	);
}






export function scoreLevel( score: number ): 'good' | 'fair' | 'poor' {
	if ( score >= 85 ) {
		return 'good';
	}
	return score >= 70 ? 'fair' : 'poor';
}

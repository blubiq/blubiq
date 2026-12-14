






import type { TokensState } from '../api/types';
import { withDeclared } from '../classes/declared';

type Tokens = TokensState[ 'tokens' ];

 
function look( tokens: Tokens ): string {
	return JSON.stringify( {
		colors: tokens.colors,
		schemes: tokens.schemes,
		fonts: tokens.typography?.fonts,
		labels: tokens.labels,
	} );
}






export function withKit( current: Tokens, kit: Tokens ): Tokens {
	const next: Tokens = JSON.parse( JSON.stringify( current ) );
	const copy = JSON.parse( JSON.stringify( kit ) ) as Tokens;
	next.colors = copy.colors;
	if ( copy.schemes ) {
		next.schemes = copy.schemes;
	} else {
		delete next.schemes;
	}
	if ( copy.labels ) {
		next.labels = copy.labels;
	} else {
		delete next.labels;
	}
	const fonts = copy.typography.fonts ?? {};
	next.typography = { ...next.typography, fonts };
	
	for ( const style of Object.values(
		next.typography.scale as Record< string, { font?: string } >
	) ) {
		if ( style.font && ! ( style.font in fonts ) ) {
			style.font = 'body';
		}
	}
	
	return copy.classes || copy.variables
		? withDeclared( next, {
				classes: copy.classes,
				variables: copy.variables,
			} )
		: next;
}

 
export function usesKit( tokens: Tokens, kit: Tokens ): boolean {
	return look( tokens ) === look( kit );
}






export function shownKits< K extends { name: string } >(
	kits: K[],
	isSelected: ( kit: K ) => boolean
): K[] {
	const [ first, ...rest ] = kits;
	if ( ! first ) {
		return [];
	}
	const second =
		rest.find( isSelected ) ??
		rest.find( ( kit ) => kit.name === 'bold' ) ??
		rest[ 0 ];
	return second ? [ first, second ] : [ first ];
}

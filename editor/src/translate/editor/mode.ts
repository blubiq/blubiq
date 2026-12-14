









 
let keys: Set< string > | null = null;

 
let html: Set< string > = new Set();







export function setTranslatable(
	list: string[] | null,
	htmlList: string[] = []
): void {
	keys = list ? new Set( list ) : null;
	html = new Set( htmlList );
}

 
export const isTranslating = (): boolean => null !== keys;







export function canTranslate( nodeId: string, path: string ): boolean {
	return null === keys || keys.has( `${ nodeId }|${ path }` );
}








export function translatableBelow( nodeId: string, prefix: string ): string[] {
	if ( null === keys ) {
		return [];
	}
	const start = `${ nodeId }|${ prefix }.`;
	return Array.from( keys )
		.filter( ( key ) => key.startsWith( start ) )
		.map( ( key ) => key.slice( nodeId.length + 1 ) );
}







export const isHtmlText = ( nodeId: string, path: string ): boolean =>
	html.has( `${ nodeId }|${ path }` );

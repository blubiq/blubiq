





 
export interface AiProvider {
	id: string;
	name: string;
	icon: string;
	 
	url: string;
	 
	logo?: string;
}

 
export interface AiConfig {
	providers: AiProvider[];
	connectUrl: string;
	 
	others?: AiProvider[];
	



	locked?: boolean;
	 
	upgradeUrl?: string;
}

 
export interface AiPrompt extends AiConfig {
	name: string;
	title: string;
	text: string;
}

 
export interface AskAiRequest {
	name: string;
	args?: Record< string, string | number | undefined >;
	 
	title?: string;
}

 
export const MAX_URL_TEXT = 1800;

 
const LAST_KEY = 'zz-ai-provider';









export function chatUrl(
	provider: Pick< AiProvider, 'url' >,
	text: string
): { url: string; prefilled: boolean } {
	const template = provider.url;
	if ( ! template || ! template.includes( '%s' ) ) {
		return { url: '', prefilled: false };
	}
	const body = text.trim();
	if ( body !== '' && body.length <= MAX_URL_TEXT ) {
		return {
			url: template.replace( '%s', encodeURIComponent( body ) ),
			prefilled: true,
		};
	}
	return { url: emptyChatUrl( template ), prefilled: false };
}







export function emptyChatUrl( template: string ): string {
	const [ base, query = '' ] = template.split( '?' );
	const rest = query
		.split( '&' )
		.filter( ( part ) => part !== '' && ! part.includes( '%s' ) );
	return rest.length ? `${ base }?${ rest.join( '&' ) }` : base;
}







export function orderProviders(
	providers: AiProvider[],
	last: string | null
): AiProvider[] {
	const index = providers.findIndex( ( provider ) => provider.id === last );
	if ( index <= 0 ) {
		return providers;
	}
	return [
		providers[ index ],
		...providers.slice( 0, index ),
		...providers.slice( index + 1 ),
	];
}

 
export function lastProvider(): string | null {
	try {
		return window.localStorage.getItem( LAST_KEY );
	} catch {
		return null;
	}
}






export function rememberProvider( id: string ): void {
	try {
		window.localStorage.setItem( LAST_KEY, id );
	} catch {
		
	}
}






export function promptPath( request: AskAiRequest ): string {
	const params = new URLSearchParams( { name: request.name } );
	for ( const [ key, value ] of Object.entries( request.args ?? {} ) ) {
		if ( value !== undefined && String( value ).trim() !== '' ) {
			params.set( key, String( value ) );
		}
	}
	return `/blubiq/v1/ai/prompt?${ params.toString() }`;
}

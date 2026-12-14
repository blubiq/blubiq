





import { editorConfig } from '../config';

 
export interface EmailModeConfig {
	 
	types: string[];
	 
	components: string[];
	 
	style: string[];
	 
	containerProps: string[];
	 
	placeholders: Record< string, string >;
	 
	catalog?: Record<
		string,
		{
			group: string;
			label: string;
			placeholders: Record< string, string >;
		}
	>;
	 
	userEmail?: string;
	 
	preheader?: string;
	 
	translation?: boolean;
	 
	subject?: string;
	 
	variantOf?: { id: number; title: string } | null;
	 
	clients?: Record< string, string >;
}

 
export const EMAIL_CATEGORY = 'email';

 
const PROPS = [ 'scheme', 'tag', 'contentWidth' ];

 
export const emailMode = (): EmailModeConfig | null =>
	editorConfig()?.email ?? null;

 
export const isEmailMode = (): boolean => !! editorConfig()?.email;

 
const componentName = ( key: string ): string => key.replace( /@\d+$/, '' );










export function widgetAllowed(
	mode: EmailModeConfig | null,
	type: string,
	component?: string,
	category?: string
): boolean {
	if ( ! mode ) {
		return category !== EMAIL_CATEGORY;
	}
	if ( type === 'component' ) {
		return (
			!! component &&
			mode.components.includes( componentName( component ) )
		);
	}
	return mode.types.includes( type );
}









export function styleAllowed(
	mode: EmailModeConfig | null,
	keys: string[],
	prop?: string
): boolean {
	if ( ! mode ) {
		return true;
	}
	if ( prop ) {
		const name = prop.replace( /^props\./, '' ).split( '.' )[ 0 ];
		return [ ...mode.containerProps, ...PROPS ].includes( name );
	}
	return keys.every( ( key ) =>
		mode.style.includes( key.replace( /^style\./, '' ).split( '.' )[ 0 ] )
	);
}

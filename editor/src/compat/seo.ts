











import apiFetch from '@wordpress/api-fetch';
import { addFilter } from '@wordpress/hooks';

interface YoastApp {
	registerPlugin: ( name: string, options: { status: string } ) => void;
	registerModification: (
		modification: string,
		callback: ( content: string ) => string,
		plugin: string,
		priority?: number
	) => void;
	pluginReloaded: ( name: string ) => void;
}

declare global {
	interface Window {
		YoastSEO?: { app?: YoastApp };
		rankMathEditor?: { refresh: ( what: string ) => void };
		blubiqSeo?: { postId: number };
	}
}

const PLUGIN = 'blubiqBuilder';
let html = '';

 
export const content = ( original: string ): string => html || original;

 
export async function load( postId: number ): Promise< string > {
	const response = await apiFetch< { html?: Record< string, string > } >( {
		path: `/blubiq/v1/documents/${ postId }/render`,
		method: 'POST',
		data: {},
	} );
	return Object.values( response.html ?? {} )[ 0 ] ?? '';
}

 
function whenYoast( callback: ( app: YoastApp ) => void, tries = 40 ): void {
	const app = window.YoastSEO?.app;
	if ( app?.registerModification ) {
		callback( app );
	} else if ( tries > 0 ) {
		window.setTimeout( () => whenYoast( callback, tries - 1 ), 250 );
	}
}

export function init( postId: number ): void {
	addFilter( 'rank_math_content', 'blubiq/content', content );
	let yoast: YoastApp | null = null;
	whenYoast( ( app ) => {
		app.registerPlugin( PLUGIN, { status: 'ready' } );
		app.registerModification( 'content', content, PLUGIN, 5 );
		yoast = app;
		if ( html ) {
			app.pluginReloaded( PLUGIN );
		}
	} );
	load( postId )
		.then( ( rendered ) => {
			html = rendered;
			yoast?.pluginReloaded( PLUGIN );
			window.rankMathEditor?.refresh( 'content' );
		} )
		.catch( () => {
			
		} );
}

if ( typeof window !== 'undefined' && window.blubiqSeo?.postId ) {
	init( window.blubiqSeo.postId );
}

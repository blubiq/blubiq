




import { createRoot } from 'react-dom/client';
import { setLocaleData } from '../i18n';
import { App } from '../App';
import { currentApiOrNone, setApi, type ApiArea } from '../api/current';
import {
	setEditorConfig,
	withFeatures,
	withoutFeatures,
	type EditorConfig,
	type EditorFeature,
} from '../config';
import type { Api } from '../api/types';
import { currentHostOrNone, setHost } from './current';
import { setTranslatable } from '../translate/editor/mode';
import { setAbilities } from '../permissions';
import { createEditorStore, setEditorStore } from '../store';
import { watchTabs } from '../tabSync';
import { applyDarkTheme, readDarkTheme } from '../ui/controls';
import { HelpTipContext } from '../ui/InfoTip';
import { failBootLoader, finishBootLoader } from '../ui/bootLoader';
import { endProgress, startProgress, whenProgressDone } from '../ui/progress';
import type { EditorHost, MountOptions, MountedEditor } from './types';
import '../ui/fonts.css';
import '../ui/theme.css';
import '../ui/controls.css';
import '../ui/loading.css';
import '../ui/boot-loader.css';
import '../editor.css';

export type {
	EditorHost,
	LinkResult,
	MediaItem,
	MountOptions,
	MountedEditor,
	PickMediaOptions,
	PresenceHost,
} from './types';
export type { AiPrompt, AskAiRequest } from '../ui/askAiChat';

 
const AREA_FEATURES: [ ApiArea, EditorFeature ][] = [
	[ 'seo', 'seo' ],
	[ 'pixels', 'pixels' ],
	[ 'stats', 'stats' ],
	[ 'ab', 'ab' ],
	[ 'notes', 'notes' ],
	[ 'translate', 'translate' ],
	[ 'stockImages', 'stockImages' ],
	[ 'icons', 'iconify' ],
	[ 'icons', 'fontAwesomePro' ],
	[ 'templates', 'siteParts' ],
	[ 'sites', 'sites' ],
	[ 'imports', 'elementor' ],
	[ 'content', 'loops' ],
	[ 'bqvideo', 'bqvideo' ],
];

 
const HOOK_FEATURES: [ 'ai', EditorFeature ][] = [ [ 'ai', 'ai' ] ];







export function missingFeatures(
	api: Api,
	host?: EditorHost
): EditorFeature[] {
	const areas = AREA_FEATURES.filter( ( [ key ] ) => ! api[ key ] );
	const hooks = host
		? HOOK_FEATURES.filter( ( [ key ] ) => ! host[ key ] )
		: [];
	const off = [ ...areas, ...hooks ].map( ( [ , feature ] ) => feature );
	
	const parts = api.templates;
	if (
		parts &&
		( typeof parts.createSitePart !== 'function' ||
			typeof parts.get !== 'function' )
	) {
		off.push( 'siteParts' );
	}
	return off;
}








export function withAssets( config: EditorConfig ): EditorConfig {
	const base = config.assetsUrl;
	if ( ! base ) {
		return config;
	}
	const root = base.endsWith( '/' ) ? base : `${ base }/`;
	return {
		...config,
		libraryUrl: config.libraryUrl || `${ root }library/`,
		cssUrl: config.cssUrl || `${ root }site-all.css`,
		runtimeUrl: config.runtimeUrl || `${ root }runtime.js`,
		fontsUrl:
			config.fontsUrl === undefined
				? `${ root }library/fonts/fonts.css`
				: config.fontsUrl,
	};
}






const BODY_CLASSES = [ 'zz-editor-app', 'zz-ui-screen', 'zz-editor-screen' ];












export function mountEditor(
	element: HTMLElement,
	{ api, config: given, host }: MountOptions,
	win: Window = window
): MountedEditor {
	const config = withAssets(
		withFeatures( withoutFeatures( given, missingFeatures( api, host ) ) )
	);
	
	const body = element.ownerDocument.body;
	const added = BODY_CLASSES.filter(
		( name ) => ! body.classList.contains( name )
	);
	body.classList.add( ...added );
	element.classList.add( 'zz-editor-app' );
	setEditorConfig( config );
	
	const previousApi = currentApiOrNone();
	setApi( api );
	
	const previousHost = currentHostOrNone();
	setHost( host );
	
	if ( host.translations ) {
		setLocaleData( host.translations, 'blubiq' );
	}
	
	if ( host.locale ) {
		( window as unknown as { blubiqLocale?: string } ).blubiqLocale =
			host.locale.replace( '_', '-' );
	}
	
	applyDarkTheme( readDarkTheme(), false );
	
	
	const translating =
		!! config.translate?.attached || !! config.translate?.locked;
	const level = translating ? 'content' : ( config.level ?? 'layout' );
	setAbilities( translating ? [ 'texts' ] : config.abilities, level );
	setTranslatable(
		translating ? ( config.translate?.keys ?? [] ) : null,
		config.translate?.htmlKeys ?? []
	);
	const store = createEditorStore( api, config.postId, level );
	
	store.getState().setPostTitle( config.postTitle );
	setEditorStore( store );
	const { load, loadLibrary } = store.getState();
	
	startProgress( 'load' );
	startProgress( 'canvas' );
	Promise.all( [ load(), loadLibrary() ] )
		
		.then( () => void store.getState().syncLibrary() )
		.catch( ( error: Error ) => {
			store.setState( { saveState: 'error', error: error.message } );
			
			failBootLoader( error.message );
		} )
		.finally( () => endProgress( 'load' ) );
	
	finishBootLoader( whenProgressDone( [ 'load', 'canvas' ] ), element );

	const stops: ( () => void )[] = [];
	
	
	if ( ! config.lockedBy ) {
		const presence = host.presence;
		if ( presence ) {
			let released = false;
			
			const release = () => {
				if ( released ) {
					return;
				}
				released = true;
				presence.release( config.postId, {
					checkpoint: store.getState().draftDirty(),
				} );
			};
			const stopRelease = () => {
				win.removeEventListener( 'pagehide', release );
			};
			win.addEventListener( 'pagehide', release );
			
			let lockedOut = false;
			let stopWatch: ( () => void ) | null = null;
			stopWatch = presence.watch( config.postId, ( state ) => {
				if ( state.lockedBy && ! lockedOut ) {
					
					lockedOut = true;
					released = true;
					stopRelease();
					stopWatch?.();
				}
				void store.getState().setPresence( state );
			} );
			if ( lockedOut ) {
				stopWatch();
			}
			stops.push( () => {
				stopWatch?.();
				stopRelease();
				release();
			} );
		}
		
		stops.push(
			watchTabs( store, config.postId, () => host.presence?.refresh?.() )
		);
	}

	const root = createRoot( element );
	
	root.render(
		<HelpTipContext.Provider value>
			<App config={ config } />
		</HelpTipContext.Provider>
	);

	let mounted = true;
	return {
		unmount: () => {
			if ( ! mounted ) {
				return;
			}
			mounted = false;
			stops.forEach( ( stop ) => stop() );
			root.unmount();
			setEditorConfig( undefined );
			setApi( previousApi );
			setHost( previousHost );
			body.classList.remove( ...added );
		},
	};
}

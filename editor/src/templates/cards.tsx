







import '../api/wordpressPage';
import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import { createStore } from 'zustand/vanilla';
import { createApi } from '../api/client';
import { ConditionsModal } from '../components/ConditionsModal';
import type { EditorConfig, ProFeature } from '../config';
import { setEditorStore, type EditorStore } from '../store';
import { requestFrom, type Request } from './cardRequest';
import { forConditions, getTemplate } from './siteParts';
import { editorConfig, setEditorConfig } from '../config';
import '../ui/controls.css';

 
export interface CardsConfig {
	restRoot: string;
	nonce: string;
	 
	options: NonNullable< EditorConfig[ 'siteParts' ] >;
	 
	queryTypes: EditorConfig[ 'queryTypes' ];
	 
	conditions: EditorConfig[ 'conditions' ];
	 
	proLocked?: ProFeature[];
	proTexts?: EditorConfig[ 'proTexts' ];
	upgradeUrl?: string;
}

declare global {
	interface Window {
		blubiqTemplateCards?: CardsConfig;
	}
}

type Template = NonNullable< EditorConfig[ 'template' ] >;

function Cards( {
	config,
	listen,
}: {
	config: CardsConfig;
	listen: ( open: ( request: Request ) => void ) => void;
} ) {
	const [ open, setOpen ] = useState< {
		template: Template;
		activate: boolean;
	} | null >( null );

	useEffect( () => {
		listen( ( request ) => {
			getTemplate( request.id )
				.then( ( template ) =>
					setOpen( {
						template: forConditions( template, config.options ),
						activate: request.activate,
					} )
				)
				.catch( () => {
					if ( request.fallback ) {
						window.location.assign( request.fallback );
					}
				} );
		} );
	}, [ config, listen ] );

	if ( ! open ) {
		return null;
	}
	return (
		<ConditionsModal
			template={ open.template }
			activate={ open.activate }
			onClose={ () => setOpen( null ) }
			
			onSaved={ () => window.location.reload() }
		/>
	);
}

function start(): void {
	const config = window.blubiqTemplateCards;
	if ( ! config ) {
		return;
	}
	
	setEditorStore(
		createStore( () => ( {
			api: createApi( config.restRoot, config.nonce ),
		} ) ) as unknown as EditorStore
	);
	
	if ( ! editorConfig() ) {
		setEditorConfig( {
			queryTypes: config.queryTypes,
			conditions: config.conditions,
			proLocked: config.proLocked,
			proTexts: config.proTexts,
			upgradeUrl: config.upgradeUrl,
		} as EditorConfig );
	}
	let handler: ( ( request: Request ) => void ) | null = null;
	document.addEventListener( 'click', ( event ) => {
		const request = requestFrom( event.target );
		if ( ! request || ! handler ) {
			return;
		}
		event.preventDefault();
		handler( request );
	} );
	const root = document.createElement( 'div' );
	root.className = 'zz-tpl-cards-root';
	document.body.appendChild( root );
	createRoot( root ).render(
		<Cards
			config={ config }
			listen={ ( open ) => {
				handler = open;
			} }
		/>
	);
}

if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', start );
} else {
	start();
}

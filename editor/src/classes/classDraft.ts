





import { createStore } from 'zustand/vanilla';
import { useStore } from 'zustand';
import { area } from '../api/current';
import type { TokensState } from '../api/types';
import { googleFaces } from '../design/fonts';
import { getEditorStore, useEditorStore } from '../store';
import { type ClassMap, nodesWithClass } from './classes';
import type { VariableMap } from '../variables/variables';

type TokenSet = TokensState[ 'tokens' ];

interface ClassDraftState {
	 
	draft: ClassMap | null;
	saving: boolean;
}

const store = createStore< ClassDraftState >( () => ( {
	draft: null,
	saving: false,
} ) );

 
const WAIT = 250;
let timer: ReturnType< typeof setTimeout > | undefined;
let round = 0;

 
const savedTokens = (): TokenSet | undefined =>
	getEditorStore().getState().library.tokens?.tokens;

 
export const savedClasses = (): ClassMap => savedTokens()?.classes ?? {};

 
export const classDraft = (): ClassMap | null => store.getState().draft;

 
export const currentClasses = (): ClassMap =>
	store.getState().draft ?? savedClasses();






export function useClassDraft(): {
	draft: ClassMap | null;
	classes: ClassMap;
	saving: boolean;
} {
	const draft = useStore( store, ( s ) => s.draft );
	const saving = useStore( store, ( s ) => s.saving );
	const saved = useEditorStore( ( s ) => s.library.tokens?.tokens.classes );
	return { draft, classes: draft ?? saved ?? {}, saving };
}







function preview( classes: ClassMap ): void {
	clearTimeout( timer );
	const mine = ++round;
	const tokens = savedTokens();
	if ( ! tokens ) {
		return;
	}
	timer = setTimeout( () => {
		Promise.resolve()
			.then( () => area( 'site' ).tokensCss( { ...tokens, classes } ) )
			.then( ( result ) => {
				if ( mine === round && store.getState().draft ) {
					getEditorStore()
						.getState()
						.setLiveTokensCss( result.css + googleFaces() );
				}
			} )
			
			.catch( () => undefined );
	}, WAIT );
}






export function setClasses( classes: ClassMap ): void {
	const same = JSON.stringify( classes ) === JSON.stringify( savedClasses() );
	store.setState( { draft: same ? null : classes } );
	if ( same ) {
		discardClasses();
		return;
	}
	preview( classes );
}

 
export function discardClasses(): void {
	clearTimeout( timer );
	round++;
	store.setState( { draft: null } );
	getEditorStore().getState().setLiveTokensCss( null );
}










export async function saveClasses(
	classes?: ClassMap,
	variables?: VariableMap
): Promise< boolean > {
	const tokens = savedTokens();
	const next = classes ?? store.getState().draft;
	if ( ! tokens || ! next ) {
		return false;
	}
	// eslint-disable-next-line @wordpress/no-unused-vars-before-return -- Le classi di prima, lette prima che il salvataggio le cambi.
	const before = savedClasses();
	clearTimeout( timer );
	round++;
	store.setState( { saving: true } );
	const ok = await getEditorStore()
		.getState()
		.saveTokens( {
			...tokens,
			classes: next,
			...( variables ? { variables } : {} ),
		} );
	store.setState( { saving: false } );
	if ( ! ok ) {
		return false;
	}
	store.setState( { draft: null } );
	
	const changed = Object.keys( before ).filter(
		( id ) => next[ id ]?.name !== before[ id ].name
	);
	const state = getEditorStore().getState();
	const ids = changed.flatMap( ( id ) =>
		nodesWithClass( state.document, id )
	);
	if ( ids.length ) {
		getEditorStore().setState( {
			change: { ids, seq: state.change.seq + 1 },
		} );
	}
	return true;
}

 
export function resetClassDraft(): void {
	clearTimeout( timer );
	store.setState( { draft: null, saving: false } );
}

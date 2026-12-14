






import type { SectionImport, TokensState } from '../api/types';
import { googleFaces } from '../design/fonts';
import { getEditorStore } from '../store';
import { classDraft, setClasses } from '../classes/classDraft';

export { readySections } from './readySections';








export function adoptImported( result: SectionImport | null ): void {
	if ( ! result?.tokens ) {
		return;
	}
	const next: TokensState = result.tokens;
	const store = getEditorStore();
	const draft = classDraft();
	store.setState( {
		library: { ...store.getState().library, tokens: next },
		savedTokensCss: next.css + googleFaces(),
	} );
	if ( draft ) {
		const added = Object.fromEntries(
			result.created.classes
				.filter( ( id ) => next.tokens.classes?.[ id ] )
				.map( ( id ) => [ id, next.tokens.classes![ id ] ] )
		);
		setClasses( { ...draft, ...added } );
	}
}

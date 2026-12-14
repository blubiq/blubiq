





import { useEffect, useState } from 'react';
import { __, sprintf, _x } from '../i18n';
import { area } from '../api/current';
import type { UserPage } from '../config';
import { pageOperations, type PageMode } from '../library/insertPage';
import { getEditorStore } from '../store';
import type { TemplateDescription } from './siteParts';
import { editorConfig } from '../config';
import type { DocumentId } from '../api/types';

 
export const PAGE_TEMPLATE = 'page';

 
export type SavedPageTemplate = TemplateDescription & { listUrl: string };









export const savePageAsTemplate = ( postId: DocumentId, title: string ) =>
	area( 'templates' ).saveFromPage( postId, title );









export function templateEditUrl(
	saved: Pick< SavedPageTemplate, 'editUrl' >,
	current: string = window.location.href
): string {
	if ( ! saved.editUrl ) {
		return '';
	}
	const url = new URL( saved.editUrl, current );
	if ( url.searchParams.get( 'page' ) === 'blubiq-editor' ) {
		url.searchParams.set( 'blubiq-return', current );
	}
	return url.toString();
}

 
const EVENT = 'blubiq:user-pages';

let list: UserPage[] | null = null;

 
export function userPages(): UserPage[] {
	list ??= [ ...( editorConfig()?.userPages ?? [] ) ];
	return list;
}






export function rememberUserPage( page: UserPage ): void {
	list = [ page, ...userPages().filter( ( item ) => item.id !== page.id ) ];
	window.dispatchEvent( new Event( EVENT ) );
}






export function useUserPages( query = '' ): UserPage[] {
	const [ pages, setPages ] = useState( userPages );
	useEffect( () => {
		const update = () => setPages( userPages() );
		window.addEventListener( EVENT, update );
		return () => window.removeEventListener( EVENT, update );
	}, [] );
	const postId = editorConfig()?.postId;
	const q = query.trim().toLowerCase();
	return pages.filter(
		( page ) =>
			page.id !== postId &&
			( ! q || page.title.toLowerCase().includes( q ) )
	);
}









export async function insertUserPage(
	page: UserPage,
	mode: PageMode
): Promise< void > {
	const { api, apply, select, document, showNotice } =
		getEditorStore().getState();
	if ( ! document ) {
		return;
	}
	let source;
	try {
		source = await api.getDocument( page.id );
	} catch {
		showNotice( __( 'Template not loaded: try again.', 'blubiq' ), 4000 );
		return;
	}
	const outcome = await apply(
		pageOperations( document, source.document.root.children ?? [], mode ),
		sprintf(
			/* translators: %s: Page template name. */
			_x( 'Page template: %s', 'page template condition', 'blubiq' ),
			page.title
		)
	);
	
	const first = outcome.created.find( ( ids ) => ids.length )?.[ 0 ];
	if ( first ) {
		select( first );
	}
}

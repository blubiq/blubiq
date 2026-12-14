




import apiFetch from '@wordpress/api-fetch';
import type { Api, TokensState } from '../api/types';
import type { PageTemplate } from '../config';
import { pageOperations } from '../library/insertPage';
import { readySections } from '../library/readySections';

export interface FirstPage {
	title: string;
	 
	template: PageTemplate | null;
	 
	layout: string;
	 
	front: boolean;
}

type Fetch = typeof apiFetch;

 
export async function finish(
	api: Api,
	tokens: TokensState[ 'tokens' ] | null,
	page: FirstPage,
	fetch: Fetch = apiFetch
): Promise< number > {
	if ( tokens ) {
		await api.saveTokens( tokens );
	}
	const created = await fetch< { id: number } >( {
		path: '/wp/v2/pages',
		method: 'POST',
		data: {
			title: page.title,
			status: 'draft',
			template: page.layout,
			...( page.front
				? { meta: { _blubiq_front_page_on_publish: true } }
				: {} ),
		},
	} );
	if ( page.template ) {
		
		const { sections } = await readySections(
			api,
			page.template.sections,
			page.template.name
		);
		const state = await api.getDocument( created.id );
		await api.applyOperations(
			created.id,
			state.documentVersion,
			pageOperations(
				state.document,
				sections.map( ( section ) => section.node ),
				'append'
			),
			page.template.title
		);
	}
	await markDone( fetch );
	return created.id;
}

 
export async function markDone( fetch: Fetch = apiFetch ): Promise< void > {
	await fetch( {
		path: '/wp/v2/settings',
		method: 'POST',
		data: { blubiq_onboarded: true },
	} );
}

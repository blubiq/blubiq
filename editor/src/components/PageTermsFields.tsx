







import { useState } from 'react';
import { __ } from '../i18n';
import type { Api, PageMeta } from '../api/types';
import { areaMethod, hasMethod, offers, offersMethod } from '../api/current';
import { editorMode, type EditorMode } from '../config';
import { TermsPicker, type Term } from '../inspector/QueryField';
import { useEditorStore } from '../store';
import { FieldLabel } from '../ui/InfoTip';
import { messageOf, usePageMeta } from './pageMeta';

 
export type ArticleTaxonomy = 'categories' | 'tags';









export function articleTermsOn(
	api: Api | undefined,
	mode: EditorMode = editorMode()
): boolean {
	return (
		mode === 'article' &&
		hasMethod( api, 'getPageMeta' ) &&
		hasMethod( api, 'savePageMeta' ) &&
		offers( 'content' )
	);
}






export function articleTaxonomies( meta: PageMeta ): ArticleTaxonomy[] {
	return ( [ 'categories', 'tags' ] as const ).filter( ( key ) =>
		Array.isArray( meta[ key ] )
	);
}

const LABELS: Record<
	ArticleTaxonomy,
	{ label: () => string; search: () => string; info: () => string }
> = {
	categories: {
		label: () => __( 'Categories', 'blubiq' ),
		search: () => __( 'Search for a category', 'blubiq' ),
		info: () =>
			__(
				'The main topics of the blog: each category has its own page with its posts, and cards and loops show it.',
				'blubiq'
			),
	},
	tags: {
		label: () => __( 'Tags', 'blubiq' ),
		search: () => __( 'Search for a tag', 'blubiq' ),
		info: () =>
			__(
				'Keywords more precise than categories, as many as you need: they connect posts about the same thing.',
				'blubiq'
			),
	},
};








export function PageTermsFields( { restPath }: { restPath: string } ) {
	const { meta, save } = usePageMeta( restPath );
	const refreshCanvas = useEditorStore( ( s ) => s.refreshCanvas );
	const showNotice = useEditorStore( ( s ) => s.showNotice );
	const [ saving, setSaving ] = useState< ArticleTaxonomy | null >( null );
	
	if ( ! meta ) {
		return null;
	}

	const change = async ( key: ArticleTaxonomy, ids: number[] ) => {
		setSaving( key );
		try {
			await save(
				key === 'categories' ? { categories: ids } : { tags: ids }
			);
			
			refreshCanvas();
		} catch ( error ) {
			showNotice( messageOf( error ), 4000 );
		} finally {
			setSaving( null );
		}
	};
	const create = offersMethod( 'content', 'createTerm' )
		? ( key: ArticleTaxonomy ) =>
				async ( name: string ): Promise< Term | null > => {
					try {
						return await areaMethod( 'content', 'createTerm' )(
							key,
							name
						);
					} catch ( error ) {
						showNotice( messageOf( error ), 4000 );
						return null;
					}
				}
		: null;

	return (
		<>
			{ articleTaxonomies( meta ).map( ( key ) => (
				<div
					key={ key }
					className="zz-page-field zz-page-terms"
					aria-busy={ saving === key }
				>
					<FieldLabel
						label={ LABELS[ key ].label() }
						info={ LABELS[ key ].info() }
					/>
					<TermsPicker
						restBase={ key }
						label={ LABELS[ key ].search() }
						value={ meta[ key ] ?? [] }
						disabled={ saving !== null }
						onChange={ ( ids ) => void change( key, ids ) }
						onCreate={ create ? create( key ) : undefined }
					/>
				</div>
			) ) }
		</>
	);
}

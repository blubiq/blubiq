




import { createStore, type StoreApi } from 'zustand/vanilla';
import { useStore } from 'zustand';
import { __, sprintf } from '../i18n';
import { onPageMetaSaved } from '../api/pageMetaEvents';
import type { PageMeta } from '../api/types';
import { getEditorStore } from '../store';
import { seoApi } from './api';
import { guestFieldsPatch } from './fields';
import type { FeaturedImage } from './images';
import type { SeoAnalysis, SeoDocument, SeoEditorConfig } from './types';
import { editorConfig } from '../config';

 
const pageRestPath = (): string | undefined =>
	editorConfig()?.pageLayout?.restPath;

const featuredOf = ( meta: PageMeta ): FeaturedImage | null =>
	meta.featuredMedia > 0
		? { id: meta.featuredMedia, url: meta.featuredUrl }
		: null;

 
async function readFeatured(): Promise< FeaturedImage | null > {
	const restPath = pageRestPath();
	const api = getEditorStore().getState().api;
	if ( ! restPath || typeof api?.getPageMeta !== 'function' ) {
		return null;
	}
	try {
		return featuredOf( await api.getPageMeta( restPath ) );
	} catch {
		return null;
	}
}

const BADGES_KEY = 'blubiq:seo-badges';

 
function readBadges(): boolean {
	try {
		return window.localStorage.getItem( BADGES_KEY ) !== '0';
	} catch {
		return true;
	}
}

export interface SeoState {
	 
	open: boolean;
	 
	focus: { field: string; seq: number } | null;
	 
	badges: boolean;
	analysis: SeoAnalysis | null;
	 
	analysisVersion: number | null;
	analyzing: boolean;
	analysisError: string | null;
	 
	refreshSeq: number;
	data: SeoDocument | null;
	loading: boolean;
	dataError: string | null;
	 
	saving: boolean;
	



	featured: FeaturedImage | null;

	openPanel: ( field?: string ) => void;
	closePanel: () => void;
	togglePanel: () => void;
	toggleBadges: () => void;
	loadData: () => Promise< void >;
	 
	saveGuestField: ( path: string, value: unknown ) => Promise< void >;
	refreshAnalysis: () => void;
}

export type SeoStore = StoreApi< SeoState >;

export function createSeoStore(): SeoStore {
	return createStore< SeoState >()( ( set, get ) => ( {
		open: false,
		focus: null,
		badges: readBadges(),
		analysis: null,
		analysisVersion: null,
		analyzing: false,
		analysisError: null,
		refreshSeq: 0,
		data: null,
		loading: false,
		dataError: null,
		saving: false,
		featured: null,

		openPanel: ( field ) => {
			const editor = getEditorStore().getState();
			
			if ( editor.structureOpen ) {
				editor.toggleStructure();
			}
			if ( editor.statsOpen ) {
				editor.toggleStats();
			}
			set( {
				open: true,
				focus: field
					? { field, seq: ( get().focus?.seq ?? 0 ) + 1 }
					: get().focus,
			} );
			if ( ! get().data && ! get().loading ) {
				void get().loadData();
			}
		},
		closePanel: () => set( { open: false } ),
		togglePanel: () =>
			get().open ? get().closePanel() : get().openPanel(),
		toggleBadges: () => {
			const badges = ! get().badges;
			set( { badges } );
			try {
				window.localStorage.setItem( BADGES_KEY, badges ? '1' : '0' );
			} catch {}
		},
		loadData: async () => {
			set( { loading: true, dataError: null } );
			try {
				const [ data, featured ] = await Promise.all( [
					seoApi.get( getEditorStore().getState().postId ),
					readFeatured(),
				] );
				set( { data, featured, loading: false } );
			} catch ( error ) {
				set( {
					loading: false,
					dataError:
						error instanceof Error
							? error.message
							: String( error ),
				} );
			}
		},
		saveGuestField: async ( path, value ) => {
			const data = get().data;
			if ( ! data ) {
				return;
			}
			const editor = getEditorStore();
			set( { saving: true } );
			try {
				const saved = await seoApi.save(
					editor.getState().postId,
					guestFieldsPatch( data.fields, path, value )
				);
				set( { data: saved, saving: false } );
				editor.getState().showNotice(
					sprintf(
						/* translators: %s: SEO plugin name, e.g. Yoast SEO. */
						__( 'Saved in %s', 'blubiq' ),
						data.mode.pluginName
					)
				);
				get().refreshAnalysis();
			} catch ( error ) {
				set( { saving: false } );
				
				editor.setState( {
					error:
						error instanceof Error
							? error.message
							: String( error ),
				} );
			}
		},
		refreshAnalysis: () => set( { refreshSeq: get().refreshSeq + 1 } ),
	} ) );
}

let current: SeoStore | null = null;





onPageMetaSaved( ( restPath, meta ) => {
	const store = current;
	if ( ! store || restPath !== pageRestPath() ) {
		return;
	}
	store.setState( { featured: featuredOf( meta ) } );
	if ( store.getState().data && ! store.getState().loading ) {
		void store.getState().loadData();
		store.getState().refreshAnalysis();
	}
} );

 
export function getSeoStore(): SeoStore {
	current ??= createSeoStore();
	return current;
}

 
export function setSeoStore( store: SeoStore | null ): void {
	current = store;
}

export function useSeoStore< T >( selector: ( state: SeoState ) => T ): T {
	return useStore( getSeoStore(), selector );
}

 
export const seoConfig = (): SeoEditorConfig | null =>
	editorConfig()?.seo ?? null;

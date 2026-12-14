





import { createStore, type StoreApi } from 'zustand/vanilla';
import { useStore } from 'zustand';
import { __ } from '../i18n';
import { area } from '../api/current';
import { getEditorStore } from '../store';
import type { MentionUser } from '../ui/mentions';

export interface Note {
	id: string;
	 
	node: string;
	html: string;
	author: number;
	authorName: string;
	authorAvatar: string;
	created: number;
	updated: number;
	 
	mentions: number[];
	 
	done: boolean;
	 
	bulk: boolean;
}

export type NoteUser = MentionUser;

 
const notesApi = area( 'notes' );

interface NotesState {
	notes: Note[];
	users: NoteUser[];
	me: number;
	loaded: boolean;
	 
	shown: boolean;
	 
	openFor: string | null;
	busy: boolean;
	load: () => Promise< void >;
	open: ( node: string | null ) => void;
	setShown: ( shown: boolean ) => void;
	add: ( node: string, html: string ) => Promise< boolean >;
	edit: ( id: string, html: string ) => Promise< boolean >;
	setDone: ( id: string, done: boolean ) => Promise< void >;
	remove: ( id: string, images: boolean ) => Promise< void >;
	markAll: ( read: boolean ) => Promise< void >;
	clear: ( images: boolean ) => Promise< { images: number; kept: number } >;
}

const SHOWN_KEY = 'blubiq:notes-shown';

function readShown(): boolean {
	try {
		return window.localStorage.getItem( SHOWN_KEY ) !== '0';
	} catch {
		return true;
	}
}

const postId = () => getEditorStore().getState().postId;

 
const notice = ( text: string ) =>
	getEditorStore().getState().showNotice( text );

const failed = ( error: unknown ) =>
	notice(
		( error as { message?: string } )?.message ||
			__( 'The notes weren’t saved: try again.', 'blubiq' )
	);

export function createNotesStore(): StoreApi< NotesState > {
	return createStore< NotesState >()( ( set, get ) => {
		 
		const replace = ( note: Note ) =>
			set( {
				notes: get().notes.map( ( item ) =>
					item.id === note.id ? note : item
				),
			} );
		return {
			notes: [],
			users: [],
			me: 0,
			loaded: false,
			shown: readShown(),
			openFor: null,
			busy: false,
			load: async () => {
				try {
					const data = await notesApi.list( postId() );
					set( { ...data, loaded: true } );
				} catch {
					set( { loaded: true } );
				}
			},
			open: ( node ) => set( { openFor: node } ),
			setShown: ( shown ) => {
				set( { shown } );
				try {
					window.localStorage.setItem( SHOWN_KEY, shown ? '1' : '0' );
				} catch {
					
				}
			},
			add: async ( node, html ) => {
				set( { busy: true } );
				try {
					const note = await notesApi.add( postId(), node, html );
					set( { notes: [ ...get().notes, note ] } );
					return true;
				} catch ( error ) {
					failed( error );
					return false;
				} finally {
					set( { busy: false } );
				}
			},
			edit: async ( id, html ) => {
				try {
					replace( await notesApi.update( postId(), id, { html } ) );
					return true;
				} catch ( error ) {
					failed( error );
					return false;
				}
			},
			setDone: async ( id, done ) => {
				
				set( {
					notes: get().notes.map( ( item ) =>
						item.id === id ? { ...item, done, bulk: false } : item
					),
				} );
				try {
					replace( await notesApi.update( postId(), id, { done } ) );
				} catch ( error ) {
					failed( error );
					void get().load();
				}
			},
			remove: async ( id, images ) => {
				try {
					const data = await notesApi.remove(
						postId(),
						id,
						!! images
					);
					set( { notes: data.notes } );
				} catch ( error ) {
					failed( error );
				}
			},
			markAll: async ( read ) => {
				try {
					const data = await notesApi.markAll( postId(), read );
					set( { notes: data.notes } );
				} catch ( error ) {
					failed( error );
				}
			},
			clear: async ( images ) => {
				try {
					const data = await notesApi.clear( postId(), !! images );
					set( { notes: data.notes, openFor: null } );
					return { images: data.images, kept: data.kept };
				} catch ( error ) {
					failed( error );
					return { images: 0, kept: 0 };
				}
			},
		};
	} );
}

let current: StoreApi< NotesState > | null = null;

export function getNotesStore(): StoreApi< NotesState > {
	current ??= createNotesStore();
	return current;
}

 
export function setNotesStore( store: StoreApi< NotesState > | null ): void {
	current = store;
}

export function useNotesStore< T >( selector: ( state: NotesState ) => T ): T {
	return useStore( getNotesStore(), selector );
}








export function notesOf(
	notes: Note[],
	node: string,
	rootId?: string
): Note[] {
	const isRoot = node === '' || node === rootId;
	return notes.filter( ( note ) =>
		isRoot ? note.node === '' || note.node === rootId : note.node === node
	);
}






export function openByNode( notes: Note[] ): Map< string, number > {
	const out = new Map< string, number >();
	for ( const note of notes ) {
		if ( ! note.done ) {
			out.set( note.node, ( out.get( note.node ) ?? 0 ) + 1 );
		}
	}
	return out;
}






export const allMarkedRead = ( notes: Note[] ): boolean =>
	notes.length > 0 &&
	notes.every( ( note ) => note.done ) &&
	notes.some( ( note ) => note.bulk );

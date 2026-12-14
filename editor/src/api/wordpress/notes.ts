


import { request } from './request';
import type { Note, NoteUser } from '../../notes/store';
import type { DocumentId } from '../types';

export const wpNotesApi = {
	 
	list: ( postId: DocumentId ) =>
		request< { notes: Note[]; users: NoteUser[]; me: number } >(
			`/notes/${ postId }`
		),
	add: ( postId: DocumentId, node: string, html: string ) =>
		request< Note >( `/notes/${ postId }`, {
			method: 'POST',
			data: { node, html },
		} ),
	 
	update: (
		postId: DocumentId,
		id: string,
		fields: { html?: string; done?: boolean }
	) =>
		request< Note >( `/notes/${ postId }/${ id }`, {
			method: 'PATCH',
			data: fields,
		} ),
	 
	remove: ( postId: DocumentId, id: string, images: boolean ) =>
		request< { notes: Note[] } >(
			`/notes/${ postId }/${ id }${ images ? '?images=1' : '' }`,
			{ method: 'DELETE' }
		),
	markAll: ( postId: DocumentId, read: boolean ) =>
		request< { notes: Note[] } >( `/notes/${ postId }/read`, {
			method: 'POST',
			data: { read },
		} ),
	clear: ( postId: DocumentId, images: boolean ) =>
		request< { notes: Note[]; images: number; kept: number } >(
			`/notes/${ postId }${ images ? '?images=1' : '' }`,
			{ method: 'DELETE' }
		),
};

 
export type NotesApi = typeof wpNotesApi;

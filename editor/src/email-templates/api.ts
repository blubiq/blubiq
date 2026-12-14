



import apiFetch from '@wordpress/api-fetch';
import { __ } from '../i18n';
import type {
	AbTestSummary,
	Assignments,
	IndexData,
	TemplateData,
} from './types';

let base = '/blubiq/v1/email-templates';






export function setNamespace( namespace: string ): void {
	base = `/${ namespace.replace( /^\/|\/$/g, '' ) }/email-templates`;
}

export const emailApi = {
	index: () => apiFetch< IndexData >( { path: base } ),
	 
	create: ( title: string ) =>
		apiFetch< TemplateData >( {
			path: base,
			method: 'POST',
			data: { title },
		} ),
	 
	importFile: ( data: unknown, title: string ) =>
		apiFetch< TemplateData >( {
			path: `${ base }/import`,
			method: 'POST',
			data: { data, title },
		} ),
	 
	duplicate: ( from: number, title: string ) =>
		apiFetch< TemplateData >( {
			path: base,
			method: 'POST',
			data: { title, from },
		} ),
	rename: ( id: number, title: string ) =>
		apiFetch< TemplateData >( {
			path: `${ base }/${ id }`,
			method: 'PUT',
			data: { title },
		} ),
	 
	translate: ( id: number, language: string ) =>
		apiFetch< { postId: number; editUrl: string } >( {
			path: `/blubiq/v1/translate/posts/${ id }/translations`,
			method: 'POST',
			data: { language },
		} ),
	 
	abCreate: ( id: number ) =>
		apiFetch< AbTestSummary >( {
			path: `${ base }/${ id }/ab`,
			method: 'POST',
		} ),
	abUpdate: (
		id: number,
		data: Partial< Pick< AbTestSummary, 'split' | 'metric' > > & {
			status?: 'running' | 'stopped';
		}
	) =>
		apiFetch< AbTestSummary >( {
			path: `${ base }/${ id }/ab`,
			method: 'PUT',
			data,
		} ),
	abApply: ( id: number ) =>
		apiFetch< { applied: boolean } >( {
			path: `${ base }/${ id }/ab/apply`,
			method: 'POST',
		} ),
	abRemove: ( id: number ) =>
		apiFetch< { removed: boolean } >( {
			path: `${ base }/${ id }/ab`,
			method: 'DELETE',
		} ),
	remove: ( id: number ) =>
		apiFetch< { deleted: boolean } >( {
			path: `${ base }/${ id }`,
			method: 'DELETE',
		} ),
	assign: ( assignments: Assignments ) =>
		apiFetch< Assignments >( {
			path: `${ base }/assignments`,
			method: 'PUT',
			data: assignments,
		} ),
	test: ( id: number, email: string, to: string ) =>
		apiFetch< { sent: boolean; to: string } >( {
			path: `${ base }/${ id }/test`,
			method: 'POST',
			data: { email, to },
		} ),
};







export function errorText( error: unknown, fallback?: string ): string {
	const message = ( error as { message?: string } )?.message;
	return message || fallback || __( 'Something went wrong.', 'blubiq' );
}

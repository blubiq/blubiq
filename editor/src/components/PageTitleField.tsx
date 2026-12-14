import { useState } from 'react';
import { __ } from '../i18n';
import type { Api } from '../api/types';
import { DebouncedText } from '../inspector/DebouncedText';
import { getEditorStore, useEditorStore } from '../store';

 
export function titleError( value: string ): string | null {
	return value.trim() ? null : __( 'Write the page title.', 'blubiq' );
}





export async function saveTitle(
	api: Pick< Api, 'savePostTitle' >,
	restPath: string,
	next: string,
	previous: string,
	show: ( title: string ) => void
): Promise< boolean > {
	
	if ( ! api.savePostTitle ) {
		return false;
	}
	show( next.trim() );
	try {
		show( await api.savePostTitle( restPath, next.trim() ) );
		return true;
	} catch {
		show( previous );
		return false;
	}
}







export function PageTitleField( { restPath }: { restPath: string } ) {
	const api = useEditorStore( ( s ) => s.api );
	const title = useEditorStore( ( s ) => s.postTitle );
	const setPostTitle = useEditorStore( ( s ) => s.setPostTitle );
	const refreshCanvas = useEditorStore( ( s ) => s.refreshCanvas );
	const showNotice = useEditorStore( ( s ) => s.showNotice );
	const [ saving, setSaving ] = useState( false );

	const change = async ( next: string ) => {
		setSaving( true );
		
		const untrack = getEditorStore()
			.getState()
			.trackEdit( () => {} );
		const saved = await saveTitle(
			api,
			restPath,
			next,
			title,
			setPostTitle
		);
		untrack();
		setSaving( false );
		if ( saved ) {
			refreshCanvas();
		} else {
			showNotice( __( 'Title not saved: try again.', 'blubiq' ) );
		}
	};

	return (
		<DebouncedText
			label={ __( 'Title', 'blubiq' ) }
			value={ title }
			validate={ titleError }
			help={ saving ? __( 'Saving…', 'blubiq' ) : undefined }
			onChange={ ( next ) => void change( next ) }
		/>
	);
}

import { useState } from 'react';

import { __, _x } from '../i18n';
import type { EditorConfig } from '../config';
import { useEditorStore } from '../store';
import { Select } from '../ui/Select';
import { LAYOUT_EVENT } from './PageOptionsFields';
import { method } from '../api/current';






export function PageLayoutField( {
	layout,
}: {
	layout: NonNullable< EditorConfig[ 'pageLayout' ] >;
} ) {
	const api = useEditorStore( ( s ) => s.api );
	const refreshCanvas = useEditorStore( ( s ) => s.refreshCanvas );
	const showNotice = useEditorStore( ( s ) => s.showNotice );
	const [ value, setValue ] = useState( layout.value );
	const [ saving, setSaving ] = useState( false );

	const change = async ( next: string ) => {
		const previous = value;
		setValue( next );
		setSaving( true );
		try {
			await method( api, 'setPageTemplate' )( layout.restPath, next );
			
			layout.value = next;
			
			window.dispatchEvent(
				new CustomEvent( LAYOUT_EVENT, { detail: next } )
			);
			refreshCanvas();
		} catch {
			setValue( previous );
			showNotice( __( 'Layout not saved: try again.', 'blubiq' ) );
		} finally {
			setSaving( false );
		}
	};

	return (
		<Select
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			label={ _x( 'Layout', 'page layout field', 'blubiq' ) }
			help={ __(
				'Full width: header, footer and full-width content, with no side columns. Canvas: only the page content, for landing pages. The title is shown or hidden with “Show the title”.',
				'blubiq'
			) }
			value={ value }
			options={ layout.options }
			disabled={ saving }
			onChange={ ( next ) => void change( next ) }
		/>
	);
}

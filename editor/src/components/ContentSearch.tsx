




import { useEffect, useState } from 'react';
import { TextControl } from '../ui/TextControl';
import { __ } from '../i18n';
import { useEditorStore } from '../store';
import './conditions-modal.css';

 
export function ContentSearch( {
	onPick,
	label,
}: {
	onPick: ( id: number, title: string ) => void;
	label?: string;
} ) {
	const api = useEditorStore( ( s ) => s.api );
	const [ query, setQuery ] = useState( '' );
	const [ results, setResults ] = useState<
		{ id: number; title: string; subtype: string }[]
	>( [] );
	useEffect( () => {
		if ( query.trim().length < 2 ) {
			setResults( [] );
			return;
		}
		const timer = setTimeout(
			() =>
				api
					.searchContent( query )
					.then( setResults )
					.catch( () => {} ),
			300
		);
		return () => clearTimeout( timer );
	}, [ api, query ] );
	return (
		<div className="zz-conditions__search">
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ label ?? __( 'Search a page or post', 'blubiq' ) }
				value={ query }
				onChange={ setQuery }
			/>
			<ul className="zz-conditions__results">
				{ results.map( ( item ) => (
					<li key={ item.id }>
						<button
							type="button"
							onClick={ () => onPick( item.id, item.title ) }
						>
							{ item.title }
							<span>{ item.subtype }</span>
						</button>
					</li>
				) ) }
			</ul>
		</div>
	);
}

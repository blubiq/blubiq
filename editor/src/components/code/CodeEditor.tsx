import { useEffect, useRef, useState } from 'react';
import { __ } from '../../i18n';
import type { Language } from './codemirror';
import { Skeleton } from '../../ui/Loader';

type CodeMirrorModule = typeof import( './codemirror' );
type View = ReturnType< CodeMirrorModule[ 'createEditor' ] >;

let loading: Promise< CodeMirrorModule > | null = null;


const load = () =>
	( loading ??= import(
		  './codemirror'
	) );

interface CodeEditorProps {
	value: string;
	language: Language;
	label: string;
	onChange: ( value: string ) => void;
}

 
export function CodeEditor( {
	value,
	language,
	label,
	onChange,
}: CodeEditorProps ) {
	const host = useRef< HTMLDivElement >( null );
	const view = useRef< View | null >( null );
	const onChangeRef = useRef( onChange );
	onChangeRef.current = onChange;
	const [ failed, setFailed ] = useState( false );
	const [ ready, setReady ] = useState( false );

	useEffect( () => {
		let cancelled = false;
		load()
			.then( ( cm ) => {
				if ( cancelled || ! host.current ) {
					return;
				}
				view.current = cm.createEditor(
					host.current,
					value,
					language,
					label,
					( next ) => onChangeRef.current( next )
				);
				setReady( true );
			} )
			.catch( () => setFailed( true ) );
		return () => {
			cancelled = true;
			view.current?.destroy();
			view.current = null;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps -- Solo il testo iniziale: poi lo allinea l'effetto sotto.
	}, [ language, label ] );

	
	useEffect( () => {
		const current = view.current;
		if ( current && current.state.doc.toString() !== value ) {
			current.dispatch( {
				changes: {
					from: 0,
					to: current.state.doc.length,
					insert: value,
				},
			} );
		}
	}, [ value ] );

	return (
		<div className="zz-code">
			{ ! ready && failed && (
				<p className="zz-code__status">
					{ __( 'Could not load the code editor.', 'blubiq' ) }
				</p>
			) }
			{ ! ready && ! failed && (
				<Skeleton
					shape="lines"
					count={ 8 }
					label={ __( 'Loading the editor…', 'blubiq' ) }
				/>
			) }
			<div className="zz-code__host" ref={ host } />
		</div>
	);
}

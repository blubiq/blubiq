




import { useEffect, useState } from 'react';
import './full-screen.css';






export function useFullScreen(
	root: { current: HTMLElement | null },
	blocked = false
): { full: boolean; setFull: ( full: boolean ) => void } {
	const [ full, setFull ] = useState( false );

	useEffect( () => {
		if ( ! full ) {
			return undefined;
		}
		const onKey = ( event: KeyboardEvent ) => {
			if ( event.key === 'Escape' && ! blocked ) {
				event.stopPropagation();
				setFull( false );
			}
		};
		document.addEventListener( 'keydown', onKey, true );
		return () => document.removeEventListener( 'keydown', onKey, true );
	}, [ full, blocked ] );

	useEffect( () => {
		if ( ! full ) {
			return undefined;
		}
		const marked: HTMLElement[] = [];
		let node = root.current?.parentElement ?? null;
		while ( node && node !== node.ownerDocument.body ) {
			const style =
				node.ownerDocument.defaultView?.getComputedStyle( node );
			if (
				style &&
				( style.transform !== 'none' ||
					style.filter !== 'none' ||
					style.perspective !== 'none' ||
					/paint|layout|strict|content/.test( style.contain ) ||
					/transform|filter/.test( style.willChange ) )
			) {
				node.setAttribute( 'data-zz-rt-unclip', '' );
				marked.push( node );
			}
			node = node.parentElement;
		}
		return () =>
			marked.forEach( ( item ) =>
				item.removeAttribute( 'data-zz-rt-unclip' )
			);
	}, [ full, root ] );

	return { full, setFull };
}

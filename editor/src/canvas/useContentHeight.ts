






import { useEffect, useState } from 'react';







export const contentHeight = ( doc: Document ): number =>
	doc.documentElement.getBoundingClientRect().height;





export function useContentHeight( doc: Document | null ): number | null {
	const [ height, setHeight ] = useState< number | null >( null );
	useEffect( () => {
		setHeight( null );
		const view = doc?.defaultView as
			| ( Window & { ResizeObserver?: typeof ResizeObserver } )
			| null
			| undefined;
		if ( ! doc || ! view ) {
			return undefined;
		}
		const update = () => {
			
			if ( doc.documentElement ) {
				setHeight( Math.ceil( contentHeight( doc ) ) );
			}
		};
		update();
		const Observer = view.ResizeObserver ?? ResizeObserver;
		const observer = new Observer( update );
		observer.observe( doc.documentElement );
		if ( doc.body ) {
			observer.observe( doc.body );
		}
		return () => observer.disconnect();
	}, [ doc ] );
	return height;
}

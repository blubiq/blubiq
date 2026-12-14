





import { useEffect, useState } from 'react';
import { canvasNode } from '../canvas/frame';
import type { Side } from './Dimensions';

export interface CanvasDefaults {
	padding?: Record< Side, string >;
	'border.width'?: string;
	radius?: string;
}

 
function length( value: string ): string | undefined {
	const amount = parseFloat( value );
	if ( ! Number.isFinite( amount ) ) {
		return undefined;
	}
	const unit = value.trim().endsWith( '%' ) ? '%' : 'px';
	return `${ Number( amount.toFixed( 2 ) ) }${ unit }`;
}

 
export function readDefaults( style: CSSStyleDeclaration ): CanvasDefaults {
	const defaults: CanvasDefaults = {};
	const padding = {
		top: length( style.paddingTop ),
		right: length( style.paddingRight ),
		bottom: length( style.paddingBottom ),
		left: length( style.paddingLeft ),
	};
	if ( Object.values( padding ).every( ( side ) => side !== undefined ) ) {
		defaults.padding = padding as Record< Side, string >;
	}
	
	const border =
		style.borderTopStyle === 'none' || style.borderTopStyle === 'hidden'
			? '0px'
			: length( style.borderTopWidth );
	if ( border ) {
		defaults[ 'border.width' ] = border;
	}
	
	const corners = [
		style.borderTopLeftRadius,
		style.borderTopRightRadius,
		style.borderBottomRightRadius,
		style.borderBottomLeftRadius,
	].map( ( each ) => length( each ) );
	if ( corners.every( Boolean ) ) {
		defaults.radius = corners.every( ( each ) => each === corners[ 0 ] )
			? corners[ 0 ]
			: corners.join( ' ' );
	}
	return defaults;
}

const same = ( a: CanvasDefaults, b: CanvasDefaults ) =>
	JSON.stringify( a ) === JSON.stringify( b );









export function useCanvasDefaults(
	id: string,
	refresh: unknown[]
): CanvasDefaults {
	const [ defaults, setDefaults ] = useState< CanvasDefaults >( {} );
	useEffect( () => {
		const doc =
			document.querySelector< HTMLIFrameElement >(
				'.zz-canvas__frame'
			)?.contentDocument;
		const view = doc?.defaultView;
		if ( ! doc?.body || ! view ) {
			return;
		}
		const read = () => {
			const el = canvasNode( id );
			if ( el ) {
				const next = readDefaults( view.getComputedStyle( el ) );
				setDefaults( ( prev ) => ( same( prev, next ) ? prev : next ) );
			}
		};
		let frame = 0;
		const soon = () => {
			view.cancelAnimationFrame( frame );
			frame = view.requestAnimationFrame( read );
		};
		read();
		
		const observer = new MutationObserver( soon );
		observer.observe( doc.body, { childList: true, subtree: true } );
		view.addEventListener( 'resize', soon );
		return () => {
			observer.disconnect();
			view.removeEventListener( 'resize', soon );
			view.cancelAnimationFrame( frame );
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps -- refresh è l'elenco dei valori da seguire.
	}, [ id, ...refresh ] );
	return defaults;
}

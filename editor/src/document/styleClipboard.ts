










import type { DocNode, Operation } from '../api/types';

const KEY = 'blubiq:style-clipboard';

 
export const CLIPBOARD_EVENT = 'zz-clipboard';

 
const OWN = [ 'customCss', 'customJs', 'visibility', 'motion' ];

 
const LAYOUT = [
	'gap',
	'direction',
	'wrap',
	'justify',
	'align',
	'contentWidth',
	'shapes',
];

const isLayout = ( type: string ) => type === 'section' || type === 'container';

export interface CopiedStyle {
	type: string;
	style: Record< string, unknown >;
}

 
export function announceClipboard(): void {
	window.dispatchEvent( new Event( CLIPBOARD_EVENT ) );
}






export function styleOf( node: DocNode ): Record< string, unknown > {
	const style = { ...( ( node.style ?? {} ) as Record< string, unknown > ) };
	OWN.forEach( ( key ) => delete style[ key ] );
	return JSON.parse( JSON.stringify( style ) );
}






export function copyStyle( node: DocNode ): void {
	try {
		window.localStorage.setItem(
			KEY,
			JSON.stringify( {
				type: node.type,
				style: styleOf( node ),
				copiedAt: Date.now(),
			} )
		);
	} catch {
		
	}
	announceClipboard();
}

 
export function readStyle(): CopiedStyle | null {
	try {
		const data = JSON.parse( window.localStorage.getItem( KEY ) ?? 'null' );
		return data && typeof data.type === 'string' && data.style
			? { type: data.type, style: data.style }
			: null;
	} catch {
		return null;
	}
}






export function hasStyle( node: DocNode ): boolean {
	return Object.keys( styleOf( node ) ).length > 0;
}








export function pasteStyleOperation(
	node: DocNode,
	copied: CopiedStyle
): Operation | null {
	const layout = isLayout( node.type ) && isLayout( copied.type );
	const wanted = Object.entries( copied.style ).filter(
		( [ key ] ) =>
			! OWN.includes( key ) && ( layout || ! LAYOUT.includes( key ) )
	);
	
	const keepsLayout = isLayout( node.type ) && ! layout;
	const unset = Object.keys( styleOf( node ) )
		.filter(
			( key ) =>
				! ( key in copied.style ) &&
				! ( keepsLayout && LAYOUT.includes( key ) )
		)
		.map( ( key ) => `style.${ key }` );
	if ( ! wanted.length && ! unset.length ) {
		return null;
	}
	const set = Object.fromEntries(
		wanted.map( ( [ key, value ] ) => [ `style.${ key }`, value ] )
	);
	return {
		op: 'update',
		nodeId: node.id,
		...( wanted.length ? { set } : {} ),
		...( unset.length ? { unset } : {} ),
	};
}







export function resetStyleOperation( node: DocNode ): Operation | null {
	const unset = Object.keys( styleOf( node ) ).map(
		( key ) => `style.${ key }`
	);
	return unset.length ? { op: 'update', nodeId: node.id, unset } : null;
}














 
export interface MotionData {
	order: string[];
	editor: string;
}

 
export type PageMove =
	'zz-down' | 'zz-up' | 'zz-same' | 'zz-into-editor' | 'zz-out-of-editor';

declare global {
	interface Window {
		blubiqMotion?: MotionData;
	}
}

 
const KEY = 'blubiq:page-from';






export function pageOf( href: string ): string {
	try {
		return new URL( href, 'http://x/' ).searchParams.get( 'page' ) ?? '';
	} catch {
		return '';
	}
}








export function pageMove(
	from: string,
	to: string,
	data: MotionData
): PageMove {
	if ( from === to ) {
		return 'zz-same';
	}
	if ( to === data.editor ) {
		return 'zz-into-editor';
	}
	if ( from === data.editor ) {
		return 'zz-out-of-editor';
	}
	const a = data.order.indexOf( from );
	const b = data.order.indexOf( to );
	return a >= 0 && b >= 0 && b < a ? 'zz-up' : 'zz-down';
}






export function arrive( doc: Document ): void {
	doc.documentElement.classList.add( 'zz-arrive' );
}

 
function take( win: Window ): string {
	try {
		const from = win.sessionStorage.getItem( KEY ) ?? '';
		win.sessionStorage.removeItem( KEY );
		return from;
	} catch {
		return '';
	}
}








export function installPageMotion( win: Window = window ): void {
	const here = pageOf( win.location.href );
	win.addEventListener( 'pageswap', () => {
		try {
			win.sessionStorage.setItem( KEY, here );
		} catch {
			
		}
	} );
	if ( ! Reflect.has( win, 'onpagereveal' ) ) {
		arrive( win.document );
		return;
	}
	win.addEventListener( 'pagereveal', ( event ) => {
		const transition = ( event as PageRevealEvent ).viewTransition;
		if ( ! transition ) {
			take( win );
			arrive( win.document );
			return;
		}
		const from = take( win );
		const data = win.blubiqMotion;
		if ( data ) {
			transition.types?.add( pageMove( from, here, data ) );
		}
	} );
}

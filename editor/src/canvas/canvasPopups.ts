








import {
	initPopup,
	type PopupControl,
	storageKey,
} from '../../../runtime/src/popup';

const controls = new WeakMap< Document, Map< number, PopupControl > >();






export function popupOfTarget( target: EventTarget | null ): number | null {
	const el = target as Element | null;
	const link =
		el && typeof el.closest === 'function'
			? el.closest< HTMLAnchorElement >( 'a[href*="#zz-popup-"]' )
			: null;
	const match = /#zz-popup-(\d+)$/.exec( link?.getAttribute( 'href' ) ?? '' );
	return match ? Number( match[ 1 ] ) : null;
}






export function insidePopup( target: EventTarget | null ): boolean {
	const el = target as Element | null;
	return (
		!! el &&
		typeof el.closest === 'function' &&
		
		!! el.closest( 'dialog[data-zz-popup], .zz-lb' )
	);
}








export function openCanvasPopup( doc: Document, id: number ): boolean {
	const view = doc.defaultView;
	const dialog = doc.getElementById(
		`zz-popup-${ id }`
	) as HTMLDialogElement | null;
	if ( ! view || ! dialog || typeof dialog.showModal !== 'function' ) {
		return false;
	}
	let map = controls.get( doc );
	if ( ! map ) {
		map = new Map();
		controls.set( doc, map );
	}
	let control = map.get( id );
	if ( ! control ) {
		control = initPopup( dialog, view );
		map.set( id, control );
	}
	control.open();
	try {
		view.localStorage.removeItem( storageKey( id ) );
		view.sessionStorage.removeItem( storageKey( id ) );
	} catch {}
	return true;
}

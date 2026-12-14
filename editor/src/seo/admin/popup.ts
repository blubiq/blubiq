








 
const CLOSE_MS = 120;

export interface Popup {
	 
	panel: HTMLElement;
	isOpen: () => boolean;
	open: ( anchor: HTMLElement ) => void;
	close: () => void;
	 
	place: () => void;
}






export function createPopup( className: string ): Popup {
	const root = document.createElement( 'div' );
	root.className = `zz-select zz-seo-float ${ className }`;
	root.hidden = true;
	const panel = document.createElement( 'div' );
	panel.className = 'zz-select__panel';
	root.append( panel );
	document.body.append( root );

	let anchor: HTMLElement | null = null;
	let closing: ReturnType< typeof setTimeout > | undefined;

	const place = () => {
		if ( ! anchor || root.hidden ) {
			return;
		}
		const box = anchor.getBoundingClientRect();
		const screen = document.documentElement.clientWidth;
		const width = Math.min( Math.max( box.width, 300 ), 460, screen - 16 );
		const left = Math.max( 8, Math.min( box.left, screen - width - 8 ) );
		panel.style.width = `${ width }px`;
		panel.style.left = `${ left }px`;
		const height = panel.offsetHeight;
		const below = window.innerHeight - box.bottom - 14;
		const above = box.top - 14;
		const up = height > below && above > below;
		panel.style.top = `${ up ? box.top - 6 - height : box.bottom + 6 }px`;
		root.classList.toggle( 'is-above', up );
	};

	const onMove = () => place();

	return {
		panel,
		isOpen: () => ! root.hidden && ! closing,
		open( target ) {
			clearTimeout( closing );
			closing = undefined;
			panel.classList.remove( 'is-closing' );
			anchor = target;
			if ( root.hidden ) {
				root.hidden = false;
				window.addEventListener( 'scroll', onMove, true );
				window.addEventListener( 'resize', onMove );
			}
			place();
		},
		close() {
			if ( root.hidden || closing ) {
				return;
			}
			window.removeEventListener( 'scroll', onMove, true );
			window.removeEventListener( 'resize', onMove );
			panel.classList.add( 'is-closing' );
			closing = setTimeout( () => {
				root.hidden = true;
				panel.classList.remove( 'is-closing' );
				closing = undefined;
			}, CLOSE_MS );
		},
		place,
	};
}

let uid = 0;






export const newId = ( prefix: string ): string => `${ prefix }-${ ++uid }`;








export function notify( field: HTMLElement ): void {
	field.dispatchEvent( new Event( 'input', { bubbles: true } ) );
	field.dispatchEvent( new Event( 'change', { bubbles: true } ) );
}

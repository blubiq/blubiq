





import { __ } from '../../i18n';
import { attr, el } from './controls';
import { icon, type IconDraw } from './icons';

export interface MenuItem {
	label: string;
	 
	value?: string;
	 
	panel?: string;
	 
	checked?: boolean;
	 
	run?: () => void;
}

export interface MenuPanel {
	title: string;
	items: MenuItem[];
}

export interface Menu {
	 
	open: ( panel?: string, from?: HTMLElement ) => void;
	close: ( focusBack?: boolean ) => void;
	isOpen: () => boolean;
	 
	refresh: () => void;
}

export function createMenu(
	root: HTMLElement,
	fallback: HTMLElement,
	panels: ( name: string ) => MenuPanel,
	onToggle: ( open: boolean ) => void,
	signal: AbortSignal,
	draw: IconDraw = icon
): Menu {
	let current = '';
	let opener: HTMLElement = fallback;
	let items: HTMLButtonElement[] = [];

	const focusAt = ( index: number ) => {
		const count = items.length;
		items[ ( ( index % count ) + count ) % count ]?.focus( {
			preventScroll: true,
		} );
	};

	const render = ( name: string, focus: number | null ) => {
		current = name;
		const panel = panels( name );
		root.textContent = '';
		attr( root, 'aria-label', panel.title );
		items = [];
		const add = ( role: string, names = 'btn item' ) => {
			const item = el( 'button', names, root );
			item.type = 'button';
			item.tabIndex = -1;
			attr( item, 'role', role );
			items.push( item );
			return item;
		};
		if ( name !== 'root' ) {
			const back = add( 'menuitem', 'btn item back' );
			back.innerHTML = draw( 'back' );
			el( 'span', 'item-label', back ).textContent = panel.title;
			attr( back, 'aria-label', __( 'Back', 'blubiq' ) );
			back.addEventListener( 'click', () => {
				const from = panels( 'root' ).items.findIndex(
					( item ) => item.panel === name
				);
				render( 'root', Math.max( 0, from ) );
			} );
		}
		let checked = -1;
		for ( const item of panel.items ) {
			const node = add( item.panel ? 'menuitem' : 'menuitemradio' );
			if ( item.panel ) {
				attr( node, 'aria-haspopup', 'menu' );
			} else {
				attr( node, 'aria-checked', String( !! item.checked ) );
				node.innerHTML = draw( 'check' );
				if ( item.checked ) {
					checked = items.length - 1;
				}
			}
			el( 'span', 'item-label', node ).textContent = item.label;
			if ( item.value ) {
				el( 'span', 'item-value', node ).textContent = item.value;
			}
			if ( item.panel ) {
				node.insertAdjacentHTML( 'beforeend', draw( 'next' ) );
			}
			node.addEventListener( 'click', () => {
				if ( item.panel ) {
					render( item.panel, -1 );
					return;
				}
				item.run?.();
				close( true );
			} );
		}
		
		if ( focus !== null ) {
			focusAt( focus < 0 ? Math.max( 0, checked ) : focus );
		}
	};

	const open = ( panel = 'root', from: HTMLElement = fallback ) => {
		opener = from;
		const wasOpen = !! current;
		render( panel, panel === 'root' ? 0 : -1 );
		if ( ! wasOpen ) {
			onToggle( true );
		}
	};

	const close = ( focusBack = false ) => {
		if ( ! current ) {
			return;
		}
		const inside = root.contains( root.ownerDocument.activeElement );
		current = '';
		onToggle( false );
		
		if ( focusBack || inside ) {
			opener.focus( { preventScroll: true } );
		}
	};

	root.addEventListener(
		'keydown',
		( e ) => {
			const index = items.indexOf(
				root.ownerDocument.activeElement as HTMLButtonElement
			);
			switch ( e.key ) {
				case 'ArrowDown':
					focusAt( index + 1 );
					break;
				case 'ArrowUp':
					focusAt( index - 1 );
					break;
				case 'Home':
					focusAt( 0 );
					break;
				case 'End':
					focusAt( items.length - 1 );
					break;
				case 'ArrowRight':
					if ( items[ index ]?.getAttribute( 'aria-haspopup' ) ) {
						items[ index ].click();
					}
					break;
				case 'ArrowLeft':
				case 'Backspace':
					if ( current !== 'root' ) {
						items[ 0 ]?.click();
					}
					break;
				case 'Escape':
					close( true );
					break;
				case 'Tab':
					
					close( true );
					return;
				default:
					return;
			}
			e.preventDefault();
			e.stopPropagation();
		},
		{ signal }
	);

	return {
		open,
		close,
		isOpen: () => !! current,
		refresh: () => {
			if ( current ) {
				const index = items.indexOf(
					root.ownerDocument.activeElement as HTMLButtonElement
				);
				render( current, index >= 0 ? index : null );
			}
		},
	};
}

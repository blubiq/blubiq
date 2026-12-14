







import './settings.css';







export function menus( wrap: HTMLElement ): void {
	wrap.querySelectorAll< HTMLElement >( '[data-zz-menu]' ).forEach(
		( menu ) => {
			const toggle =
				menu.querySelector< HTMLButtonElement >( '.zz-menu__toggle' );
			const list = menu.querySelector< HTMLElement >( '.zz-menu__list' );
			
			if ( ! toggle || ! list || menu.dataset.zzMenuReady ) {
				return;
			}
			menu.dataset.zzMenuReady = '1';
			const items = () =>
				Array.from(
					list.querySelectorAll< HTMLElement >( '[role="menuitem"]' )
				);
			const close = ( focus = false ) => {
				list.hidden = true;
				toggle.setAttribute( 'aria-expanded', 'false' );
				if ( focus ) {
					toggle.focus();
				}
			};
			const open = ( index = -1 ) => {
				list.hidden = false;
				list.classList.add( 'zz-pop' );
				toggle.setAttribute( 'aria-expanded', 'true' );
				if ( index >= 0 ) {
					items()[ index ]?.focus();
				}
			};
			toggle.addEventListener( 'click', () => {
				if ( list.hidden ) {
					open();
				} else {
					close();
				}
			} );
			toggle.addEventListener( 'keydown', ( event ) => {
				if ( event.key === 'ArrowDown' ) {
					event.preventDefault();
					open( 0 );
				} else if ( event.key === 'ArrowUp' ) {
					event.preventDefault();
					open( items().length - 1 );
				}
			} );
			list.addEventListener( 'click', ( event ) => {
				if (
					( event.target as HTMLElement ).closest(
						'[role="menuitem"]'
					)
				) {
					
					close();
				}
			} );
			list.addEventListener( 'keydown', ( event ) => {
				const all = items();
				const at = all.indexOf(
					list.ownerDocument.activeElement as HTMLElement
				);
				let next = -1;
				switch ( event.key ) {
					case 'ArrowDown':
						next = ( at + 1 ) % all.length;
						break;
					case 'ArrowUp':
						next = ( at - 1 + all.length ) % all.length;
						break;
					case 'Home':
						next = 0;
						break;
					case 'End':
						next = all.length - 1;
						break;
					case 'Escape':
						event.preventDefault();
						close( true );
						return;
					case 'Tab':
						close();
						return;
					default:
						return;
				}
				event.preventDefault();
				all[ next ]?.focus();
			} );
			document.addEventListener( 'click', ( event ) => {
				if (
					! list.hidden &&
					! menu.contains( event.target as Node )
				) {
					close();
				}
			} );
		}
	);
}







export function deletes( wrap: HTMLElement ): void {
	const dialog = wrap.querySelector< HTMLDialogElement >(
		'#zz-settings-confirm'
	);
	if ( ! dialog || typeof dialog.showModal !== 'function' ) {
		return;
	}
	const form = dialog.querySelector< HTMLFormElement >( 'form' );
	const text = dialog.querySelector< HTMLElement >(
		'[data-zz-confirm-text]'
	);
	wrap.addEventListener( 'click', ( event ) => {
		const button = ( event.target as HTMLElement ).closest< HTMLElement >(
			'[data-zz-delete]'
		);
		if ( ! button || ! form ) {
			return;
		}
		event.preventDefault();
		( form.elements.namedItem( 'op' ) as HTMLInputElement ).value =
			'delete_' + ( button.dataset.zzDelete ?? '' );
		( form.elements.namedItem( 'key' ) as HTMLInputElement ).value =
			button.dataset.zzKey ?? '';
		if ( text ) {
			text.textContent = button.dataset.zzText ?? '';
		}
		dialog.showModal();
	} );
}






export function closers( wrap: HTMLElement ): void {
	wrap.querySelectorAll< HTMLDialogElement >(
		'dialog.zz-settings-dialog'
	).forEach( ( dialog ) => {
		dialog.addEventListener( 'click', ( event ) => {
			if (
				( event.target as HTMLElement ).closest( '[data-zz-close]' )
			) {
				dialog.close();
			}
		} );
	} );
}








export function abilities( wrap: HTMLElement ): void {
	const fieldset = wrap.querySelector< HTMLElement >( '[data-zz-presets]' );
	const base =
		wrap.querySelector< HTMLSelectElement >( '#zz-new-level-base' );
	if ( ! fieldset || ! base ) {
		return;
	}
	let presets: Record< string, string[] > = {};
	try {
		presets = JSON.parse( fieldset.dataset.zzPresets ?? '{}' );
	} catch {
		return;
	}
	const boxes = Array.from(
		fieldset.querySelectorAll< HTMLInputElement >( '[data-zz-ability]' )
	);
	const box = ( name: string ) =>
		boxes.find( ( input ) => input.dataset.zzAbility === name );
	base.addEventListener( 'change', () => {
		const set = presets[ base.value ] ?? [];
		boxes.forEach( ( input ) => {
			input.checked = set.includes( input.dataset.zzAbility ?? '' );
		} );
	} );
	fieldset.addEventListener( 'change', ( event ) => {
		const input = event.target as HTMLInputElement;
		const free = box( 'free_values' );
		const tokens = box( 'tokens' );
		if ( ! free || ! tokens ) {
			return;
		}
		if ( input === free && free.checked ) {
			tokens.checked = true;
		}
		if ( input === tokens && ! tokens.checked ) {
			free.checked = false;
		}
	} );
}










export function svgWarning( wrap: HTMLElement ): void {
	const toggle = wrap.querySelector< HTMLInputElement >(
		'[data-zz-svg-toggle]'
	);
	if ( ! toggle ) {
		return;
	}
	
	const dialog = wrap.querySelector< HTMLDialogElement >( '#zz-svg-warning' );
	toggle.addEventListener( 'change', ( event ) => {
		
		if (
			! event.isTrusted ||
			! toggle.checked ||
			toggle.defaultChecked ||
			! dialog ||
			typeof dialog.showModal !== 'function'
		) {
			return;
		}
		dialog.returnValue = '';
		dialog.showModal();
	} );
	dialog?.addEventListener( 'click', ( event ) => {
		if ( event.target === dialog ) {
			dialog.close( 'cancel' );
		}
	} );
	dialog?.addEventListener( 'close', () => {
		if ( dialog.returnValue !== 'confirm' ) {
			toggle.checked = false;
			
			toggle.dispatchEvent( new Event( 'change', { bubbles: true } ) );
		}
		toggle.focus();
	} );
}

export function initSettings( wrap: HTMLElement ): void {
	menus( wrap );
	abilities( wrap );
	deletes( wrap );
	closers( wrap );
	svgWarning( wrap );
}

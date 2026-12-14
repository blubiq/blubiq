






import { __ } from '../i18n';
import '../ui/copy-block.css';
import { COPY_MS, copyText } from '../ui/CopyButton';
import { fillIcons } from './icons';
import { flashTip } from './tips';






export function copyValue( button: HTMLElement ): string {
	
	if ( button.dataset.zzCopyValue !== undefined ) {
		return button.dataset.zzCopyValue;
	}
	const box = button.closest( '.zz-copy-field, .zz-copy-block' );
	const field = box?.querySelector< HTMLInputElement | HTMLTextAreaElement >(
		'input, textarea'
	);
	return field?.value ?? box?.querySelector( 'pre' )?.textContent ?? '';
}

 
const timers = new WeakMap< HTMLElement, ReturnType< typeof setTimeout > >();







function setIcon( icon: HTMLElement, name: string ): void {
	icon.dataset.zzIcon = name;
	icon.replaceChildren();
	fillIcons( icon.parentElement ?? icon );
}







export function markCopied(
	button: HTMLElement,
	text: string = __( 'Copied', 'blubiq' )
): void {
	const icon = button.querySelector< HTMLElement >( '[data-zz-icon]' );
	if ( ! timers.has( button ) ) {
		button.dataset.zzCopyIcon = icon?.dataset.zzIcon ?? '';
		button.dataset.zzCopyLabel = button.getAttribute( 'aria-label' ) ?? '';
	}
	clearTimeout( timers.get( button ) );
	button.classList.add( 'is-copied', 'zz-copied' );
	if ( icon ) {
		setIcon( icon, 'check' );
	}
	if ( button.hasAttribute( 'aria-label' ) ) {
		button.setAttribute( 'aria-label', text );
	}
	flashTip( button, text, COPY_MS );
	timers.set(
		button,
		setTimeout( () => {
			timers.delete( button );
			button.classList.remove( 'is-copied', 'zz-copied' );
			if ( icon && button.dataset.zzCopyIcon ) {
				setIcon( icon, button.dataset.zzCopyIcon );
			}
			if ( button.dataset.zzCopyLabel ) {
				button.setAttribute( 'aria-label', button.dataset.zzCopyLabel );
			}
		}, COPY_MS )
	);
}

export function initCopyFields(): void {
	document.addEventListener( 'click', ( event ) => {
		const button = ( event.target as HTMLElement ).closest?.< HTMLElement >(
			'[data-zz-copy-field]'
		);
		if ( ! button ) {
			return;
		}
		void copyText( copyValue( button ) ).then( ( ok ) => {
			if ( ok ) {
				markCopied( button );
				return;
			}
			
			button
				.closest( '.zz-copy-field, .zz-copy-block' )
				?.querySelector< HTMLInputElement | HTMLTextAreaElement >(
					'input, textarea'
				)
				?.select();
			flashTip(
				button,
				__(
					'Not copied: select the text and press Ctrl/Cmd+C',
					'blubiq'
				),
				COPY_MS,
				''
			);
		} );
	} );
}

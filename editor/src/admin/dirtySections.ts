








import { __ } from '../i18n';
import '../ui/nav-changes.css';
import { subscribeUnsaved, unsavedWithin } from '../ui/leave-guard';

 
const SKIP = [ '_wpnonce', '_wp_http_referer', 'action' ];






export const SAVED_EVENT = 'zz-savebar-saved';

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const initial = new WeakMap< Field, string >();






export function fieldValue( field: Field ): string {
	if (
		field instanceof HTMLInputElement &&
		( field.type === 'checkbox' || field.type === 'radio' )
	) {
		return field.checked ? '1' : '0';
	}
	if ( field instanceof HTMLSelectElement && field.multiple ) {
		return Array.from( field.selectedOptions )
			.map( ( option ) => option.value )
			.join( ',' );
	}
	return field.value;
}






function fields( root: ParentNode ): Field[] {
	return Array.from(
		root.querySelectorAll< Field >( 'input, select, textarea' )
	).filter(
		( field ) =>
			!! field.name &&
			! SKIP.includes( field.name ) &&
			field.type !== 'file' &&
			field.type !== 'submit' &&
			field.type !== 'button' &&
			!! field.closest( 'form[data-zz-savebar]' )
	);
}






export function rememberFields( root: ParentNode ): void {
	fields( root ).forEach( ( field ) =>
		initial.set( field, fieldValue( field ) )
	);
}







export function panelDirty( panel: HTMLElement | null | undefined ): boolean {
	if ( ! panel ) {
		return false;
	}
	return fields( panel ).some( ( field ) => {
		const start = initial.get( field );
		return start === undefined
			? fieldValue( field ) !== '' && fieldValue( field ) !== '0'
			: start !== fieldValue( field );
	} );
}







export function resetPanel( panel: HTMLElement ): void {
	fields( panel ).forEach( ( field ) => {
		const start = initial.get( field );
		if ( start === undefined || start === fieldValue( field ) ) {
			return;
		}
		if (
			field instanceof HTMLInputElement &&
			( field.type === 'checkbox' || field.type === 'radio' )
		) {
			field.checked = start === '1';
		} else {
			field.value = start;
		}
		
		const form = 'form' in field ? field.form : null;
		if ( form ) {
			form.dataset.zzResetting = '1';
		}
		field.dispatchEvent( new Event( 'input', { bubbles: true } ) );
		field.dispatchEvent( new Event( 'change', { bubbles: true } ) );
		if ( form ) {
			delete form.dataset.zzResetting;
		}
	} );
}






export function markSections( root: ParentNode = document ): void {
	root.querySelectorAll< HTMLElement >( '[data-zz-section]' ).forEach(
		( panel ) => {
			const key = panel.dataset.zzSection ?? '';
			
			const dirty = panelDirty( panel ) || unsavedWithin( panel );
			root.querySelectorAll< HTMLElement >(
				`[data-zz-target="${ key }"]`
			).forEach( ( button ) => {
				button.classList.toggle( 'has-changes', dirty );
				let dot = button.querySelector< HTMLElement >(
					'.zz-admin-nav__changes'
				);
				if ( dirty && ! dot ) {
					dot = document.createElement( 'span' );
					dot.className = 'zz-admin-nav__changes';
					dot.dataset.zzTip = __( 'Unsaved changes', 'blubiq' );
					dot.setAttribute(
						'aria-label',
						__( 'Unsaved changes', 'blubiq' )
					);
					button.append( dot );
				} else if ( ! dirty ) {
					dot?.remove();
				}
			} );
		}
	);
}







export function initDirtySections( root: HTMLElement ): void {
	if ( ! root.querySelector( '[data-zz-section]' ) ) {
		return;
	}
	window.requestAnimationFrame( () => rememberFields( root ) );
	let frame = 0;
	const update = () => {
		window.cancelAnimationFrame( frame );
		frame = window.requestAnimationFrame( () => markSections( root ) );
	};
	root.addEventListener( 'input', update );
	root.addEventListener( 'change', update );
	
	subscribeUnsaved( update );
	document.addEventListener( SAVED_EVENT, ( event ) => {
		
		const form =
			event.target instanceof HTMLFormElement ? event.target : null;
		rememberFields( form && root.contains( form ) ? form : root );
		update();
	} );
}

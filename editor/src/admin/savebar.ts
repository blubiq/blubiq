












import { registerLeaveSource } from '../ui/leave-guard';
import { SAVED_EVENT } from './dirtySections';
import { __ } from '../i18n';
import { setLoading } from '../ui/loading';
import { SAVEBAR_SOURCE_EVENT, type SaveBarSource } from '../ui/savebar-source';
import '../ui/savebar.css';

 
const SKIP = [ '_wpnonce', '_wp_http_referer', 'action' ];








export function formSnapshot( form: HTMLFormElement ): string {
	const out: string[] = [];
	new FormData( form ).forEach( ( value, key ) => {
		if ( ! SKIP.includes( key ) ) {
			out.push(
				`${ key }=${ typeof value === 'string' ? value : value.name }`
			);
		}
	} );
	return out.sort().join( '&' );
}







export function commitDefaults( form: HTMLFormElement ): void {
	form.querySelectorAll< HTMLInputElement >( 'input' ).forEach( ( input ) => {
		if ( input.type === 'checkbox' || input.type === 'radio' ) {
			input.defaultChecked = input.checked;
		} else if ( input.type !== 'file' ) {
			input.defaultValue = input.value;
		}
	} );
	form.querySelectorAll< HTMLTextAreaElement >( 'textarea' ).forEach(
		( area ) => {
			area.defaultValue = area.value;
		}
	);
	form.querySelectorAll< HTMLOptionElement >( 'option' ).forEach(
		( option ) => {
			option.defaultSelected = option.selected;
		}
	);
}







function saveButton( form: HTMLFormElement ): HTMLButtonElement | null {
	return (
		form.querySelector< HTMLButtonElement >(
			'button[type="submit"][name="submit"]'
		) ??
		form.querySelector< HTMLButtonElement >(
			'button[type="submit"].button-primary'
		)
	);
}






export function initSaveBars( wrap: HTMLElement ): void {
	const forms = Array.from(
		wrap.querySelectorAll< HTMLFormElement >( 'form[data-zz-savebar]' )
	);
	if ( ! forms.length ) {
		return;
	}
	const saved = new Map< HTMLFormElement, string >();
	
	const sources = new Map< HTMLFormElement, Map< string, SaveBarSource > >();
	let current: HTMLFormElement | null = null;
	let sending = false;

	const bar = document.createElement( 'div' );
	bar.className = 'zz-savebar';
	bar.setAttribute( 'role', 'region' );
	bar.setAttribute( 'aria-label', __( 'Changes to save', 'blubiq' ) );
	bar.hidden = true;
	const text = document.createElement( 'span' );
	text.className = 'zz-savebar__text';
	text.textContent = __( 'You changed some settings.', 'blubiq' );
	const reset = document.createElement( 'button' );
	reset.type = 'button';
	reset.className = 'button button-link zz-savebar__reset';
	reset.textContent = __( 'Cancel', 'blubiq' );
	const save = document.createElement( 'button' );
	save.type = 'button';
	save.className = 'button button-primary';
	save.textContent = __( 'Save', 'blubiq' );
	bar.append( text, reset, save );
	
	( document.getElementById( 'wpbody-content' ) ?? document.body ).append(
		bar
	);

	
	const fieldsDirty = ( form: HTMLFormElement ) =>
		saved.has( form ) && formSnapshot( form ) !== saved.get( form );
	const pending = ( form: HTMLFormElement ) =>
		Array.from( sources.get( form )?.values() ?? [] ).filter(
			( source ) => source.dirty
		);
	const dirty = ( form: HTMLFormElement ) =>
		fieldsDirty( form ) || pending( form ).length > 0;
	const update = ( form: HTMLFormElement ) => {
		if ( sending ) {
			return;
		}
		if ( dirty( form ) ) {
			current = form;
		} else if ( current === form ) {
			current = forms.find( dirty ) ?? null;
		}
		bar.hidden = ! current;
	};

	forms.forEach( ( form ) => {
		form.classList.add( 'zz-has-savebar' );
		form.addEventListener( 'input', () => update( form ) );
		form.addEventListener( 'change', () => update( form ) );
		
		form.addEventListener( SAVED_EVENT, ( event ) => {
			if ( event.target !== form ) {
				return;
			}
			commitDefaults( form );
			saved.set( form, formSnapshot( form ) );
			setLoading( save, false );
			update( form );
		} );
		form.addEventListener( SAVEBAR_SOURCE_EVENT, ( event ) => {
			const source = ( event as CustomEvent< SaveBarSource > ).detail;
			if ( ! source?.id ) {
				return;
			}
			const list = sources.get( form ) ?? new Map();
			list.set( source.id, source );
			sources.set( form, list );
			update( form );
		} );
		
		form.addEventListener( 'submit', ( event ) =>
			window.setTimeout( () => {
				sending = ! event.defaultPrevented;
				if ( ! sending ) {
					setLoading( save, false );
				}
			} )
		);
	} );
	
	window.requestAnimationFrame( () =>
		forms.forEach( ( form ) => saved.set( form, formSnapshot( form ) ) )
	);

	reset.addEventListener( 'click', () => {
		const form = current;
		if ( ! form ) {
			return;
		}
		if ( fieldsDirty( form ) ) {
			form.reset();
			
			
			form.dataset.zzResetting = '1';
			form.querySelectorAll( 'input, select, textarea' ).forEach(
				( field ) =>
					field.dispatchEvent(
						new Event( 'change', { bubbles: true } )
					)
			);
			delete form.dataset.zzResetting;
		}
		pending( form ).forEach( ( source ) => source.reset() );
		update( form );
	} );
	save.addEventListener( 'click', async () => {
		const form = current;
		if ( ! form ) {
			return;
		}
		const fields = fieldsDirty( form );
		if ( fields && ! form.checkValidity() ) {
			form.reportValidity();
			return;
		}
		setLoading( save, true );
		
		for ( const source of pending( form ) ) {
			const ok = await source.save().catch( () => false );
			if ( ! ok ) {
				setLoading( save, false );
				return;
			}
		}
		if ( fields ) {
			form.requestSubmit( saveButton( form ) ?? undefined );
			return;
		}
		setLoading( save, false );
		update( form );
	} );
	




	const saveInBackground = async (): Promise< boolean > => {
		for ( const form of forms.filter( dirty ) ) {
			if ( fieldsDirty( form ) && ! form.checkValidity() ) {
				form.reportValidity();
				return false;
			}
			for ( const source of pending( form ) ) {
				if ( ! ( await source.save().catch( () => false ) ) ) {
					return false;
				}
			}
			if ( ! fieldsDirty( form ) ) {
				continue;
			}
			const button = saveButton( form );
			const data = new FormData( form );
			if ( button?.name ) {
				data.append( button.name, button.value );
			}
			const response = await window
				.fetch( form.action || window.location.href, {
					method: ( form.method || 'post' ).toUpperCase(),
					body: data,
					credentials: 'same-origin',
				} )
				.catch( () => null );
			if ( ! response?.ok ) {
				return false;
			}
			saved.set( form, formSnapshot( form ) );
		}
		forms.forEach( update );
		
		document.dispatchEvent( new CustomEvent( SAVED_EVENT ) );
		return true;
	};
	registerLeaveSource(
		() => ! sending && forms.some( dirty ),
		saveInBackground
	);
}

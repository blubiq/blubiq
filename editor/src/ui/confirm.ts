














import { __ } from '../i18n';
import { Info, Trash2, TriangleAlert } from 'lucide-static';
import './confirm.css';
import './switch.css';

export interface ConfirmOptions {
	 
	title: string;
	 
	text?: string;
	 
	confirmLabel?: string;
	 
	cancelLabel?: string;
	 
	tone?: 'danger' | 'warning' | 'info';
	



	extraLabel?: string;
	 
	icon?: string;
	



	check?: { label: string; checked: boolean };
}

 
type Choice = 'confirm' | 'extra' | null;

const ICONS: Record< NonNullable< ConfirmOptions[ 'tone' ] >, string > = {
	danger: Trash2,
	warning: TriangleAlert,
	info: Info,
};

 
interface Field {
	label: string;
	value: string;
	placeholder?: string;
	inputMode?: 'url' | 'text' | 'email';
}

let count = 0;








function openDialog(
	options: ConfirmOptions,
	field?: Field
): Promise< string | null > {
	return openChoice( options, field ? [ field ] : [] ).then( ( result ) =>
		'confirm' === result.choice ? result.value : null
	);
}







function openChoice(
	options: ConfirmOptions,
	fields: Field[] = []
): Promise< {
	choice: Choice;
	value: string;
	values: string[];
	checked: boolean;
} > {
	const {
		title,
		text = '',
		confirmLabel = __( 'Confirm', 'blubiq' ),
		cancelLabel = __( 'Cancel', 'blubiq' ),
		tone = 'warning',
		extraLabel = '',
		icon = '',
		check,
	} = options;
	return new Promise( ( resolve ) => {
		const dialog = document.createElement( 'dialog' );
		const opener = dialog.ownerDocument.activeElement as HTMLElement | null;
		const id = `zz-confirm-${ ++count }`;
		dialog.className = `zz-dialog zz-confirm is-${ tone }`;
		dialog.setAttribute( 'aria-labelledby', `${ id }-title` );
		if ( text ) {
			dialog.setAttribute( 'aria-describedby', `${ id }-text` );
		}
		
		
		dialog.innerHTML = `<form method="dialog"><div class="zz-dialog__icon${
			'warning' === tone ? ' is-warning' : ''
		}" aria-hidden="true">${
			icon || ICONS[ tone ]
		}</div><h2 class="zz-confirm__title" id="${ id }-title"></h2>${
			text ? `<p class="zz-confirm__text" id="${ id }-text"></p>` : ''
		}${ fields
			.map(
				( _field, i ) =>
					`<p class="zz-confirm__field"><label for="${ id }-field-${ i }"></label><input type="text" class="zz-confirm__input" id="${ id }-field-${ i }" autocomplete="off"></p>`
			)
			.join( '' ) }${
			check
				? `<p class="zz-confirm__check"><span class="zz-confirm__check-label" id="${ id }-check"></span><button type="button" role="switch" class="zz-switch" aria-labelledby="${ id }-check"><span class="zz-switch__thumb" aria-hidden="true"></span></button></p>`
				: ''
		}<div class="zz-confirm__actions"><button type="button" class="zz-confirm__button" value="cancel"></button>${
			extraLabel
				? '<button type="submit" class="zz-confirm__button" value="confirm"></button><button type="submit" class="zz-confirm__button is-primary" value="extra"></button>'
				: '<button type="submit" class="zz-confirm__button is-primary" value="confirm"></button>'
		}</div></form>`;
		const fill = ( selector: string, value: string ) => {
			const el = dialog.querySelector( selector );
			if ( el ) {
				el.textContent = value;
			}
		};
		fill( '.zz-confirm__title', title );
		fill( '.zz-confirm__text', text );
		fill( '[value="cancel"]', cancelLabel );
		fill( '[value="confirm"]', confirmLabel );
		fill( '[value="extra"]', extraLabel );
		fill( '.zz-confirm__check-label', check?.label ?? '' );
		
		const toggle = dialog.querySelector< HTMLButtonElement >(
			'.zz-confirm__check .zz-switch'
		);
		const setChecked = ( on: boolean ) => {
			toggle?.setAttribute( 'aria-checked', String( on ) );
			toggle?.setAttribute( 'data-state', on ? 'checked' : 'unchecked' );
		};
		setChecked( !! check?.checked );
		toggle?.addEventListener( 'click', () =>
			setChecked( toggle.getAttribute( 'aria-checked' ) !== 'true' )
		);
		const inputs = Array.from(
			dialog.querySelectorAll< HTMLInputElement >( '.zz-confirm__input' )
		);
		fields.forEach( ( field, i ) => {
			const label = dialog.querySelector(
				`label[for="${ id }-field-${ i }"]`
			);
			if ( label ) {
				label.textContent = field.label;
			}
			inputs[ i ].value = field.value;
			inputs[ i ].placeholder = field.placeholder ?? '';
			inputs[ i ].inputMode = field.inputMode ?? 'text';
		} );
		const input = inputs[ 0 ];

		dialog
			.querySelector( '[value="cancel"]' )
			?.addEventListener( 'click', () => dialog.close( 'cancel' ) );
		
		dialog.addEventListener( 'click', ( event ) => {
			const box = dialog.getBoundingClientRect();
			if (
				event.target === dialog &&
				( event.clientX < box.left ||
					event.clientX > box.right ||
					event.clientY < box.top ||
					event.clientY > box.bottom )
			) {
				dialog.close( 'cancel' );
			}
		} );
		
		dialog.addEventListener( 'keydown', ( event ) =>
			event.stopPropagation()
		);
		dialog.addEventListener(
			'close',
			() => {
				let choice: Choice = null;
				if ( 'confirm' === dialog.returnValue ) {
					choice = 'confirm';
				} else if ( 'extra' === dialog.returnValue ) {
					choice = 'extra';
				}
				const values = inputs.map( ( each ) => each.value.trim() );
				const checked =
					toggle?.getAttribute( 'aria-checked' ) === 'true';
				dialog.remove();
				if ( opener?.isConnected ) {
					opener.focus( { preventScroll: true } );
				}
				resolve( {
					choice,
					value: values[ 0 ] ?? '',
					values,
					checked,
				} );
			},
			{ once: true }
		);
		document.body.append( dialog );
		if ( typeof dialog.showModal === 'function' ) {
			dialog.showModal();
		} else {
			dialog.setAttribute( 'open', '' );
		}
		if ( input ) {
			input.focus();
			input.select();
		} else {
			
			dialog.querySelector< HTMLElement >( '[value="cancel"]' )?.focus();
		}
	} );
}







export const zzConfirm = ( options: ConfirmOptions ): Promise< boolean > =>
	openDialog( options ).then( ( value ) => value !== null );








export const zzConfirmWith = (
	options: ConfirmOptions
): Promise< { confirmed: boolean; checked: boolean } > =>
	openChoice( options ).then( ( result ) => ( {
		confirmed: result.choice === 'confirm',
		checked: result.checked,
	} ) );









export const zzChoose = ( options: ConfirmOptions ): Promise< Choice > =>
	openChoice( options ).then( ( result ) => result.choice );









export const zzPrompt = (
	options: ConfirmOptions,
	field: Field
): Promise< string | null > => openDialog( options, field );









export const zzPromptFields = (
	options: ConfirmOptions,
	fields: Field[]
): Promise< { values: string[]; checked: boolean } | null > =>
	openChoice( options, fields ).then( ( result ) =>
		result.choice === 'confirm'
			? { values: result.values, checked: result.checked }
			: null
	);









export function splitQuestion( message: string ): {
	title: string;
	text: string;
} {
	const end = message.indexOf( '? ' );
	if ( end > 0 && end < 160 ) {
		return {
			title: message.slice( 0, end + 1 ),
			text: message.slice( end + 2 ).trim(),
		};
	}
	return message.length > 100
		? { title: __( 'Do you want to continue?', 'blubiq' ), text: message }
		: { title: message, text: '' };
}

 
interface LeaveSaver {
	canSave: () => boolean;
	save: () => Promise< boolean >;
}

let leaveSaver: LeaveSaver | null = null;








export function setLeaveSaver( saver: LeaveSaver ): void {
	leaveSaver = saver;
}









export async function confirmDiscard(
	context: 'tab' | 'page' = 'tab'
): Promise< boolean > {
	const canSave = leaveSaver?.canSave() ?? false;
	const { choice } = await openChoice( {
		title:
			'page' === context
				? __( 'There are unsaved changes: lose them?', 'blubiq' )
				: __(
						'There are unsaved changes in this tab: lose them?',
						'blubiq'
					),
		text: canSave
			? __( 'Save them and continue, or discard them.', 'blubiq' )
			: __(
					'To keep them, cancel and save before continuing.',
					'blubiq'
				),
		confirmLabel: __( 'Lose the changes', 'blubiq' ),
		extraLabel: canSave ? __( 'Save and continue', 'blubiq' ) : '',
	} );
	if ( 'confirm' === choice ) {
		return true;
	}
	if ( 'extra' !== choice || ! leaveSaver ) {
		return false;
	}
	const saved = await leaveSaver.save();
	if ( ! saved ) {
		await zzConfirm( {
			title: __( 'Changes were not saved', 'blubiq' ),
			text: __(
				'You stay on the page: check the fields and the result next to the Save button.',
				'blubiq'
			),
			confirmLabel: __( 'Got it', 'blubiq' ),
			tone: 'info',
		} );
	}
	return saved;
}








export function confirmMessage(
	message: string,
	options: Partial< ConfirmOptions > = {}
): Promise< boolean > {
	const parts = options.title
		? { title: options.title, text: message }
		: splitQuestion( message );
	return zzConfirm( { ...options, ...parts } );
}

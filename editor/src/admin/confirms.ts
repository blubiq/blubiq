















import { splitQuestion, zzConfirm, type ConfirmOptions } from '../ui/confirm';

 
const confirmed = new WeakSet< Element >();






function optionsOf( el: HTMLElement ): ConfirmOptions {
	const tone = el.dataset.zzConfirmTone;
	const question = el.dataset.zzConfirm ?? '';
	return {
		...( undefined === el.dataset.zzConfirmText
			? splitQuestion( question )
			: { title: question, text: el.dataset.zzConfirmText } ),
		confirmLabel: el.dataset.zzConfirmOk,
		tone: 'danger' === tone || 'info' === tone ? tone : 'warning',
	};
}








function guard( event: Event, el: HTMLElement, repeat: () => void ): void {
	if ( confirmed.has( el ) ) {
		confirmed.delete( el );
		return;
	}
	event.preventDefault();
	event.stopImmediatePropagation();
	void zzConfirm( optionsOf( el ) ).then( ( ok ) => {
		if ( ok ) {
			confirmed.add( el );
			repeat();
		}
	} );
}

export function initConfirms( doc: Document = document ): void {
	doc.addEventListener(
		'click',
		( event ) => {
			const el = (
				event.target as Element | null
			 )?.closest?.< HTMLElement >(
				'a[data-zz-confirm], button[data-zz-confirm]'
			);
			if ( el ) {
				guard( event, el, () => el.click() );
			}
		},
		true
	);
	doc.addEventListener(
		'submit',
		( event ) => {
			const form = event.target as HTMLFormElement;
			if ( ! form.matches?.( 'form[data-zz-confirm]' ) ) {
				return;
			}
			const submitter = ( event as SubmitEvent ).submitter;
			guard( event, form, () =>
				form.requestSubmit(
					submitter instanceof HTMLButtonElement ||
						submitter instanceof HTMLInputElement
						? submitter
						: undefined
				)
			);
		},
		true
	);
}








import { __, _x } from '../i18n';
import { zzChoose } from '../ui/confirm';

export interface SiteDraft {
	 
	save: () => Promise< boolean >;
	 
	discard: () => void;
}

let current: SiteDraft | null = null;






export function setSiteDraft( draft: SiteDraft | null ): void {
	current = draft;
}

 
export function hasSiteDraft(): boolean {
	return current !== null;
}






export async function confirmSiteDraft(): Promise< boolean > {
	const draft = current;
	if ( ! draft ) {
		return true;
	}
	const choice = await zzChoose( {
		title: __(
			'There are unsaved changes in the site settings: do you want to save them?',
			'blubiq'
		),
		text: __(
			'You already see them on the page, but the site doesn’t have them yet. Save them, or drop them and go back to how it was.',
			'blubiq'
		),
		extraLabel: __( 'Save and continue', 'blubiq' ),
		confirmLabel: __( 'Lose the changes', 'blubiq' ),
		cancelLabel: _x( 'Stay', 'verb, leave editor dialog', 'blubiq' ),
		tone: 'warning',
	} );
	if ( 'confirm' === choice ) {
		draft.discard();
		if ( current === draft ) {
			current = null;
		}
		return true;
	}
	if ( 'extra' === choice ) {
		return draft.save();
	}
	return false;
}

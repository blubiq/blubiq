









import { __, _x } from '../i18n';
import { currentHost } from '../host/current';
import { getEditorStore } from '../store';
import { zzChoose } from '../ui/confirm';
import { leaveProgress } from '../ui/progress';
import { leaveTarget } from '../ui/leave-guard';
import { confirmSiteDraft } from './siteDraft';

let leaving = false;

 
export const isLeavingEditor = (): boolean => leaving;

 
export function pendingWork(): 'none' | 'draft' | 'publish' {
	const state = getEditorStore().getState();
	if ( ! state.document ) {
		return 'none';
	}
	if ( state.draftDirty() ) {
		return 'draft';
	}
	return state.hasUnpublishedChanges ? 'publish' : 'none';
}






export async function confirmLeaveEditor(): Promise< boolean > {
	
	if ( ! ( await confirmSiteDraft() ) ) {
		return false;
	}
	const work = pendingWork();
	if ( 'none' === work ) {
		return true;
	}
	const state = getEditorStore().getState();
	if ( 'draft' === work ) {
		const choice = await zzChoose( {
			title: __(
				'There are changes that aren’t saved, not even as a draft: leave anyway?',
				'blubiq'
			),
			text: __(
				'Save the draft to find them in the revisions. Either way, they aren’t published yet: the site still shows the previous version.',
				'blubiq'
			),
			extraLabel: __( 'Save the draft and leave', 'blubiq' ),
			confirmLabel: __( 'Leave without saving', 'blubiq' ),
			cancelLabel: _x( 'Stay', 'verb, leave editor dialog', 'blubiq' ),
		} );
		if ( 'extra' === choice ) {
			return state.saveDraft( true );
		}
		return 'confirm' === choice;
	}
	const choice = await zzChoose( {
		title: __( 'The changes aren’t published: leave anyway?', 'blubiq' ),
		text: __(
			'They’re saved as a draft and you’ll find them next time, but the site still shows the published version.',
			'blubiq'
		),
		extraLabel: __( 'Publish and leave', 'blubiq' ),
		confirmLabel: __( 'Leave without publishing', 'blubiq' ),
		cancelLabel: _x( 'Stay', 'verb, leave editor dialog', 'blubiq' ),
	} );
	if ( 'extra' === choice ) {
		await state.publish();
		return ! getEditorStore().getState().hasUnpublishedChanges;
	}
	return 'confirm' === choice;
}









async function leaveEditorWith(
	go: () => void,
	ask: boolean
): Promise< boolean > {
	if ( ask && ! ( await confirmLeaveEditor() ) ) {
		return false;
	}
	leaving = true;
	leaveProgress();
	await getEditorStore().getState().saveNow();
	go();
	
	window.setTimeout( () => {
		leaving = false;
	}, 3000 );
	return true;
}









export function leaveEditorTo( url: string, ask = true ): Promise< boolean > {
	return leaveEditorWith( () => window.location.assign( url ), ask );
}







export function exitEditor(): Promise< boolean > {
	return leaveEditorWith( () => currentHost().exit(), true );
}





export function reloadEditor(): void {
	leaving = true;
	window.location.reload();
}







export function onLeaveClick( event: MouseEvent ): void {
	if ( leaving || 'none' === pendingWork() ) {
		return;
	}
	const href = leaveTarget( event );
	if ( ! href ) {
		return;
	}
	event.preventDefault();
	event.stopPropagation();
	void leaveEditorTo( href );
}









import { useSyncExternalStore } from 'react';
import { __ } from '../i18n';
import { confirmDiscard } from './confirm';
import { hasUnsavedChanges, subscribeUnsaved } from './leave-guard';
import { Tooltip } from './Tooltip';
import './nav-changes.css';

 
export function useUnsavedChanges(): boolean {
	return useSyncExternalStore(
		subscribeUnsaved,
		hasUnsavedChanges,
		() => false
	);
}








export function guardMove( move: () => void, dirty = false ): void {
	if ( dirty || hasUnsavedChanges() ) {
		void confirmDiscard().then( ( ok ) => ok && move() );
		return;
	}
	move();
}







export function NavChanges( { show }: { show: boolean } ) {
	if ( ! show ) {
		return null;
	}
	const label = __( 'Unsaved changes', 'blubiq' );
	
	return (
		<Tooltip text={ label } contents>
			<span
				className="zz-admin-nav__changes"
				role="img"
				aria-label={ label }
			/>
		</Tooltip>
	);
}

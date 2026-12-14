
















import './seo-admin.css';
import { initImageFields } from './images';
import { initPagePicker } from './pages';
import { initProfiles } from './profiles';
import { initVariableFields } from './varfields';






function redirectHelp( root: HTMLElement ): void {
	const select =
		root.querySelector< HTMLSelectElement >( '#zz-redirect-code' );
	const help = root.querySelector< HTMLElement >( '[data-zz-redirect-help]' );
	if ( ! select || ! help ) {
		return;
	}
	const update = () => {
		help.textContent =
			select.selectedOptions[ 0 ]?.dataset.help ?? help.textContent;
	};
	select.addEventListener( 'change', update );
	update();
}






export function initSeoSettings( root: HTMLElement ): void {
	root.querySelectorAll< HTMLElement >( '[data-zz-seo-js]' ).forEach(
		( element ) => ( element.hidden = false )
	);
	root.querySelectorAll< HTMLElement >( '[data-zz-seo-nojs]' ).forEach(
		( element ) => ( element.hidden = true )
	);
	initVariableFields( root );
	initImageFields( root );
	initProfiles( root );
	initPagePicker( root );
	redirectHelp( root );
}

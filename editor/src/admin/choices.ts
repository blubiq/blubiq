






import '../ui/collapse.css';
import './choices.css';







export function setChoicePanel( panel: HTMLElement, open: boolean ): void {
	if ( panel.classList.contains( 'is-open' ) === open ) {
		return;
	}
	panel.inert = ! open;
	if ( open ) {
		panel.classList.add( 'is-open' );
		const done = ( event: TransitionEvent ) => {
			if (
				event.target === panel &&
				event.propertyName === 'grid-template-rows'
			) {
				panel.removeEventListener( 'transitionend', done );
				if ( panel.classList.contains( 'is-open' ) ) {
					panel.classList.add( 'is-done' );
				}
			}
		};
		panel.addEventListener( 'transitionend', done );
		return;
	}
	
	panel.classList.remove( 'is-done' );
	window.requestAnimationFrame( () => panel.classList.remove( 'is-open' ) );
}






function sync( group: HTMLElement ): void {
	group.querySelectorAll< HTMLElement >( '.zz-choice' ).forEach( ( card ) => {
		const panel = card.querySelector< HTMLElement >(
			':scope > [data-zz-choice-more]'
		);
		const input = card.querySelector< HTMLInputElement >(
			':scope > .zz-choice__main .zz-choice__input'
		);
		if ( panel && input ) {
			setChoicePanel( panel, input.checked );
		}
	} );
}






export function initChoices( wrap: HTMLElement ): void {
	wrap.querySelectorAll< HTMLElement >( '.zz-choices' ).forEach(
		( group ) => {
			if ( ! group.querySelector( '[data-zz-choice-more]' ) ) {
				return;
			}
			group.addEventListener( 'change', ( event ) => {
				if (
					( event.target as HTMLElement ).matches(
						'.zz-choice__input'
					)
				) {
					sync( group );
				}
			} );
		}
	);
}

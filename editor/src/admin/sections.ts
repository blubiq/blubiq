













import { reducedMotion } from '../ui/easing';
import { confirmDiscard } from '../ui/confirm';
import { panelDirty, resetPanel } from './dirtySections';
import { resetWithin, unsavedWithin } from '../ui/leave-guard';
import { initNavCollapse } from '../ui/navCollapseState';

const RETURN_KEY = 'blubiq:section-return';

 
const groupKey = ( name: string ): string =>
	`${ new URLSearchParams( window.location.search ).get( 'page' ) ?? '' }:${ name }`;







function own< T extends HTMLElement >(
	group: HTMLElement,
	selector: string
): T[] {
	return Array.from( group.querySelectorAll< T >( selector ) ).filter(
		( el ) => el.closest( '[data-zz-sections]' ) === group
	);
}








export function initialSection(
	name: string,
	keys: string[],
	find: ( id: string ) => string | null
): string | null {
	try {
		const saved = JSON.parse(
			window.sessionStorage.getItem( RETURN_KEY ) ?? 'null'
		);
		if (
			saved?.key === groupKey( name ) &&
			keys.includes( saved.section )
		) {
			window.sessionStorage.removeItem( RETURN_KEY );
			return saved.section;
		}
	} catch {}
	const hash = decodeURIComponent( window.location.hash.slice( 1 ) );
	return hash ? find( hash ) : null;
}













export function rememberTab( group: HTMLElement, key: string ): void {
	if ( group.parentElement?.closest( '[data-zz-sections]' ) ) {
		return;
	}
	try {
		const url = new URL( window.location.href );
		url.searchParams.set( 'tab', key );
		url.searchParams.delete( 'blubiq-message' );
		url.searchParams.delete( 'blubiq-deleted' );
		url.hash = '';
		window.history.replaceState( window.history.state, '', url.href );
	} catch {}
}

export function initSections( group: HTMLElement ): void {
	const name = group.dataset.zzSections ?? '';
	const buttons = own< HTMLButtonElement >( group, '[data-zz-target]' );
	const panels = own< HTMLElement >( group, '[data-zz-section]' );
	if ( ! buttons.length || ! panels.length ) {
		return;
	}
	const list = buttons[ 0 ].parentElement as HTMLElement;
	const mark = document.createElement( 'span' );
	mark.className = 'zz-slider-mark zz-admin-nav__mark';
	mark.setAttribute( 'aria-hidden', 'true' );
	list.prepend( mark );

	const panelOf = ( key: string ) =>
		panels.find( ( panel ) => panel.dataset.zzSection === key );
	const buttonOf = ( key: string ) =>
		buttons.find( ( button ) => button.dataset.zzTarget === key );
	const place = () => {
		const active = buttons.find( ( button ) =>
			button.hasAttribute( 'aria-current' )
		);
		mark.hidden = ! active || ! active.offsetParent;
		if ( active ) {
			Object.assign( mark.style, {
				left: `${ active.offsetLeft }px`,
				top: `${ active.offsetTop }px`,
				width: `${ active.offsetWidth }px`,
				height: `${ active.offsetHeight }px`,
			} );
		}
	};

	const show = ( key: string, animate = true ) => {
		const panel = panelOf( key );
		if ( ! panel ) {
			return;
		}
		panels.forEach( ( item ) => {
			item.hidden = item !== panel;
		} );
		buttons.forEach( ( button ) => {
			if ( button.dataset.zzTarget === key ) {
				button.setAttribute( 'aria-current', 'true' );
			} else {
				button.removeAttribute( 'aria-current' );
			}
		} );
		place();
		if ( animate && ! reducedMotion() ) {
			panel.classList.remove( 'zz-view-in' );
			
			void panel.offsetWidth;
			panel.classList.add( 'zz-view-in' );
		}
		buttonOf( key )?.scrollIntoView?.( {
			block: 'nearest',
			inline: 'nearest',
		} );
		panel.dispatchEvent(
			new CustomEvent( 'zz-section-shown', { bubbles: true } )
		);
	};

	const start = initialSection(
		name,
		panels.map( ( panel ) => panel.dataset.zzSection ?? '' ),
		( id ) => {
			const target = document.getElementById( id );
			const panel = target?.closest< HTMLElement >( '[data-zz-section]' );
			return panel && panels.includes( panel )
				? ( panel.dataset.zzSection ?? null )
				: null;
		}
	);
	
	mark.style.transition = 'none';
	if ( start ) {
		show( start, false );
	} else {
		place();
	}
	mark.getBoundingClientRect();
	mark.style.transition = '';
	if ( start && window.location.hash ) {
		document
			.getElementById(
				decodeURIComponent( window.location.hash.slice( 1 ) )
			)
			?.scrollIntoView?.( { block: 'start' } );
	}

	







	const leave = async ( current: string ): Promise< boolean > => {
		const panel = panelOf( current );
		if ( ! panel || ! ( panelDirty( panel ) || unsavedWithin( panel ) ) ) {
			return true;
		}
		if ( ! ( await confirmDiscard( 'tab' ) ) ) {
			return false;
		}
		if ( panelDirty( panel ) ) {
			resetPanel( panel );
		}
		resetWithin( panel );
		return true;
	};

	buttons.forEach( ( button ) =>
		button.addEventListener( 'click', async () => {
			const key = button.dataset.zzTarget ?? '';
			const current =
				buttons.find( ( item ) => item.hasAttribute( 'aria-current' ) )
					?.dataset.zzTarget ?? '';
			if ( key !== current && ! ( await leave( current ) ) ) {
				return;
			}
			show( key );
			rememberTab( group, key );
		} )
	);
	new ResizeObserver( place ).observe( list );

	
	group.addEventListener( 'click', ( event ) => {
		const link = ( event.target as HTMLElement ).closest< HTMLElement >(
			'[data-zz-open]'
		);
		if ( link && panelOf( link.dataset.zzOpen ?? '' ) ) {
			event.preventDefault();
			const key = link.dataset.zzOpen ?? '';
			const current =
				buttons.find( ( item ) => item.hasAttribute( 'aria-current' ) )
					?.dataset.zzTarget ?? '';
			void (
				key === current ? Promise.resolve( true ) : leave( current )
			).then( ( ok ) => {
				if ( ok ) {
					show( key );
					rememberTab( group, key );
				}
			} );
		}
	} );

	
	group.addEventListener( 'submit', ( event ) => {
		const panel = ( event.target as HTMLElement ).closest< HTMLElement >(
			'[data-zz-section]'
		);
		if ( ! panel || ! panels.includes( panel ) ) {
			return;
		}
		try {
			window.sessionStorage.setItem(
				RETURN_KEY,
				JSON.stringify( {
					key: groupKey( name ),
					section: panel.dataset.zzSection,
				} )
			);
		} catch {}
	} );
}






export function initAllSections( root: ParentNode = document ): void {
	root.querySelectorAll< HTMLElement >( '[data-zz-sections]' ).forEach(
		initSections
	);
	root.querySelectorAll< HTMLElement >(
		'[data-zz-sections].zz-navc'
	).forEach( initNavCollapse );
}

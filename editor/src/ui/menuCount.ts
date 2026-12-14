







import { uiLocale } from './locale';

const number = ( node: Element | null ): number =>
	Number( ( node?.textContent ?? '' ).replace( /\D/g, '' ) ) || 0;







function menuBadge( link: Element, count: number ): void {
	let badge = link.querySelector( '.awaiting-mod' );
	if ( count <= 0 ) {
		badge?.remove();
		return;
	}
	if ( ! badge ) {
		badge = link.ownerDocument.createElement( 'span' );
		badge.className = 'awaiting-mod';
		link.append( ' ', badge );
	}
	badge.textContent = count.toLocaleString( uiLocale() );
}








export function setMenuCount(
	slug: string,
	count: number,
	doc: Document = document
): void {
	doc.querySelectorAll< HTMLElement >(
		`[data-zz-count="${ slug }"]`
	).forEach( ( node ) => {
		node.textContent = count > 0 ? String( count ) : '';
		node.hidden = count <= 0;
	} );
	const links = Array.from(
		doc.querySelectorAll( `#adminmenu a[href$="page=${ slug }"]` )
	);
	if ( ! links.length ) {
		return;
	}
	const before = number( links[ 0 ].querySelector( '.awaiting-mod' ) );
	links.forEach( ( link ) => menuBadge( link, count ) );
	
	const magic = doc.querySelector( '#adminmenu .zz-menu-magic > a' );
	if ( magic ) {
		menuBadge(
			magic,
			number( magic.querySelector( '.awaiting-mod' ) ) - before + count
		);
	}
}

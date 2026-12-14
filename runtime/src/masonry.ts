








 
export const MASONRY_CLASS = 'zz-grid--masonry';








export function masonrySpan( height: number, gap: number ): number {
	return Math.max( 1, Math.ceil( height + Math.max( 0, gap ) ) );
}







export function nativeMasonry(
	css: { supports?: ( property: string, value: string ) => boolean } = (
		globalThis as { CSS?: typeof CSS }
	 ).CSS ?? {}
): boolean {
	return (
		!! css.supports?.( 'grid-template-rows', 'masonry' ) ||
		!! css.supports?.( 'display', 'grid-lanes' )
	);
}

 
const GAP = 'zzMasonryGap';







function items( grid: HTMLElement ): HTMLElement[] {
	const view = grid.ownerDocument.defaultView;
	return Array.from( grid.children ).filter(
		( child ): child is HTMLElement =>
			child instanceof ( view?.HTMLElement ?? HTMLElement ) &&
			child.hasAttribute( 'data-zz-id' ) &&
			! /^(absolute|fixed)$/.test(
				view?.getComputedStyle( child ).position ?? ''
			)
	);
}






export function layoutMasonry( grid: HTMLElement ): void {
	const view = grid.ownerDocument.defaultView;
	if ( ! view ) {
		return;
	}
	if ( grid.dataset[ GAP ] === undefined ) {
		const gap = parseFloat( view.getComputedStyle( grid ).rowGap ) || 0;
		grid.dataset[ GAP ] = String( gap );
		grid.style.setProperty( 'grid-auto-rows', '1px' );
		grid.style.setProperty( 'row-gap', '0px' );
		grid.style.setProperty( 'align-items', 'start' );
	}
	const gap = Number( grid.dataset[ GAP ] ) || 0;
	
	const list = items( grid );
	const heights = list.map( ( item ) => item.getBoundingClientRect().height );
	list.forEach( ( item, i ) =>
		item.style.setProperty(
			'grid-row-end',
			`span ${ masonrySpan( heights[ i ], gap ) }`
		)
	);
}






export function masonryGrid( el: HTMLElement ): HTMLElement {
	return (
		el.querySelector< HTMLElement >( ':scope > .zz-section__inner' ) ?? el
	);
}







export function startMasonry( doc: Document ): void {
	const view = doc.defaultView;
	if ( ! view || nativeMasonry( view.CSS ) ) {
		return;
	}
	const watched = new WeakSet< Element >();
	let frame = 0;
	const all = () =>
		Array.from(
			doc.querySelectorAll< HTMLElement >( `.${ MASONRY_CLASS }` )
		).map( masonryGrid );
	const run = () => {
		frame = 0;
		all().forEach( layoutMasonry );
	};
	const schedule = () => {
		if ( ! frame ) {
			frame = view.requestAnimationFrame( run );
		}
	};
	const resize =
		'ResizeObserver' in view ? new view.ResizeObserver( schedule ) : null;
	const watch = () => {
		for ( const grid of all() ) {
			for ( const el of [ grid, ...items( grid ) ] ) {
				if ( ! watched.has( el ) ) {
					watched.add( el );
					resize?.observe( el );
				}
			}
		}
		schedule();
	};
	watch();
	view.addEventListener( 'load', schedule );
	if ( 'MutationObserver' in view ) {
		new view.MutationObserver( watch ).observe( doc.body, {
			childList: true,
			subtree: true,
		} );
	}
}

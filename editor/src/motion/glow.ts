

















export const GLOW_CARDS = [
	'.zz-glow',
	'.zz-overview__tile',
	'.zz-overview__box',
	'.zz-tpl-card',
	'.zz-kit',
	'.zz-widgets__item',
	'.zz-sections__item',
	'.zz-mail__card',
	'.wrap .card',
	'.wrap > details',
	'.zz-mail__box',
	'.zz-tpl-new',
	'.zz-transfer-card',
	'.zz-px-card',
	'.zz-px-tile',
	'.zz-cache-kpis > div',
	'.zz-quality__preset',
	'.zz-stats-card',
	'.zz-stats-tile',
	'.zz-stats-stat',
	'.zz-pv-figure',
	'.zz-bk-kpi',
	'.zz-bk-source',
	'.zz-sec-kpi',
	'.zz-sec-scan-item',
	'.zz-seo-card',
	'.zz-seo-tpl',
	'.zz-cm-card',
	'.zz-cm-tile',
	'.zz-fonts-card',
	'.zz-fonts-family',
	'.zz-el-card',
	'.zz-license-card',
	'.zz-license-plan',
	'.zz-inv-card',
	'.zz-invoices__card',
	'.zz-inv-template',
	'.zz-arch-card',
	'.zz-access-group',
];

const SELECTOR = GLOW_CARDS.join( ', ' );









export function aim(
	target: EventTarget | null,
	x: number,
	y: number
): HTMLElement | null {
	const card =
		target instanceof Element
			? target.closest< HTMLElement >( SELECTOR )
			: null;
	if ( ! card ) {
		return null;
	}
	const box = card.getBoundingClientRect();
	card.style.setProperty(
		'--zz-glow-x',
		`${ Math.round( x - box.left ) }px`
	);
	card.style.setProperty( '--zz-glow-y', `${ Math.round( y - box.top ) }px` );
	return card;
}






export function installGlow( doc: Document = document ): void {
	const win = doc.defaultView ?? window;
	let frame = 0;
	let last: PointerEvent | null = null;
	doc.addEventListener(
		'pointermove',
		( event ) => {
			if ( event.pointerType !== 'mouse' ) {
				return;
			}
			last = event;
			if ( frame ) {
				return;
			}
			frame = win.requestAnimationFrame( () => {
				frame = 0;
				if ( last ) {
					aim( last.target, last.clientX, last.clientY );
				}
			} );
		},
		{ passive: true }
	);
}

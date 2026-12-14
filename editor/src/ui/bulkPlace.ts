






 
const EDGE = 24;
 
const GAP = 12;












export function bulkPosition(
	table: { left: number; width: number; bottom: number },
	height: number,
	screen: number
): { left: number; top: number } {
	return {
		left: table.left + table.width / 2,
		top: Math.min( screen - EDGE - height, table.bottom + GAP ),
	};
}









export function anchorBulkBar(
	bar: HTMLElement,
	anchor: HTMLElement
): () => void {
	let frame = 0;
	const place = () => {
		frame = 0;
		if ( ! anchor.isConnected ) {
			return;
		}
		const { left, top } = bulkPosition(
			anchor.getBoundingClientRect(),
			bar.offsetHeight,
			window.innerHeight
		);
		bar.style.left = `${ left }px`;
		bar.style.top = `${ top }px`;
		bar.style.bottom = 'auto';
	};
	const schedule = () => {
		if ( ! frame ) {
			frame = window.requestAnimationFrame( place );
		}
	};
	place();
	window.addEventListener( 'scroll', schedule, true );
	window.addEventListener( 'resize', schedule );
	const observer =
		typeof ResizeObserver === 'undefined'
			? null
			: new ResizeObserver( schedule );
	observer?.observe( anchor );
	observer?.observe( bar );
	return () => {
		window.cancelAnimationFrame( frame );
		window.removeEventListener( 'scroll', schedule, true );
		window.removeEventListener( 'resize', schedule );
		observer?.disconnect();
	};
}

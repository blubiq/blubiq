







 
const W = 1000;
const H = 100;







export function heatPath( values: number[] ): string {
	const count = values.length;
	if ( count < 2 ) {
		return '';
	}
	const x = ( i: number ) => ( ( i + 0.5 ) * W ) / count;
	
	const y = ( v: number ) =>
		H - ( Math.min( 100, Math.max( 0, v ) ) / 100 ) * ( H - 6 );
	let d = `M0,${ H }L0,${ y( values[ 0 ] ).toFixed( 1 ) }`;
	for ( let i = 0; i < count; i++ ) {
		const px = i === 0 ? 0 : x( i - 1 );
		const py = y( values[ i === 0 ? 0 : i - 1 ] );
		const cx = x( i );
		const cy = y( values[ i ] );
		const mx = ( px + cx ) / 2;
		d += `Q${ px.toFixed( 1 ) },${ py.toFixed( 1 ) } ${ mx.toFixed(
			1
		) },${ ( ( py + cy ) / 2 ).toFixed( 1 ) }`;
	}
	const last = y( values[ count - 1 ] ).toFixed( 1 );
	d += `L${ W },${ last }L${ W },${ H }Z`;
	return d;
}







export function mountHeat(
	figure: HTMLElement,
	values: number[]
): ( () => void ) | null {
	const progress = figure.querySelector< HTMLElement >(
		'.bqvideo-player__progress'
	);
	const d = heatPath( values );
	if ( ! progress || ! d ) {
		return null;
	}
	const ns = 'http://www.w3.org/2000/svg';
	const box = document.createElement( 'div' );
	box.className = 'bqvideo-pro-heat';
	box.setAttribute( 'aria-hidden', 'true' );
	const svg = document.createElementNS( ns, 'svg' );
	svg.setAttribute( 'viewBox', `0 0 ${ W } ${ H }` );
	svg.setAttribute( 'preserveAspectRatio', 'none' );
	svg.setAttribute( 'focusable', 'false' );
	const path = document.createElementNS( ns, 'path' );
	path.setAttribute( 'd', d );
	svg.append( path );
	box.append( svg );
	progress.prepend( box );
	figure.classList.add( 'has-bqvideo-heat' );
	return () => {
		box.remove();
		figure.classList.remove( 'has-bqvideo-heat' );
	};
}

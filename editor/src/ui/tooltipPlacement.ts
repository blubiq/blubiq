






export type Side = 'top' | 'bottom' | 'left' | 'right';

export interface Box {
	left: number;
	top: number;
	width: number;
	height: number;
}

export interface Placement {
	 
	x: number;
	y: number;
	 
	side: Side;
	 
	along: number;
}

const OPPOSITE: Record< Side, Side > = {
	top: 'bottom',
	bottom: 'top',
	left: 'right',
	right: 'left',
};
const SIDES: Side[] = [ 'top', 'bottom', 'left', 'right' ];

const clamp = ( value: number, min: number, max: number ) =>
	Math.max( min, Math.min( value, Math.max( min, max ) ) );













export interface PlaceOptions {
	target: Box;
	size: { width: number; height: number };
	screen: { width: number; height: number };
	side?: Side;
	offset?: number;
	arrow?: boolean;
	flip?: boolean;
	margin?: number;
	corner?: number;
}

export function placeTooltip( options: PlaceOptions ): Placement {
	const {
		target,
		size,
		screen,
		side = 'bottom',
		offset = 8,
		arrow = true,
		flip = true,
		margin = 8,
		corner = 12,
	} = options;
	const gap = offset + ( arrow ? 5 : 0 );
	const right = target.left + target.width;
	const bottom = target.top + target.height;
	const room: Record< Side, number > = {
		top: target.top - margin,
		bottom: screen.height - bottom - margin,
		left: target.left - margin,
		right: screen.width - right - margin,
	};
	const need = ( item: Side ) =>
		( item === 'top' || item === 'bottom' ? size.height : size.width ) +
		gap;
	let chosen = side;
	if ( flip && room[ chosen ] < need( chosen ) ) {
		const other = OPPOSITE[ chosen ];
		chosen =
			room[ other ] >= need( other )
				? other
				: SIDES.reduce( ( best, item ) =>
						room[ item ] - need( item ) >
						room[ best ] - need( best )
							? item
							: best
					);
	}
	const horizontal = chosen === 'top' || chosen === 'bottom';
	let x: number;
	let y: number;
	if ( horizontal ) {
		x = clamp(
			target.left + target.width / 2 - size.width / 2,
			margin,
			screen.width - size.width - margin
		);
		y = chosen === 'top' ? target.top - gap - size.height : bottom + gap;
	} else {
		y = clamp(
			target.top + target.height / 2 - size.height / 2,
			margin,
			screen.height - size.height - margin
		);
		x = chosen === 'left' ? target.left - gap - size.width : right + gap;
	}
	const along = horizontal
		? clamp(
				target.left + target.width / 2 - x,
				corner,
				size.width - corner
			)
		: clamp(
				target.top + target.height / 2 - y,
				corner,
				size.height - corner
			);
	return { x: Math.round( x ), y: Math.round( y ), side: chosen, along };
}










export function tipLayer( el: Element | null ): HTMLElement {
	const dialog = el?.closest( 'dialog' );
	if ( dialog?.open ) {
		return dialog;
	}
	return el?.ownerDocument.body ?? document.body;
}

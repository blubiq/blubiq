









 
export const POINTER_EFFECTS = [
	'spotlight',
	'mesh',
	'floating',
	'dotgrid',
	'trail',
	'burst',
] as const;

export type PointerEffect = ( typeof POINTER_EFFECTS )[ number ];

export const isPointerEffect = ( kind: string ): kind is PointerEffect =>
	( POINTER_EFFECTS as readonly string[] ).includes( kind );







export function glow( distance: number, reach: number ): number {
	if ( distance >= reach ) {
		return 0;
	}
	const t = 1 - distance / reach;
	return t * t * ( 3 - 2 * t );
}

export interface Spark {
	x: number;
	y: number;
	vx: number;
	vy: number;
	life: number;
	color: number;
	size: number;
}










export function burstSparks(
	x: number,
	y: number,
	amount: number,
	size: number
): Spark[] {
	const count = 8 + amount * 4;
	return Array.from( { length: count }, ( _, i ) => {
		const angle = ( i / count ) * Math.PI * 2;
		const speed = 2 + ( ( i * 7 ) % 5 ) * 0.9;
		return {
			x,
			y,
			vx: Math.cos( angle ) * speed,
			vy: Math.sin( angle ) * speed,
			life: 1,
			color: i % 3,
			size: 1.5 + size * 0.35 + ( i % 3 ),
		};
	} );
}







export function startPointerLayer(
	layer: HTMLElement,
	kind: PointerEffect
): void {
	const view = layer.ownerDocument.defaultView;
	
	const host = layer.closest( '.zz-bg--fixed' )
		? layer.ownerDocument.documentElement
		: ( ( layer.closest( '.zz-has-bg' ) as HTMLElement | null ) ?? layer );
	if ( ! view ) {
		return;
	}
	const still =
		view.matchMedia?.( '(prefers-reduced-motion: reduce)' ).matches ??
		false;
	const amount = Number( layer.dataset.amount ) || 5;
	const size = Number( layer.dataset.size ) || 5;
	const mouse = { x: 0.5, y: 0.5, px: -9999, py: -9999, inside: false };
	const eased = { x: 0.5, y: 0.5 };

	
	if ( kind === 'spotlight' || kind === 'mesh' || kind === 'floating' ) {
		let frame = 0;
		const follow = () => {
			frame = 0;
			const ease = still ? 1 : 0.12;
			eased.x += ( mouse.x - eased.x ) * ease;
			eased.y += ( mouse.y - eased.y ) * ease;
			layer.style.setProperty( '--zz-mx', eased.x.toFixed( 4 ) );
			layer.style.setProperty( '--zz-my', eased.y.toFixed( 4 ) );
			if (
				Math.abs( mouse.x - eased.x ) > 0.001 ||
				Math.abs( mouse.y - eased.y ) > 0.001
			) {
				frame = view.requestAnimationFrame( follow );
			}
		};
		host.addEventListener(
			'pointermove',
			( event ) => {
				const box = layer.getBoundingClientRect();
				mouse.x = ( event.clientX - box.left ) / ( box.width || 1 );
				mouse.y = ( event.clientY - box.top ) / ( box.height || 1 );
				layer.classList.add( 'is-pointer' );
				if ( ! frame ) {
					frame = view.requestAnimationFrame( follow );
				}
			},
			{ passive: true }
		);
		host.addEventListener( 'pointerleave', () =>
			layer.classList.remove( 'is-pointer' )
		);
		return;
	}

	const canvas = layer.querySelector( 'canvas' );
	const context = canvas?.getContext( '2d' );
	if ( ! canvas || ! context ) {
		return;
	}
	const style = view.getComputedStyle( layer );
	const probe = layer.ownerDocument.createElement( 'span' );
	layer.appendChild( probe );
	const colors = [ 1, 2, 3 ].map( ( i ) => {
		probe.style.color =
			style.getPropertyValue( `--zz-fx-c${ i }` ).trim() ||
			'currentcolor';
		return view.getComputedStyle( probe ).color;
	} );
	probe.remove();
	const ratio = Math.min( 2, view.devicePixelRatio || 1 );
	let width = 0;
	let height = 0;
	let frame = 0;
	let sparks: Spark[] = [];
	const trail: { x: number; y: number; life: number }[] = [];
	const resize = () => {
		width = layer.clientWidth;
		height = layer.clientHeight;
		canvas.width = Math.round( width * ratio );
		canvas.height = Math.round( height * ratio );
		context.setTransform( ratio, 0, 0, ratio, 0, 0 );
	};

	const drawGrid = () => {
		const gap = 14 + size * 3;
		const reach = 90 + size * 14;
		context.clearRect( 0, 0, width, height );
		for ( let x = gap / 2; x < width; x += gap ) {
			for ( let y = gap / 2; y < height; y += gap ) {
				const light = mouse.inside
					? glow( Math.hypot( x - mouse.px, y - mouse.py ), reach )
					: 0;
				context.globalAlpha = 0.18 + light * 0.82;
				context.fillStyle = colors[ light > 0.5 ? 1 : 0 ];
				context.beginPath();
				context.arc( x, y, 1.2 + light * ( 1.5 + size * 0.35 ), 0, 7 );
				context.fill();
			}
		}
		context.globalAlpha = 1;
	};

	const draw = () => {
		frame = 0;
		if ( kind === 'dotgrid' ) {
			drawGrid();
			return;
		}
		context.clearRect( 0, 0, width, height );
		let alive = false;
		if ( kind === 'trail' ) {
			for ( let i = 0; i < trail.length; i++ ) {
				const point = trail[ i ];
				point.life -= 0.035;
				if ( point.life <= 0 ) {
					continue;
				}
				alive = true;
				context.globalAlpha = point.life;
				context.fillStyle = colors[ i % 3 ];
				context.beginPath();
				context.arc(
					point.x,
					point.y,
					( 2 + size * 1.4 ) * point.life,
					0,
					7
				);
				context.fill();
			}
			while ( trail.length && trail[ 0 ].life <= 0 ) {
				trail.shift();
			}
		}
		if ( kind === 'burst' ) {
			for ( const spark of sparks ) {
				spark.x += spark.vx;
				spark.y += spark.vy;
				spark.vx *= 0.96;
				spark.vy = spark.vy * 0.96 + 0.05;
				spark.life -= 0.018;
				if ( spark.life <= 0 ) {
					continue;
				}
				alive = true;
				context.globalAlpha = spark.life;
				context.fillStyle = colors[ spark.color ];
				context.beginPath();
				context.arc( spark.x, spark.y, spark.size, 0, 7 );
				context.fill();
			}
			sparks = sparks.filter( ( spark ) => spark.life > 0 );
		}
		context.globalAlpha = 1;
		if ( alive ) {
			frame = view.requestAnimationFrame( draw );
		}
	};
	const queue = () => {
		if ( ! frame ) {
			frame = view.requestAnimationFrame( draw );
		}
	};

	resize();
	if ( kind === 'dotgrid' ) {
		drawGrid();
	}
	if ( typeof view.ResizeObserver !== 'undefined' ) {
		new view.ResizeObserver( () => {
			resize();
			queue();
		} ).observe( layer );
	}
	host.addEventListener(
		'pointermove',
		( event ) => {
			const box = canvas.getBoundingClientRect();
			mouse.px = event.clientX - box.left;
			mouse.py = event.clientY - box.top;
			mouse.inside = true;
			if ( kind === 'trail' && ! still ) {
				trail.push( { x: mouse.px, y: mouse.py, life: 1 } );
				
				if ( trail.length > 10 + amount * 6 ) {
					trail.shift();
				}
			}
			queue();
		},
		{ passive: true }
	);
	host.addEventListener( 'pointerleave', () => {
		mouse.inside = false;
		queue();
	} );
	if ( kind === 'burst' && ! still ) {
		host.addEventListener(
			'pointerdown',
			( event ) => {
				const box = canvas.getBoundingClientRect();
				sparks.push(
					...burstSparks(
						event.clientX - box.left,
						event.clientY - box.top,
						amount,
						size
					)
				);
				queue();
			},
			{ passive: true }
		);
	}
}








import { isPointerEffect, startPointerLayer } from './bg-fx-pointer';

export interface Dot {
	x: number;
	y: number;
	vx: number;
	vy: number;
	r: number;
	phase: number;
	color: number;
}










export function dotCount(
	amount: number,
	width: number,
	height: number,
	kind: 'stars' | 'particles'
): number {
	const per = kind === 'stars' ? 9000 : 22000;
	const base = ( width * height ) / per;
	return Math.max( 8, Math.min( 260, Math.round( ( base * amount ) / 5 ) ) );
}











export function makeDots(
	count: number,
	width: number,
	height: number,
	size: number,
	speed: number,
	seed = 1
): Dot[] {
	let state = Math.abs( Math.round( seed ) ) % 233280;
	const random = () => {
		
		state = ( state * 9301 + 49297 ) % 233280;
		return state / 233280;
	};
	const velocity = speed * 0.06;
	return Array.from( { length: count }, () => ( {
		x: random() * width,
		y: random() * height,
		vx: ( random() - 0.5 ) * velocity,
		vy: ( random() - 0.5 ) * velocity,
		r: ( 0.4 + random() * 0.9 ) * ( 0.6 + size * 0.22 ),
		phase: random() * Math.PI * 2,
		color: Math.floor( random() * 3 ),
	} ) );
}






function startLayer( layer: HTMLElement ): void {
	const canvas = layer.querySelector( 'canvas' );
	const context = canvas?.getContext( '2d' );
	const view = layer.ownerDocument.defaultView;
	if ( ! canvas || ! context || ! view ) {
		return;
	}
	const kind = layer.dataset.zzBgfx === 'particles' ? 'particles' : 'stars';
	const amount = Number( layer.dataset.amount ) || 5;
	const size = Number( layer.dataset.size ) || 5;
	const speed = Number( layer.dataset.speed ) || 5;
	const still =
		view.matchMedia?.( '(prefers-reduced-motion: reduce)' ).matches ??
		false;
	const style = view.getComputedStyle( layer );
	const colors = [ 1, 2, 3 ].map(
		( i ) =>
			style.getPropertyValue( `--zz-fx-c${ i }` ).trim() || 'currentcolor'
	);
	
	const probe = layer.ownerDocument.createElement( 'span' );
	layer.appendChild( probe );
	const solid = colors.map( ( color ) => {
		probe.style.color = color;
		return view.getComputedStyle( probe ).color;
	} );
	probe.remove();

	let dots: Dot[] = [];
	let width = 0;
	let height = 0;
	let frame = 0;
	let visible = false;
	const mouse = { x: -9999, y: -9999 };
	const ratio = Math.min( 2, view.devicePixelRatio || 1 );

	const resize = () => {
		width = layer.clientWidth;
		height = layer.clientHeight;
		canvas.width = Math.round( width * ratio );
		canvas.height = Math.round( height * ratio );
		context.setTransform( ratio, 0, 0, ratio, 0, 0 );
		dots = makeDots(
			dotCount( amount, width, height, kind ),
			width,
			height,
			size,
			speed,
			width + height
		);
	};

	const draw = ( time: number ) => {
		context.clearRect( 0, 0, width, height );
		for ( const dot of dots ) {
			if ( ! still ) {
				dot.x = ( dot.x + dot.vx + width ) % width;
				dot.y = ( dot.y + dot.vy + height ) % height;
			}
			
			if (
				kind === 'particles' &&
				layer.hasAttribute( 'data-interactive' )
			) {
				const dx = dot.x - mouse.x;
				const dy = dot.y - mouse.y;
				const near = dx * dx + dy * dy;
				if ( near < 9000 ) {
					dot.x += dx * 0.02;
					dot.y += dy * 0.02;
				}
			}
			const twinkle =
				kind === 'stars' && ! still
					? 0.45 +
						0.55 * Math.abs( Math.sin( time / 900 + dot.phase ) )
					: 1;
			context.globalAlpha = twinkle;
			context.fillStyle = solid[ dot.color ];
			context.beginPath();
			context.arc( dot.x, dot.y, dot.r, 0, Math.PI * 2 );
			context.fill();
		}
		if ( kind === 'particles' ) {
			
			const reach = 90 + size * 6;
			context.strokeStyle = solid[ 0 ];
			context.lineWidth = 0.8;
			for ( let i = 0; i < dots.length; i++ ) {
				for ( let j = i + 1; j < dots.length; j++ ) {
					const dx = dots[ i ].x - dots[ j ].x;
					const dy = dots[ i ].y - dots[ j ].y;
					const distance = Math.sqrt( dx * dx + dy * dy );
					if ( distance < reach ) {
						context.globalAlpha = 1 - distance / reach;
						context.beginPath();
						context.moveTo( dots[ i ].x, dots[ i ].y );
						context.lineTo( dots[ j ].x, dots[ j ].y );
						context.stroke();
					}
				}
			}
		}
		context.globalAlpha = 1;
		if ( visible && ! still ) {
			frame = view.requestAnimationFrame( draw );
		}
	};

	const play = () => {
		view.cancelAnimationFrame( frame );
		frame = view.requestAnimationFrame( draw );
	};

	resize();
	draw( 0 );
	if ( typeof view.ResizeObserver !== 'undefined' ) {
		new view.ResizeObserver( () => {
			resize();
			if ( ! visible || still ) {
				draw( 0 );
			}
		} ).observe( layer );
	}
	if ( still ) {
		return;
	}
	if ( typeof view.IntersectionObserver === 'undefined' ) {
		visible = true;
		play();
		return;
	}
	new view.IntersectionObserver( ( entries ) => {
		visible = entries.some( ( entry ) => entry.isIntersecting );
		if ( visible ) {
			play();
		} else {
			view.cancelAnimationFrame( frame );
		}
	} ).observe( layer );
	if ( layer.hasAttribute( 'data-interactive' ) ) {
		view.addEventListener(
			'pointermove',
			( event ) => {
				const box = canvas.getBoundingClientRect();
				mouse.x = event.clientX - box.left;
				mouse.y = event.clientY - box.top;
			},
			{ passive: true }
		);
	}
}







export function startBackgroundEffects( root: ParentNode ): void {
	root.querySelectorAll< HTMLElement >(
		'[data-zz-bgfx]:not([data-zz-bgfx-on])'
	).forEach( ( layer ) => {
		layer.dataset.zzBgfxOn = '';
		const kind = layer.dataset.zzBgfx ?? '';
		
		if ( isPointerEffect( kind ) ) {
			startPointerLayer( layer, kind );
		} else {
			startLayer( layer );
		}
	} );
}

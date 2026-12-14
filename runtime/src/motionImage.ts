







 
const TILED: Record< string, [ number, number ] > = {
	puzzle: [ 4, 3 ],
	tiles: [ 8, 6 ],
	blinds: [ 1, 8 ],
};

export const IMAGE_EFFECTS = [
	'pixel',
	'puzzle',
	'tiles',
	'blinds',
	'curtain',
	'circle',
	'settle',
];

 
const DURATION: Record< string, number > = {
	pixel: 1400,
	puzzle: 1300,
	tiles: 1100,
	blinds: 1000,
	curtain: 1200,
	circle: 1100,
	settle: 1400,
};

export function imageEffect( el: HTMLElement ): string {
	return el.getAttribute( 'data-zz-image' ) ?? '';
}

export function imageDuration( effect: string, duration?: number ): number {
	return duration ?? DURATION[ effect ] ?? 1000;
}

 
export interface Drawn {
	x: number;
	y: number;
	width: number;
	height: number;
}












export function drawnBox(
	natural: { width: number; height: number },
	width: number,
	height: number,
	fit: string
): Drawn {
	if ( ! natural.width || ! natural.height || fit === 'fill' ) {
		return { x: 0, y: 0, width, height };
	}
	const scale = ( fit === 'contain' ? Math.min : Math.max )(
		width / natural.width,
		height / natural.height
	);
	const w = natural.width * scale;
	const h = natural.height * scale;
	return { x: ( width - w ) / 2, y: ( height - h ) / 2, width: w, height: h };
}

 
export interface Tile {
	col: number;
	row: number;
	from: string;
	delay: number;
}









export function tilesFor(
	effect: string,
	duration: number,
	random: () => number = Math.random
): Tile[] {
	const [ cols, rows ] = TILED[ effect ] ?? [ 1, 1 ];
	const tiles: Tile[] = [];
	const total = cols * rows;
	for ( let row = 0; row < rows; row++ ) {
		for ( let col = 0; col < cols; col++ ) {
			const index = row * cols + col;
			if ( effect === 'puzzle' ) {
				const angle = random() * Math.PI * 2;
				const far = 60 + random() * 80;
				tiles.push( {
					col,
					row,
					from: `translate(${ Math.round(
						Math.cos( angle ) * far
					) }%, ${ Math.round(
						Math.sin( angle ) * far
					) }%) rotate(${ Math.round( random() * 90 - 45 ) }deg) scale(.6)`,
					delay: Math.round( random() * duration * 0.35 ),
				} );
			} else if ( effect === 'blinds' ) {
				tiles.push( {
					col,
					row,
					from: 'scaleY(0)',
					delay: Math.round( ( index / total ) * duration * 0.4 ),
				} );
			} else {
				tiles.push( {
					col,
					row,
					from: 'scale(.4)',
					delay: Math.round( random() * duration * 0.5 ),
				} );
			}
		}
	}
	return tiles;
}

 
const style = ( el: Element ) =>
	el.ownerDocument.defaultView!.getComputedStyle( el );

 
function layer( el: HTMLElement, img: HTMLImageElement ): HTMLElement {
	const doc = el.ownerDocument;
	const box = doc.createElement( 'span' );
	box.className = 'zz-image-fx';
	box.setAttribute( 'aria-hidden', 'true' );
	Object.assign( box.style, {
		left: `${ img.offsetLeft }px`,
		top: `${ img.offsetTop }px`,
		width: `${ img.offsetWidth }px`,
		height: `${ img.offsetHeight }px`,
		borderRadius: style( img ).borderRadius,
	} );
	el.append( box );
	return box;
}

function tiled(
	el: HTMLElement,
	img: HTMLImageElement,
	effect: string,
	duration: number
): Promise< void > {
	const [ cols, rows ] = TILED[ effect ];
	const box = layer( el, img );
	const width = img.offsetWidth;
	const height = img.offsetHeight;
	const drawn = drawnBox(
		{ width: img.naturalWidth, height: img.naturalHeight },
		width,
		height,
		style( img ).objectFit
	);
	const src = img.currentSrc || img.src;
	const tileW = width / cols;
	const tileH = height / rows;
	const runs = tilesFor( effect, duration ).map( ( tile ) => {
		const piece = el.ownerDocument.createElement( 'span' );
		Object.assign( piece.style, {
			left: `${ tile.col * tileW }px`,
			top: `${ tile.row * tileH }px`,
			
			width: `${ tileW + 0.5 }px`,
			height: `${ tileH + 0.5 }px`,
			backgroundImage: `url("${ src.replace( /"/g, '%22' ) }")`,
			backgroundSize: `${ drawn.width }px ${ drawn.height }px`,
			backgroundPosition: `${ drawn.x - tile.col * tileW }px ${
				drawn.y - tile.row * tileH
			}px`,
			transformOrigin: effect === 'blinds' ? 'center top' : 'center',
		} );
		box.append( piece );
		return piece.animate(
			[
				{ transform: tile.from, opacity: 0 },
				{ transform: 'none', opacity: 1 },
			],
			{
				duration: duration * ( effect === 'puzzle' ? 0.65 : 0.5 ),
				delay: tile.delay,
				easing: 'cubic-bezier(.2,.8,.2,1)',
				fill: 'backwards',
			}
		).finished;
	} );
	return Promise.all( runs )
		.catch( () => {} )
		.then( () => box.remove() );
}

 
function pixelate(
	el: HTMLElement,
	img: HTMLImageElement,
	duration: number
): Promise< void > {
	const view = el.ownerDocument.defaultView!;
	const box = layer( el, img );
	const width = Math.max( 1, img.offsetWidth );
	const height = Math.max( 1, img.offsetHeight );
	const canvas = el.ownerDocument.createElement( 'canvas' );
	canvas.width = width;
	canvas.height = height;
	box.append( canvas );
	const small = el.ownerDocument.createElement( 'canvas' );
	const ctx = canvas.getContext( '2d' );
	const smallCtx = small.getContext( '2d' );
	if ( ! ctx || ! smallCtx ) {
		box.remove();
		return Promise.resolve();
	}
	const drawn = drawnBox(
		{ width: img.naturalWidth, height: img.naturalHeight },
		width,
		height,
		style( img ).objectFit
	);
	const sizes = [ 64, 40, 24, 14, 8, 4, 2 ];
	const draw = ( block: number ) => {
		const w = Math.max( 1, Math.ceil( width / block ) );
		const h = Math.max( 1, Math.ceil( height / block ) );
		small.width = w;
		small.height = h;
		smallCtx.drawImage(
			img,
			drawn.x / block,
			drawn.y / block,
			drawn.width / block,
			drawn.height / block
		);
		ctx.imageSmoothingEnabled = false;
		ctx.clearRect( 0, 0, width, height );
		ctx.drawImage( small, 0, 0, w, h, 0, 0, width, height );
	};
	return new Promise( ( resolve ) => {
		let start = 0;
		let shown = -1;
		const frame = ( now: number ) => {
			start ||= now;
			const t = ( now - start ) / duration;
			const step = Math.min(
				sizes.length - 1,
				Math.floor( t * sizes.length )
			);
			if ( step !== shown ) {
				shown = step;
				try {
					draw( sizes[ step ] );
				} catch {
					
					box.remove();
					resolve();
					return;
				}
			}
			if ( t < 1 ) {
				view.requestAnimationFrame( frame );
			} else {
				box.remove();
				resolve();
			}
		};
		view.requestAnimationFrame( frame );
	} );
}

const playing = new WeakMap< HTMLElement, boolean >();









export function runImage(
	el: HTMLElement,
	duration?: number,
	delay = 0
): void {
	const effect = imageEffect( el );
	const img = el.querySelector( 'img' );
	const view = el.ownerDocument.defaultView;
	if (
		! img ||
		! view ||
		playing.get( el ) ||
		! ( effect === 'pixel' || TILED[ effect ] )
	) {
		return;
	}
	playing.set( el, true );
	const time = imageDuration( effect, duration );
	img.style.opacity = '0';
	const host = el;
	const position = style( host ).position;
	if ( position === 'static' ) {
		host.style.position = 'relative';
	}
	const end = () => {
		img.style.opacity = '';
		if ( position === 'static' ) {
			host.style.position = '';
		}
		playing.delete( el );
	};
	const ready = img.complete
		? Promise.resolve()
		: img.decode().catch( () => {} );
	ready
		.then(
			() =>
				new Promise< void >( ( resolve ) =>
					view.setTimeout( resolve, delay )
				)
		)
		.then( () =>
			effect === 'pixel'
				? pixelate( el, img, time )
				: tiled( el, img, effect, time )
		)
		.catch( () => {} )
		.then( end );
}

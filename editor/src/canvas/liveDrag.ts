















import type { DropPosition } from '../document/move';
import { stillRect } from './stillRect';

export interface Point {
	x: number;
	y: number;
}

export interface Box {
	left: number;
	top: number;
	width: number;
	height: number;
}

const NODE = '[data-zz-id]';
const LAYER_ID = 'zz-drag-layer';
 
const MAX_GHOST = { width: 560, height: 320 };
 
const MAX_WIDGET = 480;
 
const LAYOUT_TYPES = [ 'section', 'container', 'global' ];
const DURATION = 200;
const EASING = 'cubic-bezier(.2,.8,.2,1)';






export const LIVE_DRAG_CSS = `
[data-zz-dragging] { visibility: hidden !important; }
/* Il buco che si sposta non deve far scorrere la pagina (scroll anchoring, ZB-1063). */
html:has([data-zz-dragging], [data-zz-incoming]), html:has([data-zz-dragging], [data-zz-incoming]) body { overflow-anchor: none; }
#${ LAYER_ID } { position: fixed; inset: 0; z-index: 2147483000; pointer-events: none; overflow: hidden; }
.zz-drag-ghost { position: absolute; left: 0; top: 0; box-sizing: border-box; overflow: hidden; border-radius: 10px; opacity: .96; box-shadow: 0 2px 6px rgb(0 0 0 / 12%), 0 24px 56px -12px rgb(0 0 0 / 35%); will-change: translate, scale; }
/* Niente animazioni durante il trascinamento (ZB-1290): né nella copia né nel buco; ripartono al rilascio. */
.zz-drag-ghost, .zz-drag-ghost *, [data-zz-dragging], [data-zz-dragging] * { animation: none !important; transition: none !important; }
.zz-drag-ghost [data-zz-ghost-shell] { display: contents !important; }
.zz-drag-ghost [data-zz-ghost-shell]::before, .zz-drag-ghost [data-zz-ghost-shell]::after { content: none !important; display: none !important; }
.zz-drag-spot { position: absolute; left: 0; top: 0; box-sizing: border-box; border: 2px dashed #5b4a86; border-radius: 10px; background: rgb(208 234 99 / 22%); transition: translate .2s ${ EASING }, width .2s ${ EASING }, height .2s ${ EASING }; }
.zz-drag-iframe { display: block; background: #eef1ec; }
`;








export function ghostScale( width: number, height: number ): number {
	if ( width <= 0 || height <= 0 ) {
		return 1;
	}
	return Math.min( 1, MAX_GHOST.width / width, MAX_GHOST.height / height );
}

 
const nodeOf = ( el: Element | null ): HTMLElement | null =>
	( el?.closest( NODE ) as HTMLElement | null ) ?? null;

 
const parentNodeOf = ( el: Element ): HTMLElement | null =>
	nodeOf( el.parentElement );

 
export function nodeChildren( el: Element ): HTMLElement[] {
	return Array.from( el.querySelectorAll< HTMLElement >( NODE ) ).filter(
		( child ) => parentNodeOf( child ) === el
	);
}

 
export function childrenBox( target: HTMLElement ): HTMLElement {
	const kids = nodeChildren( target );
	if ( kids.length ) {
		return kids[ kids.length - 1 ].parentElement as HTMLElement;
	}
	return (
		target.querySelector< HTMLElement >( ':scope > .zz-section__inner' ) ??
		
		target.querySelector< HTMLElement >(
			`[data-zz-children="${ target.dataset.zzId ?? '' }"]`
		) ??
		target
	);
}









export function placeElement(
	el: HTMLElement,
	target: HTMLElement,
	position: DropPosition
): boolean {
	if ( position === 'before' ) {
		if ( target.previousElementSibling === el ) {
			return false;
		}
		target.before( el );
		return true;
	}
	if ( position === 'after' ) {
		if ( target.nextElementSibling === el ) {
			return false;
		}
		target.after( el );
		return true;
	}
	const box = childrenBox( target );
	if ( el.parentElement === box && ! el.nextElementSibling ) {
		return false;
	}
	box.appendChild( el );
	return true;
}







export function flipOffsets< K >(
	items: { key: K; ancestor: K | null; before: Box; after: Box }[]
): Map< K, Point > {
	const raw = new Map< K, Point >(
		items.map( ( item ) => [
			item.key,
			{
				x: item.before.left - item.after.left,
				y: item.before.top - item.after.top,
			},
		] )
	);
	const out = new Map< K, Point >();
	for ( const item of items ) {
		const own = raw.get( item.key )!;
		const up =
			item.ancestor !== null ? raw.get( item.ancestor ) : undefined;
		const x = own.x - ( up?.x ?? 0 );
		const y = own.y - ( up?.y ?? 0 );
		if ( Math.abs( x ) > 0.5 || Math.abs( y ) > 0.5 ) {
			out.set( item.key, { x, y } );
		}
	}
	return out;
}


const boxOf = ( el: Element ): Box => {
	const { left, top, width, height } = stillRect( el as HTMLElement );
	return { left, top, width, height };
};

 
const MOTION_ATTRIBUTES = [
	'data-zz-motion',
	'data-zz-scroll',
	'data-zz-mouse',
	'data-zz-parallax',
	'data-zz-loop',
	'data-zz-text',
	'data-zz-image',
	'data-zz-stagger',
	'data-zz-motion-every',
];

 
export const animated = ( view: Window ) =>
	typeof ( view as unknown as { Element?: typeof Element } ).Element
		?.prototype.animate === 'function' &&
	! (
		view.matchMedia?.( '(prefers-reduced-motion: reduce)' ).matches ?? false
	);

 
function neutralize( el: HTMLElement ): void {
	for ( const each of [ el, ...el.querySelectorAll< HTMLElement >( '*' ) ] ) {
		each.removeAttribute( 'id' );
		each.removeAttribute( 'data-zz-id' );
		each.removeAttribute( 'data-zz-dragging' );
		MOTION_ATTRIBUTES.forEach( ( name ) => each.removeAttribute( name ) );
		each.classList.remove(
			'zz-motion-play',
			'zz-effect-play',
			'zz-fx',
			'zz-tilt',
			'zz-hover-play'
		);
		each.removeAttribute( 'contenteditable' );
	}
}

 
function quiet( copy: HTMLElement, original: HTMLElement ): void {
	const frames = copy.querySelectorAll( 'iframe' );
	const real = original.querySelectorAll( 'iframe' );
	frames.forEach( ( frame, i ) => {
		const box = real[ i ]?.getBoundingClientRect();
		const stand = frame.ownerDocument.createElement( 'div' );
		stand.className = 'zz-drag-iframe';
		stand.style.width = `${ box?.width ?? 0 }px`;
		stand.style.height = `${ box?.height ?? 0 }px`;
		frame.replaceWith( stand );
	} );
	copy.querySelectorAll( 'video' ).forEach( ( video ) => {
		video.removeAttribute( 'autoplay' );
		video.preload = 'none';
	} );
}

 
function backdrop( el: HTMLElement ): string {
	const view = el.ownerDocument.defaultView;
	for ( let each: Element | null = el; each && view; ) {
		const color = view.getComputedStyle( each ).backgroundColor;
		if (
			color &&
			color !== 'transparent' &&
			! /rgba\([^)]*,\s*0\)$/.test( color )
		) {
			return color;
		}
		each = each.parentElement;
	}
	return '#fff';
}







export class Reflow {
	private flips = new Map< HTMLElement, Animation >();

	



	constructor(
		private readonly el: HTMLElement,
		private readonly motion: boolean
	) {}

	





	run( move: () => boolean, around?: HTMLElement | null ): boolean {
		const from = this.el.isConnected ? parentNodeOf( this.el ) : null;
		
		// eslint-disable-next-line @wordpress/no-unused-vars-before-return
		const before = this.measure( [ from, around ?? null ] );
		
		this.cancel();
		if ( ! move() ) {
			return false;
		}
		if ( ! this.motion ) {
			return true;
		}
		const to = this.el.isConnected ? parentNodeOf( this.el ) : null;
		const after = this.measure( [ to ], before );
		const items = [ ...after.entries() ]
			.filter( ( [ el ] ) => before.has( el ) )
			.map( ( [ el, box ] ) => {
				let ancestor: HTMLElement | null = parentNodeOf( el );
				while ( ancestor && ! after.has( ancestor ) ) {
					ancestor = parentNodeOf( ancestor );
				}
				return {
					key: el,
					ancestor,
					before: before.get( el )!,
					after: box,
				};
			} );
		for ( const [ el, offset ] of flipOffsets( items ) ) {
			this.flips.set(
				el,
				el.animate(
					[
						{ translate: `${ offset.x }px ${ offset.y }px` },
						{ translate: '0 0' },
					],
					{ duration: DURATION, easing: EASING, composite: 'add' }
				)
			);
		}
		return true;
	}

	 
	cancel(): void {
		this.flips.forEach( ( animation ) => animation.cancel() );
		this.flips.clear();
	}

	



	get moving(): boolean {
		for ( const animation of this.flips.values() ) {
			if ( animation.playState === 'running' ) {
				return true;
			}
		}
		return false;
	}

	






	private measure(
		roots: ( HTMLElement | null )[],
		known?: Map< HTMLElement, Box >
	): Map< HTMLElement, Box > {
		const out = new Map< HTMLElement, Box >();
		const add = ( el: HTMLElement ) => {
			if ( el !== this.el && ! out.has( el ) ) {
				out.set( el, boxOf( el ) );
			}
		};
		const seen = new Set< HTMLElement >();
		for ( const root of roots ) {
			for ( let each = root; each && ! seen.has( each ); ) {
				seen.add( each );
				nodeChildren( each ).forEach( add );
				each = parentNodeOf( each );
			}
		}
		known?.forEach( ( _, el ) => el.isConnected && add( el ) );
		return out;
	}
}

export class LiveDrag {
	readonly el: HTMLElement;
	private readonly doc: Document;
	private readonly view: Window;
	private readonly layer: HTMLElement;
	private readonly ghost: HTMLElement;
	private readonly spot: HTMLElement;
	private readonly origin: { parent: Node; next: Node | null };
	private grab: Point;
	private readonly start: Box;
	private readonly scale: number;
	private readonly motion: boolean;
	private point: Point;
	private spotBox: Box | null = null;
	private readonly reflow: Reflow;

	



	constructor( el: HTMLElement, point: Point ) {
		this.el = el;
		this.doc = el.ownerDocument;
		this.view = this.doc.defaultView as Window;
		this.motion = animated( this.view );
		this.reflow = new Reflow( el, this.motion );
		this.point = point;
		this.start = boxOf( el );
		this.origin = {
			parent: el.parentNode as Node,
			next: el.nextSibling,
		};
		this.grab = {
			x: Math.min(
				Math.max( point.x - this.start.left, 0 ),
				this.start.width
			),
			y: Math.min(
				Math.max( point.y - this.start.top, 0 ),
				this.start.height
			),
		};
		
		const layout = LAYOUT_TYPES.includes( el.dataset.zzType ?? '' );
		this.scale = layout
			? ghostScale( this.start.width, this.start.height )
			: 1;

		this.layer =
			this.doc.getElementById( LAYER_ID ) ??
			this.doc.body.appendChild(
				Object.assign( this.doc.createElement( 'div' ), {
					id: LAYER_ID,
				} )
			);
		this.layer.setAttribute( 'aria-hidden', 'true' );
		this.spot = this.layer.appendChild( this.doc.createElement( 'div' ) );
		this.spot.className = 'zz-drag-spot';
		this.ghost = this.layer.appendChild( this.makeGhost( layout ) );
		if ( ! layout ) {
			
			const ghost = boxOf( this.ghost );
			this.grab = {
				x: Math.min( this.grab.x, Math.max( ghost.width - 12, 0 ) ),
				y: Math.min( this.grab.y, Math.max( ghost.height - 6, 0 ) ),
			};
			this.ghost.style.transformOrigin = `${ this.grab.x }px ${ this.grab.y }px`;
		}

		
		for ( const each of [ el, ...el.querySelectorAll( '*' ) ] ) {
			each.classList.remove( 'zz-motion-play', 'zz-effect-play' );
		}
		el.setAttribute( 'data-zz-dragging', '' );
		this.updateSpot( true );
		this.follow( point );
		
		if ( this.motion && this.scale !== 1 ) {
			this.ghost.animate(
				[ { scale: '1' }, { scale: String( this.scale ) } ],
				{
					duration: 160,
					easing: EASING,
				}
			);
		}
	}

	 
	private makeGhost( layout: boolean ): HTMLElement {
		const ghost = this.doc.createElement( 'div' );
		ghost.className = 'zz-drag-ghost';
		if ( layout ) {
			ghost.style.width = `${ this.start.width }px`;
		}
		ghost.style.background = backdrop( this.el );
		ghost.style.transformOrigin = `${ this.grab.x }px ${ this.grab.y }px`;
		ghost.style.scale = String( this.scale );

		const chain: HTMLElement[] = [];
		for (
			let each = this.el.parentElement;
			each && each !== this.doc.body;
			each = each.parentElement
		) {
			chain.unshift( each );
		}
		let host: HTMLElement = ghost;
		for ( const ancestor of chain ) {
			const shell = ancestor.cloneNode( false ) as HTMLElement;
			neutralize( shell );
			shell.setAttribute( 'data-zz-ghost-shell', '' );
			shell.removeAttribute( 'style' );
			host = host.appendChild( shell );
		}
		const copy = this.el.cloneNode( true ) as HTMLElement;
		neutralize( copy );
		quiet( copy, this.el );
		for ( const [ property, value ] of [
			...( layout
				? [
						[ 'width', `${ this.start.width }px` ],
						[ 'max-width', 'none' ],
					]
				: [
						[ 'width', 'max-content' ],
						[
							'max-width',
							`${ Math.min( this.start.width, MAX_WIDGET ) }px`,
						],
					] ),
			[ 'margin', '0' ],
			[ 'position', 'relative' ],
			[ 'inset', 'auto' ],
			[ 'transform', 'none' ],
			[ 'opacity', '1' ],
			[ 'visibility', 'visible' ],
			[ 'flex', 'none' ],
		] ) {
			copy.style.setProperty( property, value, 'important' );
		}
		host.appendChild( copy );
		return ghost;
	}

	




	follow( point: Point ): void {
		this.point = point;
		this.ghost.style.translate = `${ point.x - this.grab.x }px ${
			point.y - this.grab.y
		}px`;
	}

	 
	updateSpot( instant = false ): void {
		const box = boxOf( this.el );
		const same =
			this.spotBox &&
			Math.abs( this.spotBox.left - box.left ) < 0.5 &&
			Math.abs( this.spotBox.top - box.top ) < 0.5 &&
			Math.abs( this.spotBox.width - box.width ) < 0.5 &&
			Math.abs( this.spotBox.height - box.height ) < 0.5;
		if ( same ) {
			return;
		}
		this.spotBox = box;
		if ( instant || ! this.motion ) {
			this.spot.style.transition = 'none';
		}
		this.spot.style.translate = `${ box.left }px ${ box.top }px`;
		this.spot.style.width = `${ box.width }px`;
		this.spot.style.height = `${ box.height }px`;
		if ( instant || ! this.motion ) {
			
			void this.spot.offsetWidth;
			this.spot.style.transition = '';
		}
	}

	






	place( target: HTMLElement, position: DropPosition ): void {
		if ( target === this.el || this.el.contains( target ) ) {
			return;
		}
		this.reflow.run(
			() => placeElement( this.el, target, position ),
			position === 'inside' ? target : parentNodeOf( target )
		);
		this.updateSpot();
	}

	 
	get moving(): boolean {
		return this.reflow.moving;
	}

	 
	snap(): void {
		this.reflow.cancel();
	}

	





	finish( keep: boolean ): Promise< void > {
		if ( ! keep ) {
			this.restore();
		}
		const done = () => {
			this.el.removeAttribute( 'data-zz-dragging' );
			this.ghost.remove();
			this.spot.remove();
			if ( ! this.layer.childElementCount ) {
				this.layer.remove();
			}
		};
		if ( ! this.motion || ! this.ghost.isConnected ) {
			done();
			return Promise.resolve();
		}
		this.spot.style.opacity = '0';
		const to = boxOf( this.el );
		const land = this.ghost.animate(
			[
				{
					translate: this.ghost.style.translate,
					scale: String( this.scale ),
					opacity: 0.96,
				},
				{
					translate: `${ to.left + this.grab.x * ( to.width / this.start.width - 1 ) }px ${ to.top + this.grab.y * ( to.width / this.start.width - 1 ) }px`,
					scale: String( to.width / this.start.width || 1 ),
					opacity: 0.6,
				},
			],
			{ duration: 180, easing: EASING, fill: 'forwards' }
		);
		return land.finished.then( done, done );
	}

	 
	restore(): void {
		if ( ! this.origin.parent.isConnected ) {
			return;
		}
		this.reflow.run(
			() => {
				if (
					this.el.parentNode === this.origin.parent &&
					this.el.nextSibling === this.origin.next
				) {
					return false;
				}
				this.origin.parent.insertBefore(
					this.el,
					this.origin.next?.parentNode === this.origin.parent
						? this.origin.next
						: null
				);
				return true;
			},
			nodeOf( this.origin.parent as Element )
		);
	}

	 
	destroy(): void {
		this.reflow.cancel();
		this.el.removeAttribute( 'data-zz-dragging' );
		this.ghost.remove();
		this.spot.remove();
		if ( ! this.layer.childElementCount ) {
			this.layer.remove();
		}
	}
}

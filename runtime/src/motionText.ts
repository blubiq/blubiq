









 
export const TEXT_EFFECTS: Record< string, 'chars' | 'words' | 'marks' > = {
	typewriter: 'chars',
	letters: 'chars',
	flip: 'chars',
	scramble: 'chars',
	words: 'words',
	highlight: 'marks',
};

const SKIP = 'script, style, svg, textarea, input, select, .zz-sr';

 
function textNodes( root: HTMLElement ): Text[] {
	const doc = root.ownerDocument;
	const walker = doc.createTreeWalker( root, 4   );
	const nodes: Text[] = [];
	for ( let node = walker.nextNode(); node; node = walker.nextNode() ) {
		const parent = node.parentElement;
		if ( node.nodeValue?.trim() && ! parent?.closest( SKIP ) ) {
			nodes.push( node as Text );
		}
	}
	return nodes;
}









export function splitText(
	root: HTMLElement,
	mode: 'chars' | 'words' | 'marks'
): number {
	const doc = root.ownerDocument;
	let count = 0;
	for ( const node of textNodes( root ) ) {
		const fragment = doc.createDocumentFragment();
		if ( mode === 'marks' ) {
			const mark = doc.createElement( 'span' );
			mark.className = 'zz-hl';
			mark.style.setProperty( '--i', String( count++ ) );
			mark.textContent = node.nodeValue;
			fragment.append( mark );
		} else {
			for ( const part of ( node.nodeValue ?? '' ).split( /(\s+)/ ) ) {
				if ( ! part ) {
					continue;
				}
				if ( /^\s+$/.test( part ) ) {
					fragment.append( part );
					continue;
				}
				const word = doc.createElement( 'span' );
				word.className = 'zz-wd';
				if ( mode === 'words' ) {
					word.style.setProperty( '--i', String( count++ ) );
					word.textContent = part;
				} else {
					for ( const char of Array.from( part ) ) {
						const span = doc.createElement( 'span' );
						span.className = 'zz-ch';
						span.dataset.c = char;
						span.style.setProperty( '--i', String( count++ ) );
						span.textContent = char;
						word.append( span );
					}
				}
				fragment.append( word );
			}
		}
		node.replaceWith( fragment );
	}
	root.style.setProperty( '--zz-n', String( Math.max( 1, count ) ) );
	root.classList.add( 'zz-split' );
	
	if ( mode === 'chars' && /^(H[1-6]|A)$/.test( root.tagName ) ) {
		root.setAttribute( 'aria-label', root.textContent?.trim() ?? '' );
	}
	return count;
}

 
const TIMING: Record< string, [ number, number ] > = {
	typewriter: [ 45, 0 ],
	letters: [ 30, 600 ],
	flip: [ 35, 600 ],
	scramble: [ 0, 1200 ],
	words: [ 70, 700 ],
	highlight: [ 120, 900 ],
};









export function textTotal(
	effect: string,
	count: number,
	duration?: number
): number {
	const [ step, piece ] = TIMING[ effect ] ?? [ 0, 0 ];
	if ( effect === 'scramble' ) {
		return duration ?? piece;
	}
	return ( duration ?? step * count ) + piece;
}

 
export function textEffect( el: HTMLElement ): string {
	return el.getAttribute( 'data-zz-text' ) ?? '';
}

const GLYPHS =
	'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#%&*+=?';












export function scrambleChar(
	index: number,
	total: number,
	t: number,
	char: string,
	random: number
): string {
	const settle = 0.3 + ( 0.7 * ( index + 1 ) ) / Math.max( 1, total );
	if ( t >= settle || /\s/.test( char ) ) {
		return char;
	}
	return GLYPHS[ Math.floor( random * GLYPHS.length ) % GLYPHS.length ];
}

const running = new WeakMap< HTMLElement, number >();









export function scramble(
	root: HTMLElement,
	duration = 1200,
	delay = 0
): void {
	const view = root.ownerDocument.defaultView;
	if ( ! view ) {
		return;
	}
	const chars = Array.from(
		root.querySelectorAll< HTMLElement >( '.zz-ch' )
	);
	view.cancelAnimationFrame( running.get( root ) ?? 0 );
	let start = 0;
	let last = 0;
	const frame = ( now: number ) => {
		start ||= now + delay;
		const t = Math.max( 0, ( now - start ) / duration );
		
		if ( now - last > 50 || t >= 1 ) {
			last = now;
			chars.forEach( ( span, index ) => {
				const char = span.dataset.c ?? '';
				span.textContent = scrambleChar(
					index,
					chars.length,
					t,
					char,
					Math.random()
				);
			} );
		}
		if ( t < 1 ) {
			running.set( root, view.requestAnimationFrame( frame ) );
		} else {
			running.delete( root );
		}
	};
	running.set( root, view.requestAnimationFrame( frame ) );
}










export function previewText( el: HTMLElement, duration?: number ): () => void {
	const mode = TEXT_EFFECTS[ textEffect( el ) ];
	const view = el.ownerDocument.defaultView;
	if ( ! mode || ! view || el.classList.contains( 'zz-split' ) ) {
		return () => {};
	}
	const original = Array.from( el.childNodes );
	const label = el.getAttribute( 'aria-label' );
	const copy = el.cloneNode( true ) as HTMLElement;
	const count = splitText( copy, mode );
	el.replaceChildren( ...Array.from( copy.childNodes ) );
	el.style.setProperty( '--zz-n', String( Math.max( 1, count ) ) );
	el.classList.add( 'zz-split' );
	const total = textTotal( textEffect( el ), count, duration );
	if ( textEffect( el ) === 'scramble' ) {
		scramble( el, total );
	}
	let done = false;
	const restore = () => {
		if ( done ) {
			return;
		}
		done = true;
		view.clearTimeout( timer );
		el.removeEventListener( 'pointerdown', restore );
		el.removeEventListener( 'focusin', restore );
		view.cancelAnimationFrame( running.get( el ) ?? 0 );
		el.replaceChildren( ...original );
		el.classList.remove( 'zz-split' );
		el.style.removeProperty( '--zz-n' );
		if ( label === null ) {
			el.removeAttribute( 'aria-label' );
		}
	};
	const timer = view.setTimeout( restore, total + 400 );
	el.addEventListener( 'pointerdown', restore );
	el.addEventListener( 'focusin', restore );
	return restore;
}

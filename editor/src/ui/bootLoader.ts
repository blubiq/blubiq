









import { nextProgress, PROGRESS_START } from './progress';
import { reducedMotion } from './easing';

 
export const BOOT_INTRO = 4020;
 
export const BOOT_SPIN = 1080;
 
export const BOOT_SPINS = 3;
export const BOOT_FULL = BOOT_INTRO + BOOT_SPINS * BOOT_SPIN;
 
const STEP_MS = 250;

type BootWindow = Window & {
	blubiqBootLoader?: boolean;
	blubiqBootReady?: boolean;
	blubiqBootFail?: ( reason: string ) => void;
};










export function bootProgress(
	work: number,
	elapsed: number,
	reduced = false
): number {
	if ( reduced ) {
		return work;
	}
	const time = Math.max(
		PROGRESS_START,
		Math.min( 100, ( elapsed / BOOT_FULL ) * 100 )
	);
	return Math.min( work, time );
}







function elapsedOf( loader: HTMLElement ): number {
	const layer = loader.querySelector< SVGGElement >( '.zz-boot__layer' );
	const time = layer?.getAnimations?.()[ 0 ]?.currentTime;
	return typeof time === 'number' ? time : performance.now();
}







export function failBootLoader( reason: string ): void {
	( window as BootWindow ).blubiqBootFail?.( reason );
}









export function finishBootLoader(
	ready: Promise< unknown >,
	root: HTMLElement
): void {
	const loader = document.getElementById( 'zz-boot' );
	if ( ! loader ) {
		return;
	}
	const win = window as BootWindow;
	
	const skip = win.blubiqBootLoader === false;
	const bar = loader.querySelector< HTMLElement >( '.zz-progress__bar' );
	const reduced = reducedMotion();
	let work = PROGRESS_START;
	const paint = ( value: number ) => {
		if ( bar ) {
			bar.style.transform = `scaleX(${ value / 100 })`;
		}
	};
	const step = setInterval( () => {
		work = nextProgress( work, Math.random() );
		paint( bootProgress( work, elapsedOf( loader ), reduced ) );
	}, STEP_MS );
	root.inert = true;

	const leave = () => {
		clearInterval( step );
		root.inert = false;
		if ( skip ) {
			loader.remove();
			return;
		}
		paint( 100 );
		loader.querySelector( '.zz-progress' )?.classList.add( 'is-done' );
		loader.classList.add( 'is-leaving' );
		loader.addEventListener( 'transitionend', () => loader.remove(), {
			once: true,
		} );
		setTimeout( () => loader.remove(), 400 );
	};
	void ready.then( () => {
		win.blubiqBootReady = true;
		work = 100;
		leave();
	} );
}

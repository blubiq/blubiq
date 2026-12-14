




 
export const reducedMotion = (): boolean =>
	typeof window !== 'undefined' &&
	!! window.matchMedia?.( '(prefers-reduced-motion: reduce)' ).matches;

 
export const easeOutCubic = ( t: number ): number => 1 - Math.pow( 1 - t, 3 );

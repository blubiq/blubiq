













export function loopTarget(
	current: number,
	start: number,
	end: number
): number | null {
	return end > start && current >= end - 0.05 ? start : null;
}






export function startBackgroundLoops( root: ParentNode ): void {
	root.querySelectorAll< HTMLVideoElement >(
		'video[data-zz-bg-end]:not([data-zz-bg-loop])'
	).forEach( ( video ) => {
		video.dataset.zzBgLoop = '';
		const start = Number( video.dataset.zzBgStart ) || 0;
		const end = Number( video.dataset.zzBgEnd ) || 0;
		const check = () => {
			const target = loopTarget( video.currentTime, start, end );
			if ( target !== null ) {
				video.currentTime = target;
				void video.play()?.catch( () => {} );
			}
		};
		video.addEventListener( 'timeupdate', check );
		
		video.addEventListener( 'pause', check );
	} );
}

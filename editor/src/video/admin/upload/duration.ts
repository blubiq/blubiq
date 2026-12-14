






 
const TIMEOUT = 5000;







export function readDuration(
	file: File,
	timeout = TIMEOUT
): Promise< number > {
	return new Promise( ( resolve ) => {
		if (
			typeof document === 'undefined' ||
			typeof URL.createObjectURL !== 'function'
		) {
			resolve( 0 );
			return;
		}
		let url = '';
		let settled = false;
		const video = document.createElement( 'video' );
		const finish = ( seconds: number ) => {
			if ( settled ) {
				return;
			}
			settled = true;
			window.clearTimeout( timer );
			video.onloadedmetadata = null;
			video.onerror = null;
			
			video.removeAttribute( 'src' );
			video.load();
			URL.revokeObjectURL( url );
			resolve( Number.isFinite( seconds ) && seconds > 0 ? seconds : 0 );
		};
		const timer = window.setTimeout( () => finish( 0 ), timeout );
		try {
			url = URL.createObjectURL( file );
			video.preload = 'metadata';
			video.muted = true;
			video.onloadedmetadata = () => finish( video.duration );
			video.onerror = () => finish( 0 );
			video.src = url;
		} catch {
			finish( 0 );
		}
	} );
}

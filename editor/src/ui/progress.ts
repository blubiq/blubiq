






const tasks = new Set< string >();
const listeners = new Set< () => void >();

const emit = () => listeners.forEach( ( listener ) => listener() );






export function startProgress( name: string ): void {
	if ( ! tasks.has( name ) ) {
		tasks.add( name );
		emit();
	}
}






export function endProgress( name: string ): void {
	if ( tasks.delete( name ) ) {
		emit();
	}
}

 
export const progressBusy = (): boolean => tasks.size > 0;







export function subscribeProgress( listener: () => void ): () => void {
	listeners.add( listener );
	return () => {
		listeners.delete( listener );
	};
}







export function whenProgressDone( names: string[] ): Promise< void > {
	return new Promise( ( resolve ) => {
		let stop = () => {};
		const check = () => {
			if ( names.every( ( name ) => ! tasks.has( name ) ) ) {
				stop();
				resolve();
			}
		};
		stop = subscribeProgress( check );
		check();
	} );
}

 
export const PROGRESS_START = 12;
export const PROGRESS_CAP = 90;









export function nextProgress( value: number, random: number ): number {
	const room = PROGRESS_CAP - value;
	if ( room <= 0 ) {
		return value;
	}
	
	const step = Math.max( 0.5, room * ( 0.1 + random * 0.2 ) );
	return Math.min( PROGRESS_CAP, value + step );
}





export function leaveProgress(): void {
	startProgress( 'leave' );
	setTimeout( () => endProgress( 'leave' ), 10000 );
}

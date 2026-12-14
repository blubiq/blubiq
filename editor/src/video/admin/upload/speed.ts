




 
const WINDOW = 10000;

 
const MIN_SPAN = 1500;

export class SpeedMeter {
	private samples: { at: number; bytes: number }[] = [];
	private total = 0;

	





	add( bytes: number, now = Date.now() ): void {
		if ( 0 === this.samples.length ) {
			this.samples.push( { at: now, bytes: 0 } );
		}
		this.total += bytes;
		this.samples.push( { at: now, bytes: this.total } );
		this.prune( now );
	}

	




	rate( now = Date.now() ): number {
		this.prune( now );
		const first = this.samples[ 0 ];
		const last = this.samples[ this.samples.length - 1 ];
		if ( ! first || first === last || now - first.at < MIN_SPAN ) {
			return 0;
		}
		return ( ( last.bytes - first.bytes ) * 1000 ) / ( now - first.at );
	}

	 
	reset(): void {
		this.samples = [];
		this.total = 0;
	}

	




	private prune( now: number ): void {
		while (
			this.samples.length > 2 &&
			this.samples[ 1 ].at < now - WINDOW
		) {
			this.samples.shift();
		}
	}
}

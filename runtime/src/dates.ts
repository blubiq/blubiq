





export const pad2 = ( n: number ): string => String( n ).padStart( 2, '0' );

 
export function toIso( date: Date ): string {
	return `${ date.getFullYear() }-${ pad2( date.getMonth() + 1 ) }-${ pad2(
		date.getDate()
	) }`;
}

 
export function fromIso( iso: string ): Date {
	const [ year, month, day ] = iso.split( '-' ).map( Number );
	return new Date( year, month - 1, day, 12 );
}

 
export function isRealDate(
	year: number,
	month: number,
	day: number
): boolean {
	const date = new Date( year, month - 1, day, 12 );
	return (
		year >= 1000 &&
		date.getFullYear() === year &&
		date.getMonth() === month - 1 &&
		date.getDate() === day
	);
}







export function siteNow( timeZone?: string, now: Date = new Date() ): Date {
	if ( ! timeZone ) {
		return now;
	}
	try {
		
		return fromIso( now.toLocaleDateString( 'en-CA', { timeZone } ) );
	} catch {
		return now;
	}
}

 
export function resolveDateLimit(
	limit: string | undefined,
	now: Date = new Date()
): string | null {
	const value = ( limit ?? '' ).trim();
	const relative = /^today(?:([+-])(\d{1,4}))?$/.exec( value );
	if ( relative ) {
		const days = relative[ 2 ]
			? Number( relative[ 2 ] ) * ( relative[ 1 ] === '-' ? -1 : 1 )
			: 0;
		return toIso(
			new Date(
				now.getFullYear(),
				now.getMonth(),
				now.getDate() + days,
				12
			)
		);
	}
	const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec( value );
	return iso && isRealDate( +iso[ 1 ], +iso[ 2 ], +iso[ 3 ] ) ? value : null;
}






export function refreshNativeLimits(
	root: ParentNode,
	now: Date = new Date()
): void {
	root.querySelectorAll< HTMLInputElement >(
		'input[type="date"][data-zz-min], input[type="date"][data-zz-max]'
	).forEach( ( input ) => {
		const min = resolveDateLimit( input.dataset.zzMin, now );
		const max = resolveDateLimit( input.dataset.zzMax, now );
		if ( min ) {
			input.min = min;
		}
		if ( max ) {
			input.max = max;
		}
	} );
}

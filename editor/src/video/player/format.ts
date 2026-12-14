



import { __, _n, sprintf } from '../../i18n';

 
function whole( seconds: number ): number {
	return Number.isFinite( seconds ) && seconds > 0
		? Math.floor( seconds )
		: 0;
}

 
export function formatTime( seconds: number ): string {
	const s = whole( seconds );
	const h = Math.floor( s / 3600 );
	const m = Math.floor( ( s % 3600 ) / 60 );
	const sec = String( s % 60 ).padStart( 2, '0' );
	return h > 0
		? `${ h }:${ String( m ).padStart( 2, '0' ) }:${ sec }`
		: `${ m }:${ sec }`;
}

 
export function spokenTime( seconds: number ): string {
	const s = whole( seconds );
	const h = Math.floor( s / 3600 );
	const m = Math.floor( ( s % 3600 ) / 60 );
	const sec = s % 60;
	const parts: string[] = [];
	if ( h ) {
		parts.push(
			sprintf(
				/* translators: %d: Hours. */
				_n( '%d hour', '%d hours', h, 'blubiq' ),
				h
			)
		);
	}
	if ( m ) {
		parts.push(
			sprintf(
				/* translators: %d: Minutes. */
				_n( '%d minute', '%d minutes', m, 'blubiq' ),
				m
			)
		);
	}
	if ( sec || ! parts.length ) {
		parts.push(
			sprintf(
				/* translators: %d: Seconds. */
				_n( '%d second', '%d seconds', sec, 'blubiq' ),
				sec
			)
		);
	}
	if ( parts.length === 3 ) {
		return sprintf(
			/* translators: 1: Hours, 2: Minutes, 3: Seconds. */
			__( '%1$s, %2$s and %3$s', 'blubiq' ),
			parts[ 0 ],
			parts[ 1 ],
			parts[ 2 ]
		);
	}
	if ( parts.length === 2 ) {
		return sprintf(
			/* translators: 1: Hours or minutes, 2: Minutes or seconds. */
			__( '%1$s and %2$s', 'blubiq' ),
			parts[ 0 ],
			parts[ 1 ]
		);
	}
	return parts[ 0 ];
}

 
export function progressText( current: number, duration: number ): string {
	if ( ! ( duration > 0 ) ) {
		return spokenTime( current );
	}
	return sprintf(
		/* translators: 1: Elapsed, 2: Duration. */
		__( '%1$s of %2$s', 'blubiq' ),
		spokenTime( current ),
		spokenTime( duration )
	);
}

 
export function pageLocale(): string {
	return (
		document.documentElement.lang ||
		( typeof navigator !== 'undefined' ? navigator.language : '' ) ||
		'it'
	);
}

 
export function languageName( code: string, locale: string ): string {
	try {
		const name = new Intl.DisplayNames( [ locale ], {
			type: 'language',
		} ).of( code );
		if ( name && name !== code ) {
			return (
				name.charAt( 0 ).toLocaleUpperCase( locale ) + name.slice( 1 )
			);
		}
	} catch {
		
	}
	return code;
}

 
export function formatRate( rate: number, locale: string ): string {
	if ( rate === 1 ) {
		return __( 'Normal', 'blubiq' );
	}
	let n = String( rate );
	try {
		n = new Intl.NumberFormat( locale ).format( rate );
	} catch {
		
	}
	return `${ n }×`;
}

 
export function qualityName( width: number, height: number ): string {
	const p = width > 0 && height > 0 ? Math.min( width, height ) : height;
	return p > 0 ? `${ p }p` : '';
}

 
export function inkOn( color: string ): string {
	let hex = color.trim().replace( /^#/, '' );
	if ( hex.length === 3 ) {
		hex = hex.replace( /./g, '$&$&' );
	}
	if ( ! /^[0-9a-f]{6}$/i.test( hex ) ) {
		return '#fff';
	}
	const [ r, g, b ] = [ 0, 2, 4 ].map( ( i ) => {
		const c = parseInt( hex.slice( i, i + 2 ), 16 ) / 255;
		return c <= 0.04045 ? c / 12.92 : ( ( c + 0.055 ) / 1.055 ) ** 2.4;
	} );
	const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
	
	return luminance > 0.179 ? '#000' : '#fff';
}

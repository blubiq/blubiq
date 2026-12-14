





 
const OLD_PREFIXES: Array< [ string, string ] > = [
	[ 'blubiq-c-', 'zzc-' ],
	[ 'blubiq-p-', 'zzp-' ],
	[ 'blubiq_f_', 'zzf_' ],
	[ 'blubiq_', 'zz_' ],
	[ 'blubiq-', 'zz-' ],
	[ 'blubiq', 'zz' ],
];







export function oldName( name: string ): string {
	for ( const [ now, before ] of OLD_PREFIXES ) {
		if ( name.startsWith( now ) ) {
			return before + name.slice( now.length );
		}
	}
	return name;
}









export function legacyCookie( cookies: string, name: string ): string | null {
	for ( const key of [ name, oldName( name ) ] ) {
		const escaped = key.replace( /[.*+?^${}()|[\]\\]/g, '\\$&' );
		const match = cookies.match(
			new RegExp( `(?:^|;\\s*)${ escaped }=([^;]*)` )
		);
		if ( match ) {
			return match[ 1 ];
		}
	}
	return null;
}








export function legacyGlobal< T = unknown >(
	win: Window,
	name: string
): T | undefined {
	const globals = win as unknown as Record< string, unknown >;
	return ( globals[ name ] ?? globals[ oldName( name ) ] ) as T | undefined;
}






 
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








export function legacyStorageGet(
	storage: Storage,
	key: string
): string | null {
	const value = storage.getItem( key );
	if ( value !== null ) {
		return value;
	}
	const old = oldName( key );
	const before = old === key ? null : storage.getItem( old );
	if ( before !== null ) {
		try {
			storage.setItem( key, before );
			storage.removeItem( old );
		} catch {
			
		}
	}
	return before;
}









export interface Network {
	id: string;
	name: string;
	domains: string[];
	 
	open: boolean;
}

const escape = ( text: string ) =>
	text.replace( /[.*+?^${}()|[\]\\]/g, '\\$&' );






export function withScheme( raw: string ): string {
	const text = raw.trim();
	if ( ! text || /^[a-z][a-z0-9+.-]*:\/\//i.test( text ) ) {
		return text;
	}
	return `https://${ text.replace( /^\/+/, '' ) }`;
}






export function toUrl( raw: string ): URL | null {
	const text = withScheme( raw );
	if ( ! text ) {
		return null;
	}
	try {
		const url = new URL( text );
		return /^https?:$/.test( url.protocol ) && url.hostname.includes( '.' )
			? url
			: null;
	} catch {
		return null;
	}
}







export function matchesDomain( url: URL, pattern: string ): boolean {
	const slash = pattern.indexOf( '/' );
	const host = slash < 0 ? pattern : pattern.slice( 0, slash );
	const path = slash < 0 ? '' : pattern.slice( slash ).toLowerCase();
	const hostname = url.hostname.toLowerCase().replace( /^www\./, '' );
	const domain = host.endsWith( '.*' )
		? new RegExp(
				`(^|\\.)${ escape(
					host.slice( 0, -2 )
				) }\\.(?:[a-z]{2,3}|co\\.[a-z]{2}|com\\.[a-z]{2})$`
			).test( hostname )
		: hostname === host || hostname.endsWith( `.${ host }` );
	return (
		domain && ( ! path || url.pathname.toLowerCase().startsWith( path ) )
	);
}








export function detectNetwork(
	raw: string,
	networks: Network[]
): string | null {
	const url = toUrl( raw );
	if ( ! url ) {
		return null;
	}
	const found = networks.find( ( network ) =>
		network.domains.some( ( domain ) => matchesDomain( url, domain ) )
	);
	if ( found ) {
		return found.id;
	}
	return url.pathname.startsWith( '/@' ) &&
		networks.some( ( network ) => network.id === 'mastodon' )
		? 'mastodon'
		: null;
}









export function checkProfile(
	raw: string,
	id: string,
	networks: Network[]
): 'empty' | 'invalid' | 'mismatch' | 'ok' {
	if ( ! raw.trim() ) {
		return 'empty';
	}
	const url = toUrl( raw );
	if ( ! url ) {
		return 'invalid';
	}
	const network = networks.find( ( item ) => item.id === id );
	if ( ! network || network.open || ! network.domains.length ) {
		return 'ok';
	}
	return network.domains.some( ( domain ) => matchesDomain( url, domain ) )
		? 'ok'
		: 'mismatch';
}







export function mainDomain( network: Network | undefined ): string {
	const first = network?.domains[ 0 ] ?? '';
	return first.replace( /\.\*/, '.com' );
}

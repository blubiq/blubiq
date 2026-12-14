






 
export interface KeptShare {
	id: string;
	 
	expiresText: string;
}

 
export interface KeptProtections {
	 
	restricted: boolean;
	 
	shares: KeptShare[];
	 
	drm: boolean;
}

const record = ( value: unknown ): Record< string, unknown > =>
	value && 'object' === typeof value
		? ( value as Record< string, unknown > )
		: {};

const RESTRICTED = [ 'logged', 'roles', 'buyers' ];









export function keptProtections( video: {
	access?: unknown;
	shares?: unknown;
	drm?: unknown;
} ): KeptProtections | null {
	const restricted = RESTRICTED.includes(
		String( record( video.access ).mode ?? '' )
	);
	const shares = ( Array.isArray( video.shares ) ? video.shares : [] )
		.map( record )
		.filter(
			( link ) =>
				/^[a-z0-9]{12}$/.test( String( link.id ?? '' ) ) &&
				link.expired !== true
		)
		.map( ( link ) => ( {
			id: String( link.id ),
			expiresText:
				'string' === typeof link.expiresText ? link.expiresText : '',
		} ) );
	const drm = record( video.drm ).wanted === true;
	return restricted || shares.length || drm
		? { restricted, shares, drm }
		: null;
}

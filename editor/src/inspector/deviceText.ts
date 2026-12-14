






 
export const DEVICE_TEXT: Record< string, [ string, string ] > = {
	heading: [ 'text', 'textByDevice' ],
	text: [ 'html', 'htmlByDevice' ],
};

 
const NARROWER = [
	'laptop',
	'tablet',
	'largeMobile',
	'mobile',
	'slim',
	'ultraSlim',
];

 
const WIDER = [ 'wide', 'ultraWide' ];






export const hasDeviceText = ( device: string ): boolean =>
	NARROWER.includes( device ) || WIDER.includes( device );

export interface DeviceText {
	 
	prop: string;
	 
	variants: string;
	 
	own: string | undefined;
	 
	inherited: string;
}









export function deviceText(
	type: string,
	props: Record< string, unknown > | undefined,
	device: string
): DeviceText | null {
	const keys = DEVICE_TEXT[ type ];
	if ( ! keys || ! hasDeviceText( device ) ) {
		return null;
	}
	const [ prop, variants ] = keys;
	const map = ( props?.[ variants ] ?? {} ) as Record< string, unknown >;
	const text = ( key: string ) =>
		typeof map[ key ] === 'string' ? ( map[ key ] as string ) : undefined;
	const base = String( props?.[ prop ] ?? '' );
	let inherited = base;
	
	const chain = WIDER.includes( device ) ? WIDER : NARROWER;
	const index = chain.indexOf( device );
	for ( let at = index - 1; at >= 0; at-- ) {
		const found = text( chain[ at ] );
		if ( found !== undefined ) {
			inherited = found;
			break;
		}
	}
	return { prop, variants, own: text( device ), inherited };
}

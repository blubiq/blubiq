




import {
	type Breakpoints,
	breakpointsFrom,
	DEVICES as ALL_DEVICES,
	type Device,
	resolveFor,
} from '../../../schema/breakpoints';

export const DEVICES = ALL_DEVICES;
export type VisibilityDevice = Device;
export type Visibility = Partial< Record< VisibilityDevice, boolean > >;

const FLUID = breakpointsFrom( undefined );

 
export function shownOn(
	value: Visibility | undefined,
	bp: Breakpoints = FLUID
): Record< VisibilityDevice, boolean > {
	const shown = {} as Record< VisibilityDevice, boolean >;
	for ( const device of DEVICES ) {
		shown[ device ] =
			( resolveFor( bp, value ?? {}, device ).value as
				boolean | undefined ) ?? true;
	}
	return shown;
}







export function toggleDevice(
	value: Visibility | undefined,
	device: VisibilityDevice,
	bp: Breakpoints = FLUID
): Visibility | undefined {
	const target = shownOn( value, bp );
	target[ device ] = ! target[ device ];
	
	
	
	const next: Visibility = {};
	for ( const each of DEVICES ) {
		if ( bp.active.includes( each ) ) {
			next[ each ] = target[ each ];
		} else if ( value?.[ each ] !== undefined ) {
			next[ each ] = value[ each ];
		}
	}
	const same = ( candidate: Visibility ) => {
		const shown = shownOn( candidate, bp );
		return bp.active.every( ( each ) => shown[ each ] === target[ each ] );
	};
	for ( const each of [ ...DEVICES ].reverse() ) {
		if ( ! bp.active.includes( each ) || ! ( each in next ) ) {
			continue;
		}
		const { [ each ]: removed, ...rest } = next;
		if ( same( rest ) ) {
			delete next[ each ];
		} else {
			next[ each ] = removed;
		}
	}
	return Object.keys( next ).length ? next : undefined;
}

 
export function pixelsOf( value: unknown ): number | null {
	const match =
		typeof value === 'string' ? /^(\d+(?:\.\d+)?)px$/.exec( value ) : null;
	return match ? Number( match[ 1 ] ) : null;
}







import { __, sprintf, _x } from '../i18n';
import {
	BASE,
	type BreakpointTokens,
	CODES,
	DEFAULT_CLASSIC,
	type Breakpoints,
	breakpointsFrom,
	type CustomBreakpoint,
	customFrom,
	isCustomKey,
	previewWidth,
	DEVICES as ALL_DEVICES,
	type Device,
	isDevice,
	isPerDevice,
	fillPhones,
	PHONE,
	resolveFor,
	segments,
	valueAt,
	WIDTHS,
} from '../../../schema/breakpoints';

export type { Device, Breakpoints, CustomBreakpoint };
export { breakpointsFrom, customFrom, isCustomKey, isDevice, previewWidth };

 
export const DEVICES: Device[] = [ ...ALL_DEVICES ];

 
export const FLUID: Breakpoints = breakpointsFrom( undefined );

export const deviceLabel = ( device: Device ): string =>
	( {
		ultraSlim: __( 'UltraSlim', 'blubiq' ),
		slim: __( 'Slim', 'blubiq' ),
		mobile: __( 'Mobile', 'blubiq' ),
		largeMobile: __( 'LargeMobile', 'blubiq' ),
		tablet: __( 'Tablet', 'blubiq' ),
		laptop: __( 'Laptop', 'blubiq' ),
		desktop: _x( 'Desktop', 'responsive breakpoint name', 'blubiq' ),
		wide: _x( 'Wide', 'responsive breakpoint name', 'blubiq' ),
		ultraWide: __( 'UltraWide', 'blubiq' ),
	} )[ device ];

 
export const deviceIcon = ( device: Device ): string =>
	( {
		ultraSlim: 'smartphone',
		slim: 'smartphone',
		mobile: 'smartphone',
		largeMobile: 'smartphone',
		tablet: 'tablet',
		laptop: 'laptop',
		desktop: 'monitor',
		wide: 'monitor',
		ultraWide: 'tv',
	} )[ device ];

export interface DeviceValue {
	value: unknown;
	 
	inheritedFrom: Device | null;
	



	fluid?: { from: Device; to: Device; value: unknown };
}

 
export function valueFor(
	value: unknown,
	device: Device | string,
	bp: Breakpoints = FLUID
): DeviceValue {
	
	if ( isCustomKey( device ) ) {
		return {
			value: isPerDevice( value )
				? ( value as Record< string, unknown > )[ device ]
				: undefined,
			inheritedFrom: null,
		};
	}
	if ( ! isDevice( device ) ) {
		return { value: undefined, inheritedFrom: null };
	}
	if ( ! isPerDevice( value ) ) {
		return {
			value,
			inheritedFrom: device === BASE || value === undefined ? null : BASE,
		};
	}
	const { value: resolved, from } = resolveFor( bp, value, device );
	const result: DeviceValue = {
		value: resolved,
		inheritedFrom: from === device ? null : from,
	};
	if ( from !== device ) {
		const segment = segments( bp, value ).find(
			( s ) =>
				WIDTHS[ s.from ] < WIDTHS[ device ] &&
				WIDTHS[ device ] < WIDTHS[ s.to ]
		);
		if ( segment ) {
			const anchors = fillPhones( bp, value );
			result.fluid = {
				
				from:
					segment.from === PHONE && ! ( PHONE in value )
						? 'mobile'
						: segment.from,
				to: segment.to,
				value: valueAt(
					anchors[ segment.from ],
					anchors[ segment.to ],
					WIDTHS[ segment.from ],
					WIDTHS[ segment.to ],
					WIDTHS[ device ]
				),
			};
		}
	}
	return result;
}

export interface PathUpdate {
	set?: Record< string, unknown >;
	unset?: string[];
}





export function updateFor(
	base: string,
	current: unknown,
	device: Device | string,
	next: unknown
): PathUpdate {
	
	if ( typeof next === 'string' && /^clamp\(/i.test( next ) ) {
		return { set: { [ base ]: next } };
	}
	if ( isPerDevice( current ) ) {
		const path = `${ base }.${ device }`;
		if ( next !== undefined ) {
			return { set: { [ path ]: next } };
		}
		
		const others = Object.keys( current as object ).filter(
			( key ) => key !== device
		);
		return { unset: [ others.length ? path : base ] };
	}
	if ( device === BASE ) {
		return next === undefined
			? { unset: [ base ] }
			: { set: { [ base ]: next } };
	}
	if ( next === undefined ) {
		return {};
	}
	const value: Record< string, unknown > = { [ device ]: next };
	if ( current !== undefined ) {
		value.desktop = current;
	}
	return { set: { [ base ]: value } };
}

 
export type DeviceKey = string;








export function visibleDevices(
	tokens: BreakpointTokens | undefined | null
): Device[] {
	const chosen: Device[] = [
		...( Array.isArray( tokens?.devices )
			? tokens.devices
			: DEFAULT_CLASSIC ),
		BASE,
	];
	return ALL_DEVICES.filter( ( device ) => chosen.includes( device ) );
}

 
export interface BarDevice {
	key: DeviceKey;
	 
	width: number;
	custom?: CustomBreakpoint;
}

 
export function barDevices(
	tokens: BreakpointTokens | undefined | null
): BarDevice[] {
	const list: BarDevice[] = [
		...visibleDevices( tokens ).map( ( key ) => ( {
			key: key as DeviceKey,
			width: WIDTHS[ key ],
		} ) ),
		...customFrom( tokens ).map( ( custom ) => ( {
			key: custom.key,
			width: previewWidth( custom ),
			custom,
		} ) ),
	];
	
	return list
		.map( ( item, index ) => ( { item, index } ) )
		.sort( ( a, b ) => b.item.width - a.item.width || b.index - a.index )
		.map( ( { item } ) => item );
}

 
export function isVisibleDevice(
	tokens: BreakpointTokens | undefined | null,
	key: DeviceKey
): boolean {
	return barDevices( tokens ).some( ( item ) => item.key === key );
}

 
export function customRangeLabel( custom: CustomBreakpoint ): string {
	if ( custom.from !== null && custom.to !== null ) {
		return sprintf(
			/* translators: 1: Starting width in px, 2: Final width in px. */
			__( 'from %1$d px to %2$d px', 'blubiq' ),
			custom.from,
			custom.to
		);
	}
	if ( custom.from !== null ) {
		/* translators: %d: Starting width in px. */
		return sprintf( __( 'from %d px', 'blubiq' ), custom.from );
	}
	/* translators: %d: Final width in px. */
	return sprintf( __( 'up to %d px', 'blubiq' ), custom.to as number );
}

 
export function deviceName(
	device: DeviceKey,
	custom: CustomBreakpoint[] = []
): string {
	if ( isDevice( device ) ) {
		return deviceLabel( device );
	}
	return custom.find( ( def ) => def.key === device )?.label ?? device;
}

 
export function customSlug( label: string ): string {
	const slug = label
		.normalize( 'NFD' )
		.replace( /[\u0300-\u036f]/g, '' )
		.toLowerCase()
		.replace( /[^a-z0-9]+/g, '-' )
		.replace( /^-+|-+$/g, '' )
		.slice( 0, 24 );
	return slug.replace( /-+$/, '' );
}

 
export function customKeyFor( label: string, taken: string[] ): string {
	const base = customSlug( label );
	let key = `x-${ base }`;
	for ( let n = 2; taken.includes( key ); n++ ) {
		key = `x-${ base
			.slice( 0, 24 - String( n ).length - 1 )
			.replace( /-+$/, '' ) }-${ n }`;
	}
	return key;
}

 
export function customLabelError(
	label: string,
	existing: CustomBreakpoint[]
): string | null {
	const clean = label.replace( /\s+/g, ' ' ).trim();
	if ( clean === '' ) {
		return __( 'Enter a name for the breakpoint.', 'blubiq' );
	}
	if ( clean.length > 30 ) {
		return __( 'The name can have at most 30 characters.', 'blubiq' );
	}
	if ( customSlug( clean ) === '' ) {
		return __(
			'The name must contain at least one letter or digit.',
			'blubiq'
		);
	}
	const lower = clean.toLowerCase();
	const taken = [
		...ALL_DEVICES.map( ( device ) => deviceLabel( device ) ),
		...ALL_DEVICES,
		...ALL_DEVICES.map( ( device ) => CODES[ device ] ),
		...existing.map( ( def ) => def.label ),
	];
	if ( taken.some( ( name ) => name.toLowerCase() === lower ) ) {
		return __(
			'A device or breakpoint with this name already exists.',
			'blubiq'
		);
	}
	return null;
}

 
export function customRangeError(
	from: number | null,
	to: number | null
): string | null {
	if ( from === null && to === null ) {
		return __( 'Specify at least one width, “from” or “to”.', 'blubiq' );
	}
	for ( const width of [ from, to ] ) {
		if ( width !== null && ( width < 1 || width > 10000 ) ) {
			return __( 'Widths range from 1 to 10000 px.', 'blubiq' );
		}
	}
	if ( from !== null && to !== null && from >= to ) {
		return __( 'The “from” width must be less than “to”.', 'blubiq' );
	}
	return null;
}

 
export const VIEWPORT_MIN = 200;
export const VIEWPORT_MAX = 4000;

 
export function viewportSize( text: string ): number | null {
	if ( ! /^\d+$/.test( text.trim() ) ) {
		return null;
	}
	const value = Number( text );
	return value >= VIEWPORT_MIN && value <= VIEWPORT_MAX ? value : null;
}

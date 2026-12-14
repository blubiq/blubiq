


import { isDevice, WIDTHS } from '../../../schema/breakpoints';
import type { CustomBreakpoint, DeviceKey } from '../document/responsive';

export const DESKTOP_MIN = WIDTHS.desktop;
 
const DESKTOP_MAX = WIDTHS.wide - 1;

export interface FrameLayout {
	 
	width: number;
	 
	height: number;
	 
	scale: number;
}

 
export interface CustomViewport {
	width?: number | null;
	height?: number | null;
}










export function frameLayout(
	device: DeviceKey,
	available: { width: number; height: number },
	custom?: CustomViewport,
	customs: CustomBreakpoint[] = []
): FrameLayout {
	let width: number;
	if ( isDevice( device ) ) {
		width =
			device === 'desktop'
				? Math.min(
						Math.max( available.width, DESKTOP_MIN ),
						DESKTOP_MAX
					)
				: WIDTHS[ device ];
	} else {
		const def = customs.find( ( each ) => each.key === device );
		width = def
			? ( ( def.from ?? def.to ) as number )
			: Math.min( Math.max( available.width, DESKTOP_MIN ), DESKTOP_MAX );
	}
	if ( custom?.width ) {
		width = custom.width;
	}
	let scale =
		available.width > 0 ? Math.min( 1, available.width / width ) : 1;
	if ( custom?.height ) {
		
		if ( available.height > 0 ) {
			scale = Math.min( scale, available.height / custom.height );
		}
		return { width, scale, height: custom.height };
	}
	return { width, scale, height: available.height / scale };
}













export function shownHeight(
	layout: FrameLayout,
	custom: CustomViewport | undefined,
	content: number | null
): number {
	if ( custom?.height || ! content || content <= 0 ) {
		return layout.height;
	}
	return Math.min( Math.ceil( content ), layout.height );
}

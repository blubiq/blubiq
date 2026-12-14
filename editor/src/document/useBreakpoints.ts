


import { useMemo } from 'react';
import { useEditorStore } from '../store';
import { isEmailMode } from '../email/mode';
import {
	barDevices,
	breakpointsFrom,
	type BarDevice,
	type Breakpoints,
	type Device,
	visibleDevices,
} from './responsive';






export const EMAIL_BREAKPOINTS = {
	mode: 'classic' as const,
	devices: [ 'mobile', 'tablet' ] as Device[],
};

 
function useTokens() {
	const tokens = useEditorStore(
		( s ) => s.library.tokens?.tokens.breakpoints
	);
	return isEmailMode() ? EMAIL_BREAKPOINTS : tokens;
}

export function useBreakpoints(): Breakpoints {
	const tokens = useTokens();
	return useMemo( () => breakpointsFrom( tokens ), [ tokens ] );
}

 
export function useBarDevices(): BarDevice[] {
	const tokens = useTokens();
	return useMemo( () => barDevices( tokens ), [ tokens ] );
}

 
export function useVisibleDevices(): Device[] {
	const tokens = useTokens();
	return useMemo( () => visibleDevices( tokens ), [ tokens ] );
}

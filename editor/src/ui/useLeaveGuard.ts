



import { useEffect, useRef } from 'react';
import {
	notifyUnsaved,
	registerLeaveSource,
	type LeaveSourceOptions,
} from './leave-guard';







export function useLeaveGuard(
	dirty: boolean,
	save?: () => unknown,
	options: LeaveSourceOptions = {}
): void {
	const state = useRef( dirty );
	state.current = dirty;
	const saver = useRef( save );
	saver.current = save;
	const extra = useRef( options );
	extra.current = options;
	const canSave = !! save;
	useEffect(
		() =>
			registerLeaveSource(
				() => state.current,
				canSave ? () => saver.current?.() : undefined,
				{
					reset: () => extra.current.reset?.(),
					within: () => extra.current.within?.() ?? null,
				}
			),
		[ canSave ]
	);
	
	useEffect( () => notifyUnsaved(), [ dirty ] );
}

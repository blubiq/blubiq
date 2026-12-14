





export type KeyAction =
	| { type: 'toggle' }
	| { type: 'seekBy'; by: number }
	| { type: 'seekTo'; ratio: number }
	| { type: 'volumeBy'; by: number }
	| { type: 'mute' }
	| { type: 'fullscreen' }
	| { type: 'captions' }
	| { type: 'rate'; by: 1 | -1 };

type Keys = Pick<
	KeyboardEvent,
	'key' | 'code' | 'shiftKey' | 'ctrlKey' | 'metaKey' | 'altKey'
>;

 
export function keyAction( e: Keys ): KeyAction | null {
	if ( e.ctrlKey || e.metaKey || e.altKey ) {
		return null;
	}
	const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
	
	if ( key === '>' || ( e.shiftKey && e.code === 'Period' ) ) {
		return { type: 'rate', by: 1 };
	}
	if ( key === '<' || ( e.shiftKey && e.code === 'Comma' ) ) {
		return { type: 'rate', by: -1 };
	}
	switch ( key ) {
		case ' ':
		case 'k':
			return { type: 'toggle' };
		case 'j':
			return { type: 'seekBy', by: -10 };
		case 'l':
			return { type: 'seekBy', by: 10 };
		case 'ArrowLeft':
			return { type: 'seekBy', by: -5 };
		case 'ArrowRight':
			return { type: 'seekBy', by: 5 };
		case 'ArrowUp':
			return { type: 'volumeBy', by: 0.1 };
		case 'ArrowDown':
			return { type: 'volumeBy', by: -0.1 };
		case 'm':
			return { type: 'mute' };
		case 'f':
			return { type: 'fullscreen' };
		case 'c':
			return { type: 'captions' };
		case 'Home':
			return { type: 'seekTo', ratio: 0 };
		case 'End':
			return { type: 'seekTo', ratio: 1 };
	}
	if ( /^[0-9]$/.test( key ) ) {
		return { type: 'seekTo', ratio: Number( key ) / 10 };
	}
	return null;
}

 
export function isTypingTarget( target: EventTarget | null ): boolean {
	if ( ! target || ! ( target as Element ).closest ) {
		return false;
	}
	const el = target as HTMLElement;
	return (
		el.isContentEditable ||
		!! el.closest( 'input, textarea, select, [contenteditable]' )
	);
}

 
export function activatesControl(
	key: string,
	target: EventTarget | null
): boolean {
	return (
		( key === ' ' || key === 'Enter' ) &&
		!! ( target as Element | null )?.closest?.(
			'button, a[href], [role^="menuitem"]'
		)
	);
}

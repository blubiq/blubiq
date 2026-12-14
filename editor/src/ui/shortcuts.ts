









import { __, sprintf } from '../i18n';

 
const KEY_NAMES = (): Record< string, string > => ( {
	mod: __( 'Ctrl/Cmd', 'blubiq' ),
	shift: __( 'Shift', 'blubiq' ),
	alt: __( 'Alt/Option', 'blubiq' ),
	ctrl: 'Ctrl',
	enter: __( 'Upload', 'blubiq' ),
	delete: __( 'Del/⌫', 'blubiq' ),
	escape: 'Esc',
	up: '↑',
	down: '↓',
	left: '←',
	right: '→',
} );






export function keys( combo: string ): string {
	const names = KEY_NAMES();
	return combo
		.split( '+' )
		.map( ( part ) => names[ part ] ?? part.toUpperCase() )
		.join( '+' );
}








export function eachSystem( windows: string, mac: string ): string {
	return sprintf(
		/* translators: 1: Shortcut on Windows, 2: Shortcut on Mac. */
		__( '%1$s · Mac: %2$s', 'blubiq' ),
		windows,
		mac
	);
}

 
const KEY_CODES: Record< string, string > = {
	up: 'arrowup',
	down: 'arrowdown',
	left: 'arrowleft',
	right: 'arrowright',
};

 
type Pressed = Pick<
	KeyboardEvent,
	'key' | 'code' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey'
>;








export function matches( event: Pressed, combo: string ): boolean {
	const parts = combo.split( '+' );
	const main = parts[ parts.length - 1 ];
	const want = new Set( parts.slice( 0, -1 ) );
	const mod = event.metaKey || event.ctrlKey;
	if (
		want.has( 'mod' ) !== mod ||
		want.has( 'shift' ) !== event.shiftKey ||
		want.has( 'alt' ) !== event.altKey
	) {
		return false;
	}
	if ( /^[a-z]$/.test( main ) ) {
		return (
			event.code === `Key${ main.toUpperCase() }` ||
			event.key.toLowerCase() === main
		);
	}
	if ( /^[0-9]$/.test( main ) ) {
		return event.code === `Digit${ main }` || event.key === main;
	}
	return event.key.toLowerCase() === ( KEY_CODES[ main ] ?? main );
}

 
export const NODE_KEYS = {
	copy: 'mod+c',
	cut: 'mod+x',
	paste: 'mod+v',
	duplicate: 'mod+d',
	copyStyle: 'shift+alt+c',
	pasteStyle: 'shift+alt+v',
	resetStyle: 'shift+alt+r',
	saveBlock: 'shift+alt+g',
	structure: 'shift+alt+s',
	notes: 'shift+alt+n',
	parent: 'shift+alt+up',
	undo: 'mod+z',
	redo: 'mod+y',
	save: 'mod+s',
} as const;

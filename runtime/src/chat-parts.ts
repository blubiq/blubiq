











 
export interface LiveHandle {
	 
	open: () => boolean;
}

 
export interface TalkHandle {
	open: () => void;
	close: () => void;
}

 
export type ChatPartConfig = Record< string, unknown >;

 
export interface ChatParts {
	






	live: (
		view: Window,
		config: ChatPartConfig,
		busy: ( value: boolean ) => void
	) => LiveHandle | null;
	






	talk: (
		view: Window,
		box: HTMLElement,
		config: ChatPartConfig
	) => TalkHandle | null;
}

export type ChatPartName = keyof ChatParts;

interface Registry {
	parts: Partial< Record< ChatPartName, unknown > >;
	waiting: Partial<
		Record< ChatPartName, Array< ( part: unknown ) => void > >
	>;
}

type PartsWindow = Window & { blubiqChatParts?: Registry };






function registry( view: Window ): Registry {
	const win = view as PartsWindow;
	if ( ! win.blubiqChatParts ) {
		win.blubiqChatParts = { parts: {}, waiting: {} };
	}
	return win.blubiqChatParts;
}








export function registerChatPart< K extends ChatPartName >(
	view: Window,
	name: K,
	part: ChatParts[ K ]
): void {
	const store = registry( view );
	store.parts[ name ] = part;
	const waiting = store.waiting[ name ] ?? [];
	delete store.waiting[ name ];
	waiting.forEach( ( callback ) => callback( part ) );
}









export function whenChatPart< K extends ChatPartName >(
	view: Window,
	name: K,
	callback: ( part: ChatParts[ K ] ) => void
): void {
	const store = registry( view );
	const part = store.parts[ name ];
	if ( part ) {
		callback( part as ChatParts[ K ] );
		return;
	}
	store.waiting[ name ] = [
		...( store.waiting[ name ] ?? [] ),
		( found: unknown ) => callback( found as ChatParts[ K ] ),
	];
}

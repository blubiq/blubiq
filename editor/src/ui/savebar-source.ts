









 
export const SAVEBAR_SOURCE_EVENT = 'zz-savebar-source';

export interface SaveBarSource {
	 
	id: string;
	 
	dirty: boolean;
	 
	save: () => Promise< boolean >;
	 
	reset: () => void;
}







export function announceSaveBarSource(
	from: Element,
	source: SaveBarSource
): void {
	from.dispatchEvent(
		new CustomEvent< SaveBarSource >( SAVEBAR_SOURCE_EVENT, {
			bubbles: true,
			detail: source,
		} )
	);
}

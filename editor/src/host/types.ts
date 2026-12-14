



import type { LocaleData } from '../i18n';
import type { Api, DocumentId } from '../api/types';
import type { EditorConfig } from '../config';
import type { Presence } from '../presence';
import type { AiPrompt, AskAiRequest } from '../ui/askAiChat';





export interface PresenceHost {
	



	watch: (
		id: DocumentId,
		onChange: ( presence: Presence ) => void
	) => () => void;
	




	release: ( id: DocumentId, options: { checkpoint: boolean } ) => void;
	



	refresh?: () => void;
}

 
export interface MediaSize {
	url: string;
	width: number;
	height: number;
}

 
export interface MediaItem {
	id: number;
	 
	url: string;
	 
	alt: string;
	 
	width?: number;
	height?: number;
	 
	sizes?: Record< string, MediaSize >;
}

 
export interface PickMediaOptions {
	 
	multiple: boolean;
	 
	types?: string[];
	 
	title?: string;
	 
	buttonLabel?: string;
}

 
export interface LinkResult {
	id: number | string;
	title: string;
	url: string;
	 
	type: string;
}








export interface EditorHost {
	



	pickMedia: ( options: PickMediaOptions ) => Promise< MediaItem[] | null >;
	



	searchLinks: ( query: string ) => Promise< LinkResult[] >;
	



	exit: () => void;
	



	canvasUrl: ( id: DocumentId, options: { draft: boolean } ) => string;
	 
	locale?: string;
	 
	translations?: LocaleData;
	presence?: PresenceHost;
	 
	ai?: ( request: AskAiRequest ) => Promise< AiPrompt >;
}

 
export interface MountOptions {
	 
	api: Api;
	 
	config: EditorConfig;
	 
	host: EditorHost;
}

 
export interface MountedEditor {
	 
	unmount: () => void;
}

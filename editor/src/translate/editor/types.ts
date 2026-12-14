




 
export interface EditorLanguage {
	code: string;
	name: string;
	flag: string;
	hidden: boolean;
	 
	postId: number;
	status: string;
	canEdit: boolean;
	editUrl: string;
	url: string;
	progress: { total: number; translated: number; stale: number } | null;
	 
	canCreate?: boolean;
}

export interface TranslateEditorConfig {
	postId: number;
	language: string;
	sourceId: number;
	 
	attached: boolean;
	detached: boolean;
	languages: EditorLanguage[];
	 
	keys: string[];
	 
	htmlKeys?: string[];
	 
	provider?: { id: string; ready: boolean; name: string };
	pageUrl: string;
	 
	locked?: boolean;
	 
	lockedText?: string;
}





export interface TranslateActions {
	create: (
		sourceId: number,
		code: string
	) => Promise< { editUrl: string } >;
	link: ( postId: number, action: 'detach' | 'attach' ) => Promise< unknown >;
}

 
export interface TranslationRow {
	key: string;
	node: string;
	path: string;
	source: string;
	text: string;
	html: boolean;
	status: 'missing' | 'stale' | 'done';
}

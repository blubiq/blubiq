



export type ElementorInfo =
	| {
			kind: 'source';
			 
			copyEditUrl: string | null;
			 
			kitPending?: boolean;
	  }
	| {
			kind: 'copy';
			sourceId: number;
			sourceTitle: string;
			sourceUrl: string;
			 
			similarity: Partial<
				Record< 'desktop' | 'tablet' | 'mobile', number >
			> | null;
	  };

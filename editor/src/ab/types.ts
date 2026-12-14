



export type AbStatus = 'draft' | 'running' | 'stopped' | 'ended' | 'applied';

export type AbVersion = 'A' | 'B';

 
export interface AbNumbers {
	visits: number;
	conversions: number;
	 
	rate: number;
}

 
export interface AbResult {
	versions: Record< AbVersion, AbNumbers >;
	 
	difference: number;
	 
	lift: number | null;
	 
	probability: number;
	days: number;
	state: 'early' | 'even' | 'winner';
	winner: '' | AbVersion;
	missingVisits: Record< AbVersion, number >;
	missingDays: number;
	 
	goal?: string;
	countedFrom?: string;
}

export interface AbTest {
	id: number;
	postId: number;
	variantId: number;
	 
	goal: string;
	 
	split: number;
	days: number;
	status: AbStatus;
	startedAt: string;
	endsAt: string;
	endedAt: string;
	 
	countedFrom: string;
	createdAt: string;
	pageTitle: string;
	pageUrl: string;
	pageEditUrl: string;
	 
	variantUrl: string;
	 
	reset: boolean;
	 
	role?: 'page' | 'variant';
	result?: AbResult;
	summary?: string;
	applied?: AbVersion;
}

 
export interface AbEditorConfig {
	test: AbTest | null;
	 
	canTry: boolean;
	 
	testable?: boolean;
	goals: Array< { id: string; name: string } >;
	 
	statsUrl: string;
}

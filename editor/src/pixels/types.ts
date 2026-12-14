




 
export interface PixelConversion {
	event: string;
	custom?: string;
	value?: number;
}

 
export interface PagePixels {
	 
	off: boolean;
	 
	events: PixelConversion[];
	 
	elements: Record< string, PixelConversion >;
	 
	head: string;
	body: string;
}

export interface PixelEventChoice {
	value: string;
	label: string;
	group: 'lead' | 'shop' | 'custom';
}

export interface PagePixelsResponse {
	settings: PagePixels;
	events: PixelEventChoice[];
	warnings?: string[];
}

 
export interface PixelEditorConfig {
	 
	platforms: { id: string; name: string }[];
	events: PixelEventChoice[];
	 
	consent: { type: 'blubiq' | 'wp' | 'other' | 'none'; name: string };
	 
	settingsUrl: string;
	canManage: boolean;
	 
	canCode: boolean;
	 
	debugParam: string;
	 
	stats?: boolean;
}

 
export interface NodeStats {
	 
	total: number;
	 
	visitors: number;
	 
	events: Record< string, number >;
}

 
export interface PixelStatsResponse {
	enabled: boolean;
	days: number;
	from?: string;
	to?: string;
	nodes: Record< string, NodeStats >;
}

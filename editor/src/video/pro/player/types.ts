






 
export interface ResumeSettings {
	enabled: boolean;
	 
	mode: 'ask' | 'auto';
}

 
export interface WatermarkSettings {
	enabled: boolean;
	 
	opacity: number;
	size: 'small' | 'medium' | 'large';
	 
	restricted: boolean;
}

 
export interface StatsSettings {
	enabled: boolean;
	 
	respectDnt: boolean;
}

 
export interface ProSettings {
	 
	rest: string;
	 
	nonceUrl: string;
	 
	site: number;
	 
	hlsFull?: string;
	resume: ResumeSettings;
	watermark: WatermarkSettings;
	 
	stats?: StatsSettings;
}

 
export interface ViewerData {
	 
	positions: Record< string, { time: number; at: number } >;
	 
	watermark: string;
	 
	sources: Record< string, ViewerSource >;
	



	tokens: Record< string, ViewerToken >;
}

 
export interface ViewerToken {
	token: string;
	 
	expires: number;
}

 
export interface ViewerSource {
	hls: string;
	thumbnails: string;
	subtitles: string[];
	 
	download: string;
	 
	expires: number;
}

declare global {
	interface Window {
		bqVideoPro?: ProSettings;
	}
}

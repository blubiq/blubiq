




import type { LoopPreset } from './query';

export interface LoopsConfig {
	taxonomies: {
		name: string;
		label: string;
		types: string[];
		restBase: string;
	}[];
	roles: { name: string; label: string }[];
	canUsers: boolean;
	providers: Record< string, boolean >;
	shop: boolean;
	events?: boolean;
	courses?: boolean;
	presets: LoopPreset[];
	maxDepth: number;
}

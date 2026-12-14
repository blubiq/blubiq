


import { area } from '../api/current';
import type { AbApi } from '../api/wordpress/ab';
import type { AbTest, AbVersion } from './types';

export type { AbApi };

 
export interface AbCompareSide {
	postId: number;
	previewUrl: string;
	editUrl: string;
	sections: Array< {
		node: string;
		label: string;
		type: string;
		 
		status: 'same' | 'changed' | 'only';
		views: number;
		clicks: number;
		 
		rate: number;
	} >;
	seo: {
		score: number;
		keyphrase: string;
		title: string;
		description: string;
		displayUrl: string;
		siteName: string;
		issues: number;
		 
		list: Array< {
			id: string;
			level: 'error' | 'warning' | 'tip';
			message: string;
			nodeIds: string[];
		} >;
	} | null;
}

export interface AbCompare {
	test: AbTest;
	from: string;
	to: string;
	versions: Record< AbVersion, AbCompareSide >;
}

 
export interface AbSettings {
	goal?: string;
	split?: number;
	days?: number;
}

 
export const abApi = area( 'ab' );

 
export function errorText( error: unknown, fallback: string ): string {
	const message = ( error as { message?: unknown } )?.message;
	return typeof message === 'string' && message ? message : fallback;
}

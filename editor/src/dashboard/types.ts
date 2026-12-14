



import type { ProLocks } from '../config';

 
export type Tone = 'ok' | 'warning' | 'error' | 'muted';

 
export interface DashboardConfig {
	restRoot: string;
	nonce: string;
	locale: string;
	 
	today: string;
	stats?: {
		enabled: boolean;
		url: string;
		canManage: boolean;
		 
		locks?: ProLocks;
	};
	consent?: {
		banner: boolean;
		url: string;
		consentsUrl: string;
		bannerUrl: string;
	};
	overview?: {
		url: string;
	};
	security?: {
		url: string;
	};
	 
	bulletins?: {
		enabled: boolean;
	};
}

 
export interface OverviewContent {
	type: string;
	label: string;
	published: number;
	drafts: number;
	 
	builder: number | null;
	url: string;
}

 
export interface OverviewRow {
	tone: Tone;
	badge: string;
	text: string;
	url: string;
}

 
export interface Overview {
	site: string;
	version: string;
	homeUrl: string;
	url: string;
	newPage: string;
	contents: OverviewContent[];
	seo: OverviewRow & { average: number | null; public: boolean };
	status: OverviewRow & { errors: number; warnings: number; log: number };
	cache: OverviewRow & { ready: boolean; pages: number; hitRate: number };
}

 
export interface SecurityAdvisory {
	id: string;
	title: string;
	 
	name: string;
	 
	ref: string;
	fix: string;
	 
	url: string;
	 
	kev: boolean;
}

 
export interface SecurityRow extends OverviewRow {
	key: string;
	icon: string;
	label: string;
	 
	value: string;
}

 
export interface SecurityOverview {
	url: string;
	advisoriesUrl: string;
	tone: Tone;
	badge: string;
	text: string;
	 
	affected: number;
	 
	top: SecurityAdvisory[];
	 
	counts: { failed: number; lockouts: number; blocked: number };
	rows: SecurityRow[];
}

 
export interface Bulletin {
	id: string;
	title: string;
	 
	products: string[];
	 
	versions: string;
	severity: string;
	 
	severityLabel: string;
	tone: Tone;
	what: string;
	risks: string;
	 
	action: string;
	 
	calm: string;
	status: 'in_corso' | 'risolto';
	 
	fixedIn: string;
	link: { url: string; title: string }[];
	 
	sent: string;
	updated: string;
	 
	read: boolean;
}

 
export interface Bulletins {
	 
	fetched: number;
	error: string;
	items: Bulletin[];
}

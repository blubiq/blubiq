


import type { ProLocks } from '../config';
import type { ScheduleRule } from '../ui/schedule';

 
export interface Metrics {
	visitors: number;
	visits: number;
	views: number;
	bounces: number;
	engaged: number;
	conversions: number;
	revenue: number;
	bounceRate: number;
	avgDuration: number;
	conversionRate: number;
}

 
export interface Row extends Metrics {
	value: string;
	path?: string;
	postId?: number;
	title?: string;
	editUrl?: string;
	event?: string;
	meta?: string;
}

export type Part =
	| 'pages'
	| 'entry'
	| 'exit'
	| 'referrer'
	| 'channel'
	| 'source'
	| 'medium'
	| 'campaign'
	| 'device'
	| 'browser'
	| 'os'
	| 'country'
	| 'region'
	| 'city'
	| 'language'
	| 'sitelang'
	| 'returning'
	| 'event'
	| 'target'
	| 'depth';

 
export type Filters = Partial<
	Record< Exclude< Part, 'pages' | 'target' | 'depth' > | 'page', string >
>;

export interface Report {
	range: {
		from: string;
		to: string;
		days: number;
		interval: 'hour' | 'day' | 'month';
		detailStart: string;
		clipped: boolean;
	};
	filters: Filters;
	summary: Metrics;
	previous?: Metrics & { from: string; to: string };
	series: Array< Metrics & { key: string } >;
	 
	previousSeries?: Array< Metrics & { key: string } >;
	breakdowns: Partial< Record< Part, Row[] > >;
	 
	counts?: Partial< Record< Part, number > >;
	currency: string;
}

 
export interface PageRef {
	id: number;
	path: string;
	postId: number;
	title: string;
}

export interface Realtime {
	visitors: number;
	views: number;
	pages: Array< { path: string; title: string; views: number } >;
	country: Array< { value: string; visitors: number } >;
	device: Array< { value: string; visitors: number } >;
	referrer: Array< { value: string; visitors: number } >;
	visitors30: number;
	minutes: Array< { time: number; views: number; visitors: number } >;
	activity: Array< {
		type: 'view' | 'event';
		time: number;
		page: PageRef;
		name: string;
		meta: string;
		country: string;
		device: string;
		channel: string;
		referrer: string;
	} >;
}

 
export interface DetailRange {
	from: string;
	to: string;
	clipped: boolean;
}

 
export interface Visit {
	id: number;
	visitor: string;
	sameDay: number;
	day: string;
	started: number;
	lastSeen: number;
	duration: number;
	views: number;
	events: number;
	converted: boolean;
	revenue: number;
	entry: PageRef;
	exit: PageRef;
	referrer: string;
	channel: string;
	source: string;
	medium: string;
	campaign: string;
	device: string;
	browser: string;
	os: string;
	country: string;
	language: string;
	sitelang?: string;
	 
	ip?: string;
}

export interface VisitList {
	range: DetailRange;
	total: number;
	page: number;
	perPage: number;
	visits: Visit[];
}

export type TimelineItem =
	| {
			type: 'view';
			time: number;
			page: PageRef;
			duration: number;
			depth: number;
	  }
	| {
			type: 'event';
			time: number;
			page: PageRef;
			name: string;
			meta: string;
			value: number;
	  };

 
export interface VisitDetail extends Visit {
	timeline: TimelineItem[];
	others: Array< {
		id: number;
		started: number;
		views: number;
		duration: number;
		channel: string;
		entry: PageRef;
	} >;
}

export interface Journeys {
	range: DetailRange;
	steps: number;
	visits: number;
	single: number;
	sampled: boolean;
	paths: Array< { steps: PageRef[]; visits: number; share: number } >;
}

 
export interface Step {
	type: 'page' | 'event';
	value: string;
	meta?: string;
}

export interface Funnel {
	range: DetailRange;
	within: 'visit' | 'day';
	total: number;
	sampled: boolean;
	steps: Array<
		Step & {
			count: number;
			rate: number;
			ofTotal: number;
			dropped: number;
			dropRate: number;
		}
	>;
}

export interface Goal extends Step {
	id: string;
	name: string;
}

export interface GoalsReport {
	range: Report[ 'range' ];
	saved: boolean;
	visits: number;
	visitors: number;
	goals: Array<
		Goal & {
			visitors: number;
			visits: number;
			count: number;
			revenue: number;
			rate: number;
		}
	>;
}

export interface Heatmap {
	range: DetailRange;
	cells: Array< {
		dow: number;
		hour: number;
		visits: number;
		visitors: number;
		views: number;
	} >;
}

 
export type VisitDim =
	| 'channel'
	| 'referrer'
	| 'source'
	| 'medium'
	| 'campaign'
	| 'device'
	| 'browser'
	| 'os'
	| 'country'
	| 'region'
	| 'city'
	| 'language'
	| 'sitelang'
	| 'returning'
	| 'entry'
	| 'exit';

export interface Attribution {
	range: DetailRange;
	model: 'first' | 'last';
	dim: VisitDim;
	conversions: number;
	revenue: number;
	rows: Array< {
		value: string;
		conversions: number;
		visitors: number;
		revenue: number;
		share: number;
		page?: PageRef;
	} >;
}

export interface Explore {
	range: Report[ 'range' ];
	rowsDim: VisitDim;
	colsDim: VisitDim;
	rows: Array< { value: string; visitors: number; page?: PageRef } >;
	cols: Array< { value: string; visitors: number; page?: PageRef } >;
	cells: number[][];
}

export interface StatsSettings {
	enabled: boolean;
	retention: number;
	excludeRoles: string[];
	excludeIps: string[];
	excludePaths: string[];
	respectDnt: boolean;
	weeklyEmail: boolean;
	 
	summaryRule: ScheduleRule;
	 
	summaryHour: number;
	heatmap: boolean;
	vitals: boolean;
	searches: boolean;
	 
	returning: 'off' | 'consent' | 'always';
	 
	geo: 'country' | 'city';
	 
	collectIp: boolean;
}

 
export interface GeoStatus {
	ready: boolean;
	version: string;
	size: number;
	updated: number;
	running: boolean;
	 
	progress: number;
	error: string;
	headers: boolean;
}

 
export interface Returning {
	from: string;
	to: string;
	clipped: boolean;
	mode: StatsSettings[ 'returning' ];
	measured: number;
	unknown: number;
	new: { visits: number; people: number; conversions: number };
	return: { visits: number; people: number; conversions: number };
	gaps: Record< '1' | '7' | '30' | '90' | 'more', number >;
	cohorts: Array< { week: string; people: number; weeks: number[] } >;
}

 
export interface Storage {
	tables: Array< {
		name: string;
		table: string;
		rows: number;
		bytes: number;
	} >;
	total: number;
	buffer: number;
	geo: number;
	oldest: string;
	detailStart: string;
	deleted?: number;
}

 
export type CleanAction =
	| 'detail'
	| 'range'
	| 'page'
	| 'heatmap'
	| 'returning'
	| 'geo'
	| 'all'
	| 'optimize';

 
export interface StatsState {
	settings: StatsSettings;
	status: {
		fast: boolean;
		fastAllowed: boolean;
		needsCheck: boolean;
		fastUrl: string;
		endpoint: string;
		processed: number;
		detailStart: string;
		geo: GeoStatus;
		consent: boolean;
		 
		otherCmp?: string;
		 
		legalUrl?: string;
	};
	roles: Array< { value: string; label: string } >;
}

 
export interface SectionStats {
	postId: number;
	from: string;
	to: string;
	views: number;
	enabled: boolean;
	sections: Array< {
		node: string;
		views: number;
		clicks: number;
		rate: number;
	} >;
	depth: Record< '0' | '25' | '50' | '75' | '100', number >;
	summary?: Metrics;
	paths?: Array< { id: number; path: string; views: number } >;
	outline?: Array< { node: string; label: string; type: string } >;
	title?: string;
	url?: string;
	 
	locked?: boolean;
}

 
export type DeviceGroup = 'm' | 't' | 'd';





export interface HeatmapData {
	postId: number;
	from: string;
	to: string;
	clipped: boolean;
	device: DeviceGroup | '';
	grid: number;
	max: number;
	totals: { clicks: number; rage: number; dead: number };
	devices: Record< DeviceGroup, number >;
	sections: Record<
		string,
		{
			clicks: number;
			rage: number;
			dead: number;
			cells: Array< [ number, number, number, number, number ] >;
		}
	>;
	scroll: { views: number; reach: number[]; from: string; clipped: boolean };
	enabled: boolean;
	heatmap: boolean;
}

 
export type VitalName = 'lcp' | 'inp' | 'cls' | 'ttfb';

 
export interface VitalSummary {
	views: number;
	p75: number | null;
	good: number;
	poor: number;
	rating: '' | 'good' | 'improve' | 'poor';
}

 
export interface VitalsReport {
	from: string;
	to: string;
	clipped: boolean;
	measuring: boolean;
	thresholds: Record< VitalName, [ number, number ] >;
	site: Record< VitalName, VitalSummary >;
	devices: Record< DeviceGroup, Record< VitalName, VitalSummary > >;
	pages: Array<
		{ postId: number; title: string; views: number } & Record<
			VitalName,
			VitalSummary
		>
	>;
}

 
export interface StatsAdminConfig {
	restRoot: string;
	nonce: string;
	canManage: boolean;
	enabled: boolean;
	site: string;
	siteUrl: string;
	today: string;
	locale: string;
	weekStart: number;
	currency: string;
	state: StatsState | null;
	check: string;
	 
	speedUrl?: string;
	 
	translate?: boolean;
	 
	locks?: ProLocks;
	 
	freeDays?: number;
}

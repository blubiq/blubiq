




import type { ProLocks } from '../config';

export interface TemplateSummary {
	id: number;
	title: string;
	modified: string;
	placeholders: string[];
	 
	content: boolean;
	 
	draft: boolean;
	 
	editUrl: string;
	 
	languages?: TemplateLanguage[];
	 
	ab?: AbTestBrief | AbTestSummary | null;
	 
	language?: { code: string; name: string; flag: string } | null;
	 
	previewUrl?: string;
}

export interface TemplateLanguage {
	code: string;
	name: string;
	flag: string;
	 
	postId: number;
	editUrl: string;
	 
	published: boolean;
	 
	canCreate?: boolean;
}

export interface AbCounts {
	sent: number;
	opens: number;
	clicks: number;
}

 
export interface AbTestBrief {
	variant: number;
	variantName: string;
	editUrl: string;
	 
	split: number;
	metric: 'clicks' | 'opens';
	status: 'draft' | 'running' | 'stopped';
}

 
export interface AbTestSummary extends AbTestBrief {
	 
	published: boolean;
	started: string;
	counts: { A: AbCounts; B: AbCounts };
	verdict: {
		state: 'early' | 'winner' | 'even';
		winner: '' | 'A' | 'B';
		probability: number;
		versions: Record< 'A' | 'B', { rate: number } >;
	};
	summary: string;
}

export interface CatalogEntry {
	group: string;
	label: string;
	help: string;
	placeholders: Record< string, string >;
	sample: Record< string, string >;
}

export interface Assignment {
	template: number;
	subject: string;
	off: boolean;
}

export interface Assignments {
	frame: number;
	frameAll: boolean;
	 
	header: number;
	 
	footer: number;
	emails: Record< string, Assignment >;
}

export interface IndexData {
	templates: TemplateSummary[];
	assignments: Assignments;
	catalog: Record< string, CatalogEntry >;
	common: Record< string, string >;
	 
	globals?: { id: number; title: string }[];
	 
	translate?: { active: boolean; url: string; locale: string };
}

export interface TemplateData {
	id: number;
	title: string;
	editUrl: string;
}

export interface EmailTemplatesConfig {
	restRoot: string;
	namespace: string;
	nonce: string;
	userEmail: string;
	smtpUrl: string;
	 
	locks?: ProLocks;
}

declare global {
	interface Window {
		blubiqEmailTemplates?: EmailTemplatesConfig;
	}
}

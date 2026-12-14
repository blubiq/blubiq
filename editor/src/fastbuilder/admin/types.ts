




export interface FastBuilderConfig {
	restRoot: string;
	nonce: string;
	 
	limits: { pdf: number; upload: number; images: number; maxImages: number };
	fontsUrl: string;
	botUrl: string;
	 
	linked: boolean;
	 
	connectUrl: string;
	 
	review: { script: string; worker: string };
}





export interface StartState {
	phase: 'check' | 'upload' | 'prepare';
	 
	loaded: number;
	total: number;
	 
	began: number;
	 
	uploadAt: number;
	 
	sentAt: number;
}

export type JobStatus =
	| 'queued'
	| 'running'
	| 'proposal'
	| 'paused'
	| 'review'
	| 'done'
	| 'error'
	| 'cancelled';

export type JobStep =
	| 'read'
	| 'propose'
	| 'tokens'
	 
	| 'build'
	| 'media'
	| 'pages'
	| 'images'
	| 'extra'
	| 'done';

 
export interface ImagePlace {
	page: string;
	section: string;
	tavola: number;
	sezione: number | 'header' | 'footer';
}

 
export interface ImageReview {
	n: number;
	where: ImagePlace | null;
	candidates: { upload: number; score: number }[];
	 
	choice: number | null;
}

 
export interface UploadedImage {
	name: string;
	w: number;
	h: number;
}

 
export interface ExtraImage {
	 
	name: string;
	 
	proposed: string;
	w: number;
	h: number;
	 
	id: number;
}

export interface JobPage {
	i: number;
	w: number;
	h: number;
	kind: 'vector' | 'raster' | 'outlined' | 'empty';
	name: string;
	texts: number;
}

export interface LibrarySuggestion {
	name: string;
	title: string;
	category: string;
	score: number;
	index: number;
	section: string;
	current: string;
	label: string;
	mode: 'faithful' | 'library';
}

export interface ResultPage {
	i: number;
	title: string;
	id: number;
	edit: string;
	view: string;
	library?: LibrarySuggestion[];
	 
	bands?: { id: string; y: number; h: number }[];
}

export interface FontSource {
	family: string;
	source: 'custom' | 'local' | 'google' | 'missing';
	use: string;
	category: string;
	used: number[];
}

export interface ScaleLevel {
	font: string;
	px: number;
	size: Record< string, string >;
	lineHeight: number;
	weight: number;
	letterSpacing?: string;
	transform?: string;
}

export interface Proposal {
	width: number;
	body: { size: number; lh: number; family: string; weight: number };
	colors: {
		colors: Record< string, string >;
		dark?: Record< string, string >;
	};
	fonts: {
		heading: string;
		body: string;
		weights: Record< string, number[] >;
		sources: Record< string, FontSource >;
	};
	scale: Record< string, ScaleLevel >;
	radius: Record< string, number | boolean >;
	space: { px: Record< string, number >; css: Record< string, string > };
	content: { margin: number; width: number };
	 
	mode?: 'fluid' | 'classic';
	 
	sizes?: Record< string, DeviceSizes >;
	 
	tema?: ProposalTheme;
	 
	classi?: ProposedClass[];
}

 
export interface DeviceSizes {
	desktop: number;
	tablet: number;
	mobile: number;
	max: number;
}

 
export interface ThemeButton {
	background?: string;
	text: string;
	border?: string;
	borderWidth?: number;
	radius: number;
	pill: boolean;
	paddingY: number;
	paddingX: number;
	weight: number;
	uppercase: boolean;
	letterSpacing?: string;
}

export interface ProposalTheme {
	buttons?: { primary?: ThemeButton; secondary?: ThemeButton };
	links?: { color: string; underline?: boolean };
	fields?: {
		border: string;
		borderWidth: number;
		radius: number;
		pill: boolean;
		background?: string;
	};
	images?: { radius: number };
	body?: { color: string };
	headings?: { color: string };
}

 
export interface ProposedClass {
	nome: string;
	etichetta?: string;
	tipo?: string;
	stile: Record< string, unknown >;
}

 
export interface ProposalChanges {
	colors?: Record< string, string >;
	fonts?: Record< string, string >;
	 
	classes?: string[];
	 
	identity?: { logo?: boolean; favicon?: boolean; tagline?: string };
}

 
export interface IdentityItem {
	 
	source: 'upload' | 'pdf';
	name: string;
	 
	keep: boolean;
	 
	replaces: boolean;
	 
	id: number;
}

export interface Job {
	id: string;
	status: JobStatus;
	step: JobStep;
	progress: number;
	message: string;
	error: string;
	created: number;
	updated: number;
	 
	started: number;
	waited: number;
	paused: number;
	history: [ number, number ][];
	now: number;
	doc: {
		title?: string;
		app?: string;
		pages?: number;
		sizes?: [ number, number ][];
	};
	pages: JobPage[];
	mobile: number;
	 
	phones?: {
		pdf: 'desktop' | 'mobile';
		i: number;
		w: number;
		h: number;
		name: string;
	}[];
	images: number;
	tokens: 'ask' | 'apply' | 'skip';
	results: {
		pages: ResultPage[];
		header: number;
		footer: number;
		menu: number;
		headerEdit?: string;
		footerEdit?: string;
	};
	notes: string[];
	title: string;
	proposal?: Proposal;
	 
	maxImages?: number;
	 
	extra?: ExtraImage[];
	 
	prompt?: string;
	 
	built?: boolean;
	 
	identity?: {
		logo: IdentityItem | null;
		favicon: IdentityItem | null;
		 
		motto: {
			 
			text: string;
			 
			sure: boolean;
			 
			current: string;
			answer: string | null;
			state: 'ask' | 'answered' | 'set' | 'skipped';
		} | null;
	};
	 
	links?: { i: number; title: string; post: number; auto: boolean }[];
	 
	pageOptions?: { id: number; title: string; status: string }[];
	 
	uploads?: UploadedImage[];
	 
	review?: ImageReview[];
	placed?: { id: number; keys: string[]; where: ImagePlace | null }[];
	missing?: ImagePlace[];
}

 
export interface ReviewPdf {
	pages: number;
	 
	size: ( page: number ) => Promise< { w: number; h: number } >;
	 
	draw: (
		page: number,
		canvas: HTMLCanvasElement,
		width: number
	) => Promise< { w: number; h: number } >;
	 
	crop: (
		page: number,
		y: number,
		h: number,
		width: number
	) => Promise< HTMLCanvasElement >;
	destroy: () => void;
}

 
export interface ReviewEngine {
	open: ( url: string, worker: string ) => Promise< ReviewPdf >;
	 
	shoot: (
		element: HTMLElement,
		width: number,
		background: string
	) => Promise< HTMLCanvasElement >;
	 
	compare: (
		pdf: HTMLCanvasElement,
		page: HTMLCanvasElement,
		heights: { a: number; b: number }
	) => number;
	weighted: ( scores: { score: number; weight: number }[] ) => number | null;
}

declare global {
	interface Window {
		blubiqFastBuilder?: FastBuilderConfig;
		blubiqFastBuilderReview?: ReviewEngine;
	}
}

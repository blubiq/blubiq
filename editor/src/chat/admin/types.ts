


import type { ProLocks } from '../../config';

export type View =
	| 'overview'
	| 'channels'
	| 'assistant'
	| 'inbox'
	| 'files'
	| 'look'
	| 'rules'
	| 'live';

export interface ChannelPopup {
	enabled: boolean;
	name: string;
	role: string;
	avatar: string;
	greeting: string;
	button: string;
}

export interface ChatChannel {
	uid: string;
	type: string;
	value: string;
	label: string;
	message: string;
	desktop: boolean;
	mobile: boolean;
	color: string;
	qr: string;
	popup: ChannelPopup;
}

export interface WidgetSettings {
	side: 'right' | 'left';
	offsetX: number;
	offsetY: number;
	size: number;
	background: string;
	color: string;
	 
	icon: string;
	 
	channelIcon: boolean;
	direction: 'vertical' | 'horizontal';
	 
	labelsAt: 'above' | 'below';
	layout: 'stack' | 'panel';
	title: string;
	subtitle: string;
	cta: string;
	ctaMode: 'always' | 'until-click' | 'hover' | 'never';
	effect: string;
	badge: number;
	badgeOn: boolean;
	badgeColor: string;
	 
	badgeText: string;
	 
	labelColor: string;
	labelBg: string;
	itemsEffect: string;
	windowEffect: string;
	shadowColor: string;
	shadowX: number;
	shadowY: number;
	shadowBlur: number;
	shadowSpread: number;
	hover: boolean;
	labels: 'hover' | 'always';
	direct: boolean;
	shadow: boolean;
	 
	brandColors: boolean;
}

export interface TriggerSettings {
	delay: number;
	scroll: number;
	exit: boolean;
	autoOpen: number;
	desktop: boolean;
	mobile: boolean;
}

export interface DaySchedule {
	on: boolean;
	from: string;
	to: string;
}

export interface ScheduleSettings {
	enabled: boolean;
	days: Record< string, DaySchedule >;
	outside: 'hide' | 'offline';
	message: string;
}

export interface PageRule {
	match: 'contains' | 'start' | 'exact';
	value: string;
}

export interface PageSettings {
	mode: 'all' | 'only' | 'except';
	rules: PageRule[];
}

export interface LiveSettings {
	provider: string;
	codes: Record< string, string >;
	mode: 'channel' | 'own';
	load: 'idle' | 'click';
	consent: 'auto' | 'none';
}

export interface AssistantSettings {
	mode: 'ai' | 'human' | 'both';
	name: string;
	avatar: string;
	greeting: string;
	source: 'wordpress' | 'own';
	provider: string;
	baseUrl: string;
	model: string;
	instructions: string;
	knowledge: string;
	business: boolean;
	pages: number[];
	perConversation: number;
	perDay: number;
	telegram: { enabled: boolean; chats: string[] };
	email: boolean;
	operator: string;
	retention: number;
	 
	key?: string;
	removeKey?: boolean;
}

export interface ChatSettings {
	enabled: boolean;
	 
	testing: boolean;
	channels: ChatChannel[];
	widget: WidgetSettings;
	triggers: TriggerSettings;
	schedule: ScheduleSettings;
	pages: PageSettings;
	live: LiveSettings;
	assistant: AssistantSettings;
}

export interface ChannelInfo {
	id: string;
	name: string;
	group: string;
	field: 'phone' | 'user' | 'email' | 'url' | 'text' | 'address' | 'none';
	example: string;
	help: string;
	prefill: boolean;
	brand: boolean;
}

export interface LiveInfo {
	id: string;
	name: string;
	fields: {
		key: string;
		label: string;
		example: string;
		choices: string[];
	}[];
	where: string;
	url: string;
	hide: boolean;
}

export interface IconInfo {
	svg: string;
	bg: string;
	fg: string;
	brand: boolean;
}

export interface ChatState {
	settings: ChatSettings;
	channels: ChannelInfo[];
	groups: Record< string, string >;
	live: LiveInfo[];
	icons: Record< string, IconInfo >;
	colors: { value: string; label: string; color: string }[];
	liveReady: boolean;
	consentManager: { type: 'blubiq' | 'wp' | 'other' | 'none'; name: string };
	timezone: string;
	limits: { channels: number };
	assistant: {
		keySet: boolean;
		aiReady: boolean;
		wordpressAi: boolean;
		bot: {
			active: boolean;
			username: string;
			provider: string;
			model: string;
			chats: { id: string; name: string }[];
		};
		providers: {
			id: string;
			name: string;
			base: string;
			key: boolean;
			model: string;
			help: string;
		}[];
	};
	unread: number;
	fromSeo: { type: string; value: string }[];
	assistantPages: { id: number; title: string; url: string; type: string }[];
}

export interface Conversation {
	id: number;
	status: 'ai' | 'human' | 'closed';
	page: string;
	messages: number;
	unread: number;
	last: string;
	created: number;
	updated: number;
}

 
export interface ChatFile {
	id: number;
	name: string;
	url: string;
	thumb: string;
	mime: string;
	image: boolean;
	size: number;
	talk: number;
	message: number;
	who: 'visitor' | 'agent' | '';
	date: number;
}

export interface ConversationDetail {
	id: number;
	status: 'ai' | 'human' | 'closed';
	page: string;
	created: number;
	messages: {
		id: number;
		role: 'visitor' | 'ai' | 'agent' | 'system';
		text: string;
		 
		html?: string;
		files?: ChatFile[];
		time: number;
	}[];
}

export interface ChatAdminConfig {
	restRoot: string;
	nonce: string;
	state: ChatState;
	siteUrl: string;
	privacyUrl: string;
	statsUrl: string;
	pixelUrl: string;
	mcpUrl: string;
	connectorsUrl: string;
	 
	locks?: ProLocks;
}

export interface SaveResult {
	status: 'success' | 'warning' | 'error';
	messages: string[];
}

 
export interface ViewProps {
	state: ChatState;
	onState: ( state: ChatState ) => void;
	onDirty: ( dirty: boolean ) => void;
	 
	onPreview: ( draft: Partial< ChatSettings > | null ) => void;
}

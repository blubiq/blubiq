





import './package.css';

export { mountEditor, missingFeatures, withAssets } from './index';
export type {
	AiPrompt,
	AskAiRequest,
	EditorHost,
	LinkResult,
	MediaItem,
	MountOptions,
	MountedEditor,
	PickMediaOptions,
	PresenceHost,
} from './index';
export { ApiError } from '../api/types';
export type {
	Api,
	ApplyResult,
	DocNode,
	DocumentId,
	DocumentState,
	
	
	FormIntegration,
	IntegrationField,
	IntegrationList,
	IntegrationSummary,
	
	MenuSummary,
	Operation,
	RenderResult,
	ResolvedMenu,
	ResolvedMenuItem,
	SavedMenu,
	SavedMenuItem,
	ZzDocument,
} from '../api/types';
export type { ApiArea } from '../api/current';
export type { EditorConfig, EditorFeature } from '../config';
export type { HostActionDef, HostPreview, HostWidget } from './hostWidgets';
export type { LocaleData } from '../i18n';

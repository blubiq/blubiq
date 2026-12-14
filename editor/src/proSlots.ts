



















import {
	createElement,
	Fragment,
	useSyncExternalStore,
	type ComponentType,
	type ReactNode,
} from 'react';

 
export type ProSlotName =
	
	| 'site.customCode'
	| 'site.cursor'
	| 'site.glow'
	| 'site.press'
	| 'site.pageTransition'
	| 'site.smoothScrollInertia'
	| 'site.smoothScrollInertiaFields'
	
	| 'node.conditions'
	| 'node.html'
	| 'node.galleryFilters'
	| 'field.dynamic'
	| 'field.loop'
	| 'field.interactions'
	| 'form.integrations'
	
	| 'template.conditions'
	| 'template.popup'
	| 'component.editor'
	
	| 'editor.elementor'
	
	| 'custom.code'
	
	| 'security.captcha'
	| 'security.countries'
	| 'security.cleanupPermissions'
	| 'security.sessions'
	| 'security.scanSchedule'
	| 'security.quarantineAdd'
	| 'security.quarantineFinding'
	| 'security.cleanup'
	
	| 'twoFactor.passkeys'
	| 'twoFactor.email'
	
	| 'backup.activity'
	| 'backup.replace'
	| 'backup.remoteRestore'
	| 'backup.realtime'
	| 'backup.report'
	| 'backup.safeUpdates'
	| 'backup.recover'
	| 'backup.diff'
	| 'backup.installer'
	| 'backup.stagingPublish'
	
	| 'cache.minify'
	| 'cache.delay'
	| 'cache.lcp'
	| 'cache.cdn'
	| 'cache.database'
	| 'cache.preload'
	
	| 'cache.preloadNow'
	
	| 'chat.live'
	| 'chat.assistant'
	| 'chat.inbox'
	| 'chat.files'
	
	| 'pixel.page'
	| 'pixel.element'
	
	
	
	
	| 'seo.analyzer'
	| 'seo.score'
	| 'seo.analysis'
	| 'seo.badges'
	| 'seo.toolbar'
	| 'seo.console'
	| 'seo.speed'
	| 'seo.suggest'
	| 'seo.schemaGenerator'
	
	
	
	
	| 'stats.view'
	| 'stats.overview'
	| 'stats.filterAdd'
	| 'stats.compare'
	| 'stats.export'
	| 'stats.realtime'
	| 'stats.settings'
	| 'stats.dashboard'
	
	
	
	| 'stats.pagePanel'
	| 'stats.sectionBadges'
	| 'stats.heatmap'
	| 'ab.switch'
	
	
	| 'translate.panel'
	| 'translate.texts'
	
	
	| 'privacy.consents'
	| 'privacy.consentsCard'
	| 'privacy.dashboard'
	
	
	
	| 'email.design'
	| 'email.conditions'
	| 'email.review'
	| 'emailTemplates.ab'
	| 'emailTemplates.common';

 
export type ProFilterName =
	
	| 'style.groups'
	
	| 'style.fields'
	
	| 'form.fieldTypes'
	
	| 'widgets.html'
	
	| 'import.file'
	
	
	
	| 'stats.full'
	
	
	| 'ab.nodeActions'
	
	| 'translate.actions'
	
	| 'security.logDays';

 
export type ProSlotProps< P > = P & { fallback: ReactNode };

type AnyComponent = ComponentType< any >;
type AnyFilter = ( value: any, ...args: any[] ) => any;

const slots = new Map< ProSlotName, AnyComponent >();
const filters = new Map< ProFilterName, AnyFilter[] >();
const listeners = new Set< () => void >();
let version = 0;

const changed = () => {
	version++;
	listeners.forEach( ( listener ) => listener() );
};







export function registerProSlot< P >(
	name: ProSlotName,
	component: ComponentType< ProSlotProps< P > >
): void {
	slots.set( name, component as AnyComponent );
	changed();
}







export function registerProFilter< T, A extends unknown[] = [] >(
	name: ProFilterName,
	filter: ( value: T, ...args: A ) => T
): void {
	filters.set( name, [ ...( filters.get( name ) ?? [] ), filter ] );
	changed();
}






export function proSlot( name: ProSlotName ): AnyComponent | undefined {
	return slots.get( name );
}








export function applyProFilter< T >(
	name: ProFilterName,
	value: T,
	...args: unknown[]
): T {
	return ( filters.get( name ) ?? [] ).reduce(
		( current, filter ) => filter( current, ...args ) as T,
		value
	);
}






export function subscribeProSlots( listener: () => void ): () => void {
	listeners.add( listener );
	return () => {
		listeners.delete( listener );
	};
}

 
export function useProSlots(): number {
	return useSyncExternalStore( subscribeProSlots, () => version );
}








export function ProSlot< P extends object = object >( {
	name,
	fallback,
	...props
}: { name: ProSlotName; fallback: ReactNode } & P ) {
	useProSlots();
	const Panel = slots.get( name );
	if ( ! Panel ) {
		return createElement( Fragment, null, fallback );
	}
	return createElement( Panel, { ...props, fallback } );
}

 
export function resetProSlots(): void {
	slots.clear();
	filters.clear();
	changed();
}

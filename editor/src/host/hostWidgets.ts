









import { __ } from '../i18n';
import type { ComponentSummary, DocNode, PropDef } from '../api/types';
import { editorConfig, widgetOffered } from '../config';
import type { Widget } from '../library/widgets';

 
export const HOST_COMPONENT = 'zz/host';
 
export const HOST_CATEGORY = 'host';
 
export const HOST_KEY = `component:${ HOST_COMPONENT }`;
 
export const HOST_NAME = /^[a-z][a-z0-9-]*(?:\/[a-z0-9-]+)?$/;
 
export const HOST_NAME_MAX = 64;
 
export const HOST_PROPS_MAX = 20000;




export const HOST_PROP_TYPES = [
	'text',
	'textarea',
	'richtext',
	'number',
	'toggle',
	'select',
	'color',
	'image',
	'link',
	'icon',
	'space',
	'radius',
	'repeater',
];






export const HOST_ACTION_TYPE = 'action';
 
export const HOST_ACTION_TARGETS = [ '_blank', '_top' ] as const;

 
export interface HostActionDef {
	type: 'action';
	label: string;
	 
	href: string;
	 
	target?: ( typeof HOST_ACTION_TARGETS )[ number ];
	 
	help?: string;
}

 
export interface HostAction extends HostActionDef {
	 
	name: string;
}

 
const FIELD_NAME = /^[a-z][a-zA-Z0-9]*$/;

 
export type HostPreview =
	| string
	| ( (
			props: Record< string, unknown >
	  ) => string | null | undefined | Promise< string | null | undefined > );

 
export interface HostWidget {
	 
	name: string;
	title: string;
	 
	icon?: string;
	



	category?: string;
	 
	description?: string;
	 
	keywords?: string[];
	





	props:
		| Record< string, PropDef | HostActionDef >
		| ( ( PropDef | HostActionDef ) & { name: string } )[];
	preview?: HostPreview;
}

 
const componentName = ( key: string | undefined ): string =>
	( key ?? '' ).replace( /@\d+$/, '' );

 
export const isHostNode = ( node: DocNode | undefined ): boolean =>
	node?.type === 'component' &&
	componentName( node.component ) === HOST_COMPONENT;

 
export const isHostComponent = ( component: ComponentSummary ): boolean =>
	component.name === HOST_COMPONENT;

 
export const validHostName = ( name: unknown ): name is string =>
	typeof name === 'string' &&
	name.length <= HOST_NAME_MAX &&
	HOST_NAME.test( name );

 
const checked = new WeakMap< unknown[], HostWidget[] >();







export function hostWidgets(
	list: unknown = editorConfig()?.hostWidgets
): HostWidget[] {
	if ( ! Array.isArray( list ) ) {
		return [];
	}
	
	const cached = checked.get( list );
	if ( cached ) {
		return cached;
	}
	const seen = new Set< string >();
	const out: HostWidget[] = [];
	for ( const item of list as Partial< HostWidget >[] ) {
		const ok =
			!! item &&
			validHostName( item.name ) &&
			! seen.has( item.name ) &&
			typeof item.title === 'string' &&
			item.title.trim() !== '' &&
			!! item.props &&
			typeof item.props === 'object';
		if ( ! ok ) {
			// eslint-disable-next-line no-console
			console.warn( 'blubiq: hostWidgets, widget saltato', item );
			continue;
		}
		seen.add( item.name as string );
		out.push( item as HostWidget );
	}
	checked.set( list, out );
	return out;
}







export function findHostWidget(
	name: unknown,
	list: HostWidget[] = hostWidgets()
): HostWidget | undefined {
	return typeof name === 'string'
		? list.find( ( widget ) => widget.name === name )
		: undefined;
}







function cleanDef( def: PropDef ): PropDef | null {
	if ( ! def || typeof def !== 'object' ) {
		return null;
	}
	if ( ! HOST_PROP_TYPES.includes( def.type ) ) {
		return null;
	}
	if ( typeof def.label !== 'string' ) {
		return null;
	}
	const { responsive, ...rest } = def as PropDef & { name?: string };
	void responsive;
	delete ( rest as { name?: string } ).name;
	if ( def.type === 'repeater' ) {
		return { ...rest, fields: hostFieldsOf( def.fields ?? {} ) };
	}
	return rest;
}






function declared(
	props: HostWidget[ 'props' ] | undefined
): [ unknown, unknown ][] {
	if ( Array.isArray( props ) ) {
		return props.map( ( def ): [ unknown, unknown ] => [
			( def as { name?: unknown } | null )?.name,
			def,
		] );
	}
	return props && typeof props === 'object' ? Object.entries( props ) : [];
}










export function validHostHref( href: unknown ): href is string {
	if ( typeof href !== 'string' || href === '' || href.length > 2048 ) {
		return false;
	}
	if ( /[\u0000- \u007f\\]/.test( href ) || href.startsWith( '//' ) ) {
		return false;
	}
	const scheme = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec( href );
	if ( ! scheme ) {
		return true;
	}
	if ( ! /^https?$/i.test( scheme[ 1 ] ) ) {
		return false;
	}
	
	
	if ( ! /^https?:\/\/[^/?#]/i.test( href ) ) {
		return false;
	}
	try {
		return !! new URL( href ).host;
	} catch {
		return false;
	}
}








export function hostActionsOf(
	props: HostWidget[ 'props' ] | undefined
): HostAction[] {
	const out: HostAction[] = [];
	for ( const [ name, def ] of declared( props ) ) {
		if (
			! def ||
			typeof def !== 'object' ||
			( def as { type?: unknown } ).type !== HOST_ACTION_TYPE
		) {
			continue;
		}
		const { label, href, target, help } = def as Partial< HostActionDef >;
		const ok =
			typeof name === 'string' &&
			FIELD_NAME.test( name ) &&
			typeof label === 'string' &&
			label.trim() !== '' &&
			validHostHref( href ) &&
			( target === undefined ||
				( HOST_ACTION_TARGETS as readonly unknown[] ).includes(
					target
				) ) &&
			( help === undefined || typeof help === 'string' );
		if ( ! ok ) {
			// eslint-disable-next-line no-console
			console.warn( 'blubiq: hostWidgets, azione saltata', name, def );
			continue;
		}
		out.push( {
			name: name as string,
			type: HOST_ACTION_TYPE,
			label: label as string,
			href: href as string,
			...( target ? { target } : {} ),
			...( help ? { help } : {} ),
		} );
	}
	return out;
}






export function hostFieldsOf(
	props: HostWidget[ 'props' ]
): Record< string, PropDef > {
	const out: Record< string, PropDef > = {};
	for ( const [ name, def ] of declared( props ) ) {
		if ( typeof name !== 'string' || ! FIELD_NAME.test( name ) ) {
			continue;
		}
		
		const clean = cleanDef( def as PropDef );
		if ( clean ) {
			out[ name ] = clean;
		}
	}
	return out;
}






export function hostDefaults(
	fields: Record< string, PropDef >
): Record< string, unknown > {
	return Object.fromEntries(
		Object.entries( fields )
			.filter( ( [ , def ] ) => def.default !== undefined )
			.map( ( [ name, def ] ) => [ name, def.default ] )
	);
}







export function readHostProps(
	node: DocNode | undefined
): Record< string, unknown > {
	const raw = node?.props?.props;
	if ( typeof raw !== 'string' || raw.trim() === '' ) {
		return {};
	}
	try {
		const value: unknown = JSON.parse( raw );
		return value && typeof value === 'object' && ! Array.isArray( value )
			? ( value as Record< string, unknown > )
			: {};
	} catch {
		return {};
	}
}








export function writeHostProps(
	current: Record< string, unknown >,
	key: string,
	value: unknown
): string {
	const next: Record< string, unknown > = { ...current };
	if ( value === undefined ) {
		delete next[ key ];
	} else {
		next[ key ] = value;
	}
	return JSON.stringify( next );
}







export function hostWidgetOf( node: DocNode | undefined ):
	| {
			name: string;
			widget?: HostWidget;
	  }
	| undefined {
	if ( ! isHostNode( node ) ) {
		return undefined;
	}
	const name = String( node?.props?.name ?? '' );
	return { name, widget: findHostWidget( name ) };
}







export function hostTitle( node: DocNode | undefined ): string | undefined {
	const host = hostWidgetOf( node );
	if ( ! host ) {
		return undefined;
	}
	if ( host.widget ) {
		return host.widget.title;
	}
	return host.name
		? `${ host.name } (${ __( 'not available here', 'blubiq' ) })`
		: __( 'Host widget', 'blubiq' );
}






export const hostIcon = ( node: DocNode | undefined ): string | undefined =>
	hostWidgetOf( node )?.widget?.icon;









export function hostPanelWidgets(
	component: ComponentSummary | undefined,
	list: HostWidget[] = hostWidgets()
): Widget[] {
	if ( ! list.length || ! widgetOffered( HOST_KEY ) ) {
		return [];
	}
	const version = component?.version ?? 1;
	return list.map( ( widget ): Widget => ( {
		key: `host:${ widget.name }`,
		label: widget.title,
		group: `component:${ widget.category || HOST_CATEGORY }`,
		icon: widget.icon || 'lucide:puzzle',
		keywords: [ widget.description ?? '', ...( widget.keywords ?? [] ) ],
		node: {
			id: 'n_widget',
			type: 'component',
			component: `${ HOST_COMPONENT }@${ version }`,
			props: {
				name: widget.name,
				props: JSON.stringify(
					hostDefaults( hostFieldsOf( widget.props ) )
				),
			},
		},
		description: widget.description,
		previewSize: 'wide',
	} ) );
}






import { areaMethod } from '../api/current';
import { __ } from '../i18n';
import type { EditorConfig, TemplateConditions } from '../config';
import { addRule } from '../document/conditions';
import type { DocumentId } from '../api/types';

export type SiteArea = 'header' | 'footer';

 
export type Placement = 'all' | 'page' | 'pages';

 
export interface TemplateDescription {
	id: number;
	type: string;
	typeLabel: string;
	title: string;
	conditions: TemplateConditions;
	summary: string;
	titles: Record< number, string >;
	termNames: Record< string, string >;
	editUrl: string;
	active: boolean;
}

 
export interface SitePart {
	id: number;
	area: SiteArea;
	title: string;
}

export const areaLabel = ( area: SiteArea ): string =>
	area === 'header'
		? __( 'Site header', 'blubiq' )
		: __( 'Site footer', 'blubiq' );

 
export const CANVAS_LAYOUT = 'blubiq-canvas';
export const FULL_WIDTH_LAYOUT = 'blubiq-full-width';





export const hidesSiteParts = (
	layout: { value: string; options: { value: string }[] } | null | undefined
): boolean =>
	layout?.value === CANVAS_LAYOUT &&
	layout.options.some( ( option ) => option.value === FULL_WIDTH_LAYOUT );







const wpPostId = ( postId: DocumentId ): number => Number( postId );

 
export function placementConditions(
	placement: Placement,
	postId: DocumentId,
	pages: number[] = []
): TemplateConditions {
	if ( placement === 'all' ) {
		return { include: [ { type: 'all' } ], exclude: [] };
	}
	const ids =
		placement === 'page' ? [ wpPostId( postId ) ] : [ ...new Set( pages ) ];
	return { include: [ { type: 'posts', ids } ], exclude: [] };
}

 
export const withoutPage = (
	conditions: TemplateConditions,
	postId: DocumentId
): TemplateConditions =>
	addRule( conditions, 'exclude', {
		type: 'posts',
		ids: [ wpPostId( postId ) ],
	} );

 
export function forConditions(
	template: TemplateDescription,
	options: NonNullable< EditorConfig[ 'siteParts' ] >
): NonNullable< EditorConfig[ 'template' ] > {
	return {
		id: template.id,
		type: template.type,
		typeLabel: template.typeLabel,
		conditions: template.conditions,
		titles: template.titles,
		termNames: template.termNames,
		postTypes: options.postTypes,
		shop: options.shop,
		
		roles: options.roles,
		pageTemplates: options.pageTemplates,
	};
}

interface Box {
	top: number;
	left: number;
	width: number;
	height: number;
}






export function sitePartRect( element: Element ): Box | null {
	const own = element.getBoundingClientRect();
	if ( own.width || own.height ) {
		return own;
	}
	const rects = [ ...element.children ]
		.map( ( child ) => child.getBoundingClientRect() )
		.filter( ( r ) => r.width || r.height );
	if ( ! rects.length ) {
		return null;
	}
	const top = Math.min( ...rects.map( ( r ) => r.top ) );
	const left = Math.min( ...rects.map( ( r ) => r.left ) );
	return {
		top,
		left,
		width: Math.max( ...rects.map( ( r ) => r.right ) ) - left,
		height: Math.max( ...rects.map( ( r ) => r.bottom ) ) - top,
	};
}

 
export const sitePartRectById = ( doc: Document, id: string ): Box | null => {
	const element = doc.querySelector(
		`[data-zz-template-id="${ Number( id ) }"]`
	);
	return element ? sitePartRect( element ) : null;
};

 
export function sitePartAt(
	doc: Document,
	x: number,
	y: number
): ( SitePart & { element: HTMLElement } ) | null {
	for ( const element of doc.querySelectorAll< HTMLElement >(
		'[data-zz-template-id]'
	) ) {
		const area = element.dataset.zzTemplate;
		const box = sitePartRect( element );
		if ( ! box ) {
			continue;
		}
		const rect = {
			left: box.left,
			top: box.top,
			right: box.left + box.width,
			bottom: box.top + box.height,
		};
		if (
			( area === 'header' || area === 'footer' ) &&
			x >= rect.left &&
			x <= rect.right &&
			y >= rect.top &&
			y <= rect.bottom
		) {
			return {
				id: Number( element.dataset.zzTemplateId ),
				area,
				title: element.dataset.zzTemplateTitle ?? '',
				element,
			};
		}
	}
	return null;
}

export const createSitePart = ( data: {
	area: SiteArea;
	title: string;
	postId: DocumentId;
	nodeId: string;
	conditions: TemplateConditions;
} ) => areaMethod( 'templates', 'createSitePart' )( data );

export const getTemplate = ( id: number ) =>
	areaMethod( 'templates', 'get' )( id );

import { useEffect, useRef, useState } from 'react';
import { area as apiArea } from '../api/current';
import { __ } from '../i18n';
import type { DocNode, RenderResult } from '../api/types';
import { previewHtml } from '../canvas/previewHtml';
import { fillMenus } from '../library/fillMenus';
import { fillProduct, usesPageProduct } from '../library/fillProduct';
import { GLOBAL_PREFIX, globalNode } from '../library/globalBlocks';
import { inSection } from '../library/widgets';
import { getEditorStore, useEditorStore } from '../store';
import { Skeleton } from '../ui/Loader';
import { isEmailMode } from '../email/mode';







const WIDGET_PREVIEW_CSS =
	'.zz-spacer{background:repeating-linear-gradient(-45deg,rgb(208 234 99/45%) 0 8px,transparent 8px 16px);border-block:2px dashed #9fbc44}' +
	'.zz-divider{border-top-color:var(--zz-color-text-muted,#64748b)}' +
	
	'.zz-video:empty{display:grid;place-items:center;background:linear-gradient(135deg,#5b4a86,#31264b)}' +
	'.zz-video:empty::after{content:"";width:88px;height:88px;border-radius:50%;background:#fff url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27%3E%3Cpath d=%27M8 5v14l11-7z%27 fill=%27%2331264b%27/%3E%3C/svg%3E") 54% 50%/40px no-repeat;box-shadow:0 8px 24px rgb(0 0 0/35%)}' +
	
	'.zz-html-example{display:grid;gap:12px;padding:24px;border-radius:12px;background:#262b36;color:#f8f8f4;font-family:ui-monospace,monospace;font-size:15px}' +
	'.zz-html-example span{color:#b9b3c9;font-family:system-ui,sans-serif}';

 
let sampleProduct: Promise< number | null > | null = null;
function firstProduct(): Promise< number | null > {
	sampleProduct ??= Promise.resolve()
		.then( () => apiArea( 'commerce' ).sampleProductId() )
		.catch( () => null );
	return sampleProduct;
}

 
async function withProduct( node: DocNode ): Promise< DocNode > {
	const { components } = getEditorStore().getState().library;
	if ( ! usesPageProduct( node, components ) ) {
		return node;
	}
	return fillProduct( node, components, await firstProduct() );
}

const WIDTH = 1280;
const SCALE = 0.34;
const WIDGET_SCALE = 0.5;
 
const NARROW_WIDTH = 600;
const NARROW_SCALE = 0.75;
const MAX_HEIGHT = 520;
 
const EMAIL_WIDTH = 680;
const EMAIL_SCALE = 0.64;
 
const OVERLAY_HERO = 'zz/hero-image-background';




const AREA_CSS: Record< string, string > = {
	header: '.zz-page{min-height:640px}',
	footer: '.zz-page{display:flex;flex-direction:column;justify-content:flex-end;min-height:640px}',
};
const cache = new Map< string, Promise< RenderResult > >();

 
export function renderSection( name: string ): Promise< RenderResult > {
	if ( name.startsWith( GLOBAL_PREFIX ) ) {
		
		return getEditorStore()
			.getState()
			.api.renderNode(
				globalNode(
					'n_preview',
					Number( name.slice( GLOBAL_PREFIX.length ) )
				)
			);
	}
	if ( ! cache.has( name ) ) {
		const { api, library } = getEditorStore().getState();
		cache.set(
			name,
			api
				.getSection( name )
				
				.then( ( section ) =>
					withProduct(
						fillMenus(
							section.node,
							library.components,
							library.menus[ 0 ]?.id
						)
					)
				)
				.then( ( node ) =>
					
					
					node.props?.overlay && name !== OVERLAY_HERO
						? Promise.all( [
								api.renderNode( node ),
								renderSection( OVERLAY_HERO ),
							] ).then( merge )
						: api.renderNode( node )
				)
				.catch( ( error ) => {
					
					cache.delete( name );
					throw error;
				} )
		);
	}
	return cache.get( name )!;
}

 
function renderWidget( key: string, node: DocNode ): Promise< RenderResult > {
	const cacheKey = `widget:${ key }`;
	if ( ! cache.has( cacheKey ) ) {
		const { api, library } = getEditorStore().getState();
		const filled = fillMenus(
			node,
			library.components,
			library.menus[ 0 ]?.id
		);
		cache.set(
			cacheKey,
			withProduct( filled ).then( ( ready ) =>
				api.renderNode(
					ready.type === 'section' ? ready : inSection( ready )
				)
			)
		);
	}
	return cache.get( cacheKey )!;
}

 
function merge( results: RenderResult[] ): RenderResult {
	return results.reduce(
		( all, r ) => ( {
			html: { ...all.html, ...r.html },
			css: all.css + r.css,
			nodeCss: { ...all.nodeCss, ...r.nodeCss },
			components: { ...all.components, ...r.components },
		} ),
		{ html: {}, css: '', nodeCss: {}, components: {} } as RenderResult
	);
}

 
function renderSections( names: string[] ): Promise< RenderResult > {
	return Promise.all( names.map( renderSection ) ).then( merge );
}






export function SectionPreview( {
	name,
	widget,
	top,
	cssUrl,
}: {
	 
	name?: string | string[];
	 
	widget?: {
		key: string;
		node: DocNode;
		title?: string;
		description?: string;
		size?: 'narrow' | 'wide';
	};
	top: number;
	cssUrl: string;
} ) {
	const names = Array.isArray( name ) ? name : [ name ?? '' ];
	const key = widget ? `widget:${ widget.key }` : names.join( ',' );
	
	let scale = names.length > 1 ? 0.2 : SCALE;
	let width = WIDTH;
	if ( widget ) {
		const narrow = widget.size === 'narrow';
		scale = narrow ? NARROW_SCALE : WIDGET_SCALE;
		width = narrow ? NARROW_WIDTH : WIDTH;
	}
	
	if ( isEmailMode() ) {
		width = EMAIL_WIDTH;
		scale = names.length > 1 && ! widget ? 0.4 : EMAIL_SCALE;
	}
	
	const [ empty, setEmpty ] = useState( false );
	const tokensCss = useEditorStore( ( s ) => s.library.tokens?.css ?? '' );
	const area = useEditorStore( ( s ) =>
		widget || names.length !== 1
			? undefined
			: s.library.sections.find(
					( section ) => section.name === names[ 0 ]
				)?.category
	);
	const areaCss = ( area && AREA_CSS[ area ] ) || '';
	const [ html, setHtml ] = useState< string | null >( null );
	const [ height, setHeight ] = useState( 200 );
	const frame = useRef< HTMLIFrameElement >( null );
	const head = useRef< HTMLDivElement >( null );
	
	const headHeight = head.current?.offsetHeight ?? ( widget ? 72 : 0 );
	const maxHeight = widget
		? Math.max( 200, window.innerHeight - 96 - headHeight )
		: MAX_HEIGHT;

	useEffect( () => {
		let active = true;
		setHtml( null );
		setEmpty( false );
		( widget
			? renderWidget( widget.key, widget.node )
			: renderSections( key.split( ',' ) )
		)
			.then( ( result ) => {
				if ( ! active ) {
					return;
				}
				setHtml(
					
					result.emailDocument ??
						previewHtml(
							result,
							widget
								? tokensCss + WIDGET_PREVIEW_CSS
								: tokensCss + areaCss,
							cssUrl
						)
				);
			} )
			.catch( () => {
				if ( active ) {
					setHtml( '' );
					setEmpty( true );
				}
			} );
		return () => {
			active = false;
		};
	}, [ key, widget, tokensCss, areaCss, cssUrl ] );

	const onLoad = () => {
		const content =
			frame.current?.contentDocument?.querySelector( '.zz-page' );
		if ( content ) {
			setHeight( Math.min( content.scrollHeight * scale, maxHeight ) );
			
			
			const visibleText = (
				( content as HTMLElement ).innerText ?? ''
			).trim();
			const media = content.querySelector(
				'img, svg, iframe, video, input, select, textarea, .zz-spacer, .zz-divider, .zz-video'
			);
			setEmpty( !! widget && ! visibleText && ! media );
		}
	};

	
	const clampedTop = Math.max(
		60,
		Math.min( top, window.innerHeight - height - headHeight - 16 )
	);

	return (
		<div
			className={ `zz-preview${ widget ? ' zz-preview--widget' : '' }` }
			style={ { top: clampedTop, width: width * scale } }
			aria-hidden="true"
		>
			{ widget?.title && (
				<div className="zz-preview__head" ref={ head }>
					<strong className="zz-preview__title">
						{ widget.title }
					</strong>
					{ widget.description && (
						<span className="zz-preview__text">
							{ widget.description }
						</span>
					) }
				</div>
			) }
			{ html === null ? (
				<div className="zz-preview__loading">
					<Skeleton
						shape="panel"
						count={ 4 }
						label={ __( 'Preview…', 'blubiq' ) }
					/>
				</div>
			) : (
				<div
					className="zz-preview__viewport"
					style={ empty ? { height: 0 } : { height } }
				>
					<iframe
						ref={ frame }
						title={ __( 'Preview', 'blubiq' ) }
						srcDoc={ html }
						onLoad={ onLoad }
						tabIndex={ -1 }
						style={ {
							width,
							height: Math.ceil( maxHeight / scale ),
							transform: `scale(${ scale })`,
						} }
					/>
				</div>
			) }
		</div>
	);
}

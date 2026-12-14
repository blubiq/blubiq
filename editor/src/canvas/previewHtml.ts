



import type { RenderResult } from '../api/types';
import { editorConfig } from '../config';

 
export interface PreviewScripts {
	 
	fontsUrl?: string | null;
	 
	runtimeUrl?: string;
	 
	script?: string | null;
}

export function previewHtml(
	result: RenderResult,
	tokensCss: string,
	cssUrl: string,
	scripts: PreviewScripts = {}
): string {
	const componentsCss = Object.values( result.components )
		.map( ( c ) => c.css )
		.join( '\n' );
	const body = Object.values( result.html ).join( '' );
	
	const page = body.includes( 'data-zz-type="page"' )
		? body
		: `<div class="zz-page">${ body }</div>`;
	
	const fonts =
		scripts.fontsUrl ??
		( typeof window === 'undefined' ? null : editorConfig()?.fontsUrl );
	return (
		'<!doctype html><html><head>' +
		( fonts ? `<link rel="stylesheet" href="${ fonts }">` : '' ) +
		`<link rel="stylesheet" href="${ cssUrl }">` +
		`<style>body{margin:0}${ tokensCss }${ componentsCss }${ result.css }</style></head>` +
		`<body>${ page }${ scriptTags( scripts ) }</body></html>`
	);
}

function scriptTags( { runtimeUrl, script }: PreviewScripts ): string {
	if ( ! runtimeUrl ) {
		return '';
	}
	
	return (
		`<script src="${ runtimeUrl }"></script>` +
		( script
			? `<script>${ script.replace( /<\/script/gi, '<\\/script' ) }</script>`
			: '' )
	);
}

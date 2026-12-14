












import { editorConfig } from '../config';

 
const PATTERN = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

 
const NAME = /^[a-zA-Z0-9_]{1,64}$/;

 
export const PLACEHOLDER_HIGHLIGHT = 'zz-placeholder';

 
export const PLACEHOLDER_CSS = `::highlight(${ PLACEHOLDER_HIGHLIGHT }) { background-color: color-mix(in srgb, #a184ce 26%, transparent); color: inherit; }`;

 
const SKIP = new Set( [
	'SCRIPT',
	'STYLE',
	'TEXTAREA',
	'NOSCRIPT',
	'TEMPLATE',
] );

 
const SHOW_TEXT = 4;
const FILTER_ACCEPT = 1;
const FILTER_REJECT = 2;
const FILTER_SKIP = 3;

export interface PlaceholderMatch {
	start: number;
	end: number;
	key: string;
}

 
interface HighlightApi {
	registry: {
		set: ( name: string, value: unknown ) => void;
		delete: ( name: string ) => void;
	};
	create: ( ranges: Range[] ) => unknown;
}






export function placeholderMatches( text: string ): PlaceholderMatch[] {
	if ( ! text.includes( '{{' ) ) {
		return [];
	}
	return Array.from( text.matchAll( PATTERN ), ( match ) => {
		const start = match.index ?? 0;
		return { start, end: start + match[ 0 ].length, key: match[ 1 ] };
	} );
}







export function withValues(
	text: string,
	values: Record< string, string >
): string {
	if ( ! text.includes( '{{' ) ) {
		return text;
	}
	return text.replace( PATTERN, ( whole, key: string ) =>
		Object.prototype.hasOwnProperty.call( values, key )
			? values[ key ]
			: whole
	);
}






export function placeholderValues( list: unknown ): Record< string, string > {
	if ( ! list || typeof list !== 'object' || Array.isArray( list ) ) {
		return {};
	}
	const out: Record< string, string > = {};
	for ( const [ key, value ] of Object.entries( list ) ) {
		if ( NAME.test( key ) && typeof value === 'string' ) {
			out[ key ] = value;
		}
	}
	return out;
}






function textNodes( root: Node ): Text[] {
	if ( root.nodeType === 3 ) {
		const text = root as Text;
		const parent = text.parentElement;
		return text.data.includes( '{{' ) &&
			! ( parent && SKIP.has( parent.tagName ) )
			? [ text ]
			: [];
	}
	const doc = root.ownerDocument;
	if ( ! doc || root.nodeType !== 1 ) {
		return [];
	}
	const walker = doc.createTreeWalker( root, SHOW_TEXT, {
		acceptNode: ( node ) => {
			const parent = node.parentElement;
			if ( parent && SKIP.has( parent.tagName ) ) {
				return FILTER_REJECT;
			}
			return node.nodeValue?.includes( '{{' )
				? FILTER_ACCEPT
				: FILTER_SKIP;
		},
	} );
	const out: Text[] = [];
	while ( walker.nextNode() ) {
		out.push( walker.currentNode as Text );
	}
	return out;
}






function highlightApi( view: Window ): HighlightApi | null {
	const css = (
		view as unknown as {
			CSS?: { highlights?: HighlightApi[ 'registry' ] };
		}
	 ).CSS;
	const Highlight = (
		view as unknown as {
			Highlight?: new ( ...ranges: Range[] ) => unknown;
		}
	 ).Highlight;
	if ( ! css?.highlights || ! Highlight ) {
		return null;
	}
	return {
		registry: css.highlights,
		create: ( ranges ) => new Highlight( ...ranges ),
	};
}






function highlightPlaceholders( doc: Document ): () => void {
	const view = doc.defaultView;
	const api = view ? highlightApi( view ) : null;
	if ( ! view || ! api || ! doc.body ) {
		return () => {};
	}
	let timer = 0;
	const scan = () => {
		timer = 0;
		const ranges: Range[] = [];
		for ( const node of textNodes( doc.body ) ) {
			for ( const match of placeholderMatches( node.data ) ) {
				const range = doc.createRange();
				range.setStart( node, match.start );
				range.setEnd( node, match.end );
				ranges.push( range );
			}
		}
		if ( ranges.length ) {
			api.registry.set( PLACEHOLDER_HIGHLIGHT, api.create( ranges ) );
		} else {
			api.registry.delete( PLACEHOLDER_HIGHLIGHT );
		}
	};
	
	const schedule = () => {
		if ( ! timer ) {
			timer = view.setTimeout( scan, 120 );
		}
	};
	scan();
	const observer = new view.MutationObserver( schedule );
	observer.observe( doc.body, {
		childList: true,
		subtree: true,
		characterData: true,
	} );
	return () => {
		observer.disconnect();
		if ( timer ) {
			view.clearTimeout( timer );
		}
		api.registry.delete( PLACEHOLDER_HIGHLIGHT );
	};
}








export function fillPlaceholderValues(
	doc: Document,
	values: Record< string, string >
): () => void {
	const view = doc.defaultView;
	if ( ! view || ! doc.body || ! Object.keys( values ).length ) {
		return () => {};
	}
	const originals = new Map< Text, string >();
	const fill = ( root: Node ) => {
		for ( const node of textNodes( root ) ) {
			const next = withValues( node.data, values );
			if ( next !== node.data ) {
				if ( ! originals.has( node ) ) {
					originals.set( node, node.data );
				}
				node.data = next;
			}
		}
	};
	fill( doc.body );
	
	
	const observer = new view.MutationObserver( ( records ) => {
		for ( const record of records ) {
			record.addedNodes.forEach( fill );
		}
	} );
	observer.observe( doc.body, { childList: true, subtree: true } );
	return () => {
		observer.disconnect();
		originals.forEach( ( original, node ) => {
			
			if ( node.data === withValues( original, values ) ) {
				node.data = original;
			}
		} );
	};
}









export function watchPlaceholders(
	doc: Document,
	preview: boolean,
	highlight: boolean
): () => void {
	if ( preview ) {
		return fillPlaceholderValues(
			doc,
			placeholderValues( editorConfig()?.placeholderValues )
		);
	}
	return highlight ? highlightPlaceholders( doc ) : () => {};
}

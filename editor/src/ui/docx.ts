









import { cleanRichHtml } from './richTextHtml';
import {
	DEFAULT_IMAGE,
	imageAttrs,
	widthPercent,
	type ImageWrap,
	type TextImageSettings,
} from './textImage';
import { buildList } from './wordHtml';

 
export type DocxUpload = (
	file: File
) => Promise< { url: string; alt?: string } | null >;

const IMAGE_TYPES: Record< string, string > = {
	png: 'image/png',
	jpg: 'image/jpeg',
	jpeg: 'image/jpeg',
	gif: 'image/gif',
	webp: 'image/webp',
};



 
export async function unzipText(
	data: ArrayBuffer,
	names: string[]
): Promise< Record< string, string > > {
	const decoder = new TextDecoder( 'utf-8' );
	const raw = await unzipFiles( data, ( name ) => names.includes( name ) );
	return Object.fromEntries(
		Object.entries( raw ).map( ( [ name, bytes ] ) => [
			name,
			decoder.decode( bytes ),
		] )
	);
}







export async function unzipFiles(
	data: ArrayBuffer,
	want: ( name: string ) => boolean
): Promise< Record< string, Uint8Array > > {
	const view = new DataView( data );
	const bytes = new Uint8Array( data );
	
	let end = -1;
	for (
		let i = bytes.length - 22;
		i >= Math.max( 0, bytes.length - 65557 );
		i--
	) {
		if ( view.getUint32( i, true ) === 0x06054b50 ) {
			end = i;
			break;
		}
	}
	if ( end < 0 ) {
		throw new Error( 'zip' );
	}
	const count = view.getUint16( end + 10, true );
	let at = view.getUint32( end + 16, true );
	const decoder = new TextDecoder( 'utf-8' );
	const out: Record< string, Uint8Array > = {};
	for ( let n = 0; n < count; n++ ) {
		if ( view.getUint32( at, true ) !== 0x02014b50 ) {
			break;
		}
		const method = view.getUint16( at + 10, true );
		const size = view.getUint32( at + 20, true );
		const nameLength = view.getUint16( at + 28, true );
		const extra = view.getUint16( at + 30, true );
		const comment = view.getUint16( at + 32, true );
		const local = view.getUint32( at + 42, true );
		const name = decoder.decode(
			bytes.subarray( at + 46, at + 46 + nameLength )
		);
		at += 46 + nameLength + extra + comment;
		if ( ! want( name ) ) {
			continue;
		}
		const start =
			local +
			30 +
			view.getUint16( local + 26, true ) +
			view.getUint16( local + 28, true );
		const raw = bytes.slice( start, start + size );
		if ( method === 0 ) {
			out[ name ] = raw;
		} else if ( method === 8 ) {
			const stream = new Blob( [ raw ] )
				.stream()
				.pipeThrough( new DecompressionStream( 'deflate-raw' ) );
			out[ name ] = new Uint8Array(
				await new Response( stream ).arrayBuffer()
			);
		}
	}
	return out;
}



const escapeText = ( text: string ) =>
	text
		.replace( /&/g, '&amp;' )
		.replace( /</g, '&lt;' )
		.replace( />/g, '&gt;' );

 
const kids = ( el: Element, name?: string ) =>
	Array.from( el.children ).filter(
		( child ) => ! name || child.localName === name
	);
const kid = ( el: Element | undefined, name: string ) =>
	el ? kids( el, name )[ 0 ] : undefined;
const val = ( el: Element | undefined ) =>
	el?.getAttribute( 'w:val' ) ?? el?.getAttribute( 'val' ) ?? null;
 
const on = ( el: Element | undefined ) =>
	!! el && ! [ '0', 'false', 'none' ].includes( val( el ) ?? '' );

interface Context {
	links: Record< string, string >;
	 
	ordered: Record< string, Record< string, boolean > >;
	 
	styles: Record< string, string >;
	 
	media: Record< string, string >;
	 
	textWidth: number;
}

 
const EMU_PER_TWIP = 635;










function drawingImage( drawing: Element, ctx: Context ): string {
	const box = kid( drawing, 'inline' ) ?? kid( drawing, 'anchor' );
	const blip = box?.getElementsByTagNameNS( '*', 'blip' )[ 0 ];
	const rid =
		blip?.getAttribute( 'r:embed' ) ??
		blip?.getAttributeNS(
			'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
			'embed'
		);
	if ( ! box || ! rid || ! ctx.media[ rid ] ) {
		return '';
	}
	let wrap: ImageWrap = 'inline';
	if ( box.localName === 'anchor' ) {
		const align = (
			box.getElementsByTagNameNS( '*', 'positionH' )[ 0 ]?.textContent ??
			''
		).trim();
		const side = align === 'right' ? 'right' : 'left';
		if ( kid( box, 'wrapNone' ) ) {
			wrap = box.getAttribute( 'behindDoc' ) === '1' ? 'behind' : 'front';
		} else if ( kid( box, 'wrapTopAndBottom' ) ) {
			wrap = align === 'center' ? 'center' : side;
		} else {
			wrap = side === 'right' ? 'wrap-right' : 'wrap-left';
		}
	}
	const cx = Number( kid( box, 'extent' )?.getAttribute( 'cx' ) ?? 0 );
	const settings: TextImageSettings = {
		...DEFAULT_IMAGE,
		wrap,
		width:
			cx > 0 && ctx.textWidth > 0
				? widthPercent( cx, ctx.textWidth )
				: null,
		alt:
			kid( box, 'docPr' )?.getAttribute( 'descr' ) ??
			kid( box, 'docPr' )?.getAttribute( 'title' ) ??
			'',
	};
	const { className, style } = imageAttrs( settings );
	const quote = ( value: string ) => value.replace( /"/g, '&quot;' );
	return `<img src="zz-docx:${ quote( rid ) }" alt="${ quote(
		escapeText( settings.alt )
	) }"${ className ? ` class="${ className }"` : '' }${
		style ? ` style="${ style }"` : ''
	}>`;
}

 
function run( r: Element, ctx: Context ): string {
	let text = '';
	kids( r ).forEach( ( child ) => {
		switch ( child.localName ) {
			case 't':
				text += escapeText( child.textContent ?? '' );
				break;
			case 'tab':
				text += '\u2003';
				break;
			case 'br':
			case 'cr':
				text += '<br>';
				break;
			case 'noBreakHyphen':
				text += '\u2011';
				break;
			case 'drawing':
				text += drawingImage( child, ctx );
				break;
		}
	} );
	if ( ! text ) {
		return '';
	}
	const props = kid( r, 'rPr' );
	const style = ctx.styles[ val( kid( props, 'rStyle' ) ) ?? '' ] ?? '';
	const vertical = val( kid( props, 'vertAlign' ) );
	if ( vertical === 'superscript' ) {
		text = `<sup>${ text }</sup>`;
	} else if ( vertical === 'subscript' ) {
		text = `<sub>${ text }</sub>`;
	}
	if ( on( kid( props, 'u' ) ) && style !== 'hyperlink' ) {
		text = `<u>${ text }</u>`;
	}
	if ( on( kid( props, 'strike' ) ) || on( kid( props, 'dstrike' ) ) ) {
		text = `<s>${ text }</s>`;
	}
	if ( on( kid( props, 'i' ) ) || style === 'emphasis' ) {
		text = `<em>${ text }</em>`;
	}
	if ( on( kid( props, 'b' ) ) || style === 'strong' ) {
		text = `<strong>${ text }</strong>`;
	}
	return text;
}

const linkTag = ( href: string, inner: string ) =>
	/^(https?:|mailto:|tel:)/i.test( href ) && inner
		? `<a href="${ href.replace( /"/g, '&quot;' ) }">${ inner }</a>`
		: inner;

 
function runs( parent: Element, ctx: Context ): string {
	let out = '';
	
	let instr = '';
	let field: string | null = null;
	let fieldHtml = '';
	let inField = false;
	const push = ( html: string ) => {
		if ( field !== null ) {
			fieldHtml += html;
		} else if ( ! inField ) {
			out += html;
		}
	};
	kids( parent ).forEach( ( child ) => {
		switch ( child.localName ) {
			case 'r': {
				const char = kid( child, 'fldChar' );
				const type = char?.getAttribute( 'w:fldCharType' );
				if ( type === 'begin' ) {
					inField = true;
					instr = '';
					return;
				}
				if ( type === 'separate' ) {
					const url = /HYPERLINK\s+"([^"]+)"/.exec( instr )?.[ 1 ];
					field = url ?? '';
					fieldHtml = '';
					inField = false;
					return;
				}
				if ( type === 'end' ) {
					if ( field !== null ) {
						out += field ? linkTag( field, fieldHtml ) : fieldHtml;
					}
					field = null;
					inField = false;
					return;
				}
				const code = kid( child, 'instrText' );
				if ( code && inField ) {
					instr += code.textContent ?? '';
					return;
				}
				push( run( child, ctx ) );
				return;
			}
			case 'hyperlink': {
				const id = child.getAttribute( 'r:id' );
				const inner = runs( child, ctx );
				push(
					id && ctx.links[ id ]
						? linkTag( ctx.links[ id ], inner )
						: inner
				);
				return;
			}
			case 'fldSimple': {
				const url = /HYPERLINK\s+"([^"]+)"/.exec(
					child.getAttribute( 'w:instr' ) ?? ''
				)?.[ 1 ];
				const inner = runs( child, ctx );
				push( url ? linkTag( url, inner ) : inner );
				return;
			}
			case 'ins':
			case 'smartTag':
			case 'customXml':
				push( runs( child, ctx ) );
				return;
			case 'sdt':
				push( runs( kid( child, 'sdtContent' ) ?? child, ctx ) );
		}
	} );
	return out.replace( /<\/(strong|em|u|s|sup|sub)><\1>/g, '' );
}

interface Para {
	html: string;
	list?: { level: number; ordered: boolean };
}

function paragraph( p: Element, ctx: Context ): Para {
	const props = kid( p, 'pPr' );
	const html = runs( p, ctx ).trim();
	const num = kid( props, 'numPr' );
	const numId = val( kid( num, 'numId' ) );
	if ( numId && numId !== '0' && html ) {
		const level = val( kid( num, 'ilvl' ) ) ?? '0';
		return {
			html,
			list: {
				level: Number( level ) + 1,
				ordered: ctx.ordered[ numId ]?.[ level ] ?? false,
			},
		};
	}
	if (
		! /<img\b/.test( html ) &&
		! html.replace( /<[^>]+>|\s|\u00a0|\u2003/g, '' )
	) {
		
		return { html: '<p><br></p>' };
	}
	const style = ctx.styles[ val( kid( props, 'pStyle' ) ) ?? '' ] ?? '';
	const outline = val( kid( props, 'outlineLvl' ) );
	const heading = /^heading (\d)$/.exec( style )?.[ 1 ];
	let level = 0;
	if ( style === 'title' ) {
		level = 2;
	} else if ( style === 'subtitle' ) {
		level = 3;
	} else if ( heading ) {
		level = Number( heading ) + 1;
	} else if ( outline !== null ) {
		level = Number( outline ) + 2;
	}
	if ( level ) {
		const h = Math.min( 6, level );
		return { html: `<h${ h }>${ html }</h${ h }>` };
	}
	if ( /quote/.test( style ) ) {
		return { html: `<blockquote><p>${ html }</p></blockquote>` };
	}
	return { html: `<p>${ html }</p>` };
}

 
function blocks( parent: Element, ctx: Context ): Para[] {
	const out: Para[] = [];
	kids( parent ).forEach( ( child ) => {
		if ( child.localName === 'p' ) {
			out.push( paragraph( child, ctx ) );
		} else if ( child.localName === 'tbl' ) {
			kids( child, 'tr' ).forEach( ( tr ) => {
				const cells = kids( tr, 'tc' )
					.map( ( tc ) =>
						blocks( tc, ctx )
							.map( ( b ) =>
								b.html.replace(
									/<\/?(p|h\d|blockquote)>/g,
									' '
								)
							)
							.join( ' ' )
							.replace( /<br>/g, ' ' )
							.replace( /\s+/g, ' ' )
							.trim()
					)
					.filter( Boolean );
				if ( cells.length ) {
					out.push( { html: `<p>${ cells.join( ' · ' ) }</p>` } );
				}
			} );
		} else if ( child.localName === 'sdt' ) {
			out.push( ...blocks( kid( child, 'sdtContent' ) ?? child, ctx ) );
		}
	} );
	return out;
}

const parseXml = ( xml?: string ) =>
	xml ? new DOMParser().parseFromString( xml, 'application/xml' ) : null;








export async function docxToHtml(
	data: ArrayBuffer,
	inline = false,
	upload?: DocxUpload
): Promise< string > {
	const files = await unzipText( data, [
		'word/document.xml',
		'word/_rels/document.xml.rels',
		'word/numbering.xml',
		'word/styles.xml',
	] );
	const doc = parseXml( files[ 'word/document.xml' ] );
	const body = doc?.getElementsByTagNameNS( '*', 'body' )[ 0 ];
	if ( ! body ) {
		throw new Error( 'docx' );
	}
	const ctx: Context = {
		links: {},
		ordered: {},
		styles: {},
		media: {},
		textWidth: pageTextWidth( body ),
	};
	const rels = parseXml( files[ 'word/_rels/document.xml.rels' ] );
	Array.from(
		rels?.getElementsByTagNameNS( '*', 'Relationship' ) ?? []
	).forEach( ( rel ) => {
		const type = rel.getAttribute( 'Type' ) ?? '';
		const target = rel.getAttribute( 'Target' ) ?? '';
		if ( /hyperlink$/.test( type ) ) {
			ctx.links[ rel.getAttribute( 'Id' ) ?? '' ] = target;
		} else if (
			upload &&
			! inline &&
			/image$/.test( type ) &&
			rel.getAttribute( 'TargetMode' ) !== 'External'
		) {
			ctx.media[ rel.getAttribute( 'Id' ) ?? '' ] = target.startsWith(
				'/'
			)
				? target.slice( 1 )
				: `word/${ target }`;
		}
	} );
	const numbering = parseXml( files[ 'word/numbering.xml' ] );
	if ( numbering ) {
		const abstract: Record< string, Record< string, boolean > > = {};
		Array.from(
			numbering.getElementsByTagNameNS( '*', 'abstractNum' )
		).forEach( ( el ) => {
			const levels: Record< string, boolean > = {};
			kids( el, 'lvl' ).forEach( ( lvl ) => {
				const format = val( kid( lvl, 'numFmt' ) ) ?? 'bullet';
				levels[ lvl.getAttribute( 'w:ilvl' ) ?? '0' ] = ! [
					'bullet',
					'none',
				].includes( format );
			} );
			abstract[ el.getAttribute( 'w:abstractNumId' ) ?? '' ] = levels;
		} );
		Array.from( numbering.getElementsByTagNameNS( '*', 'num' ) ).forEach(
			( el ) => {
				ctx.ordered[ el.getAttribute( 'w:numId' ) ?? '' ] =
					abstract[ val( kid( el, 'abstractNumId' ) ) ?? '' ] ?? {};
			}
		);
	}
	const styles = parseXml( files[ 'word/styles.xml' ] );
	Array.from( styles?.getElementsByTagNameNS( '*', 'style' ) ?? [] ).forEach(
		( el ) => {
			ctx.styles[ el.getAttribute( 'w:styleId' ) ?? '' ] = (
				val( kid( el, 'name' ) ) ?? ''
			).toLowerCase();
		}
	);

	let html = '';
	let list: { level: number; ordered: boolean; html: string }[] = [];
	blocks( body, ctx ).forEach( ( block ) => {
		if ( block.list ) {
			list.push( { ...block.list, html: block.html } );
			return;
		}
		if ( list.length ) {
			html += buildList( list );
			list = [];
		}
		html += block.html;
	} );
	html += list.length ? buildList( list ) : '';
	html = html
		.replace( /^(<p><br><\/p>)+/, '' )
		.replace( /(<p><br><\/p>)+$/, '' );
	if ( inline ) {
		html = html.replace( /<p><br><\/p>|<br>/g, ' ' );
	}
	if ( upload && /zz-docx:/.test( html ) ) {
		html = await uploadImages( data, html, ctx, upload );
	}
	const clean = new DOMParser().parseFromString( html, 'text/html' ).body;
	const result = cleanRichHtml( clean, ! inline );
	return inline ? result.replace( /\s+/g, ' ' ).trim() : result;
}







function pageTextWidth( body: Element ): number {
	const section = kid( body, 'sectPr' );
	const size = Number(
		kid( section, 'pgSz' )?.getAttribute( 'w:w' ) ?? 11906
	);
	const margin = kid( section, 'pgMar' );
	const left = Number( margin?.getAttribute( 'w:left' ) ?? 1134 );
	const right = Number( margin?.getAttribute( 'w:right' ) ?? 1134 );
	const twips = size - left - right;
	return ( twips > 0 ? twips : 9638 ) * EMU_PER_TWIP;
}










async function uploadImages(
	data: ArrayBuffer,
	html: string,
	ctx: Context,
	upload: DocxUpload
): Promise< string > {
	const used = Array.from(
		new Set(
			Array.from( html.matchAll( /zz-docx:([^"]+)"/g ), ( m ) => m[ 1 ] )
		)
	);
	const names = new Set( used.map( ( rid ) => ctx.media[ rid ] ) );
	const files = await unzipFiles( data, ( name ) => names.has( name ) );
	const urls: Record< string, string > = {};
	for ( const rid of used ) {
		const name = ctx.media[ rid ];
		const ext = ( name.split( '.' ).pop() ?? '' ).toLowerCase();
		const bytes = files[ name ];
		if ( ! bytes || ! IMAGE_TYPES[ ext ] ) {
			continue;
		}
		try {
			const saved = await upload(
				new File(
					[ bytes as unknown as BlobPart ],
					name.split( '/' ).pop() ?? `image.${ ext }`,
					{
						type: IMAGE_TYPES[ ext ],
					}
				)
			);
			if ( saved?.url ) {
				urls[ rid ] = saved.url;
			}
		} catch {
			
		}
	}
	return html.replace(
		/<img src="zz-docx:([^"]+)"[^>]*>/g,
		( tag, rid: string ) =>
			urls[ rid ]
				? tag.replace(
						`zz-docx:${ rid }`,
						urls[ rid ].replace( /"/g, '&quot;' )
					)
				: ''
	);
}

 
export const isDocx = ( file: File ) =>
	/\.docx$/i.test( file.name ) ||
	file.type ===
		'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

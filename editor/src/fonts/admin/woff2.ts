









/* eslint-disable no-bitwise -- Il formato dei font si legge a bit (flag, UIntBase128, fsSelection). */

 
export interface FontMeta {
	family: string;
	weight: number | null;
	weightMax: number | null;
	style: 'normal' | 'italic' | null;
}

 
const KNOWN_TAGS = [
	'cmap',
	'head',
	'hhea',
	'hmtx',
	'maxp',
	'name',
	'OS/2',
	'post',
	'cvt ',
	'fpgm',
	'glyf',
	'loca',
	'prep',
	'CFF ',
	'VORG',
	'EBDT',
	'EBLC',
	'gasp',
	'hdmx',
	'kern',
	'LTSH',
	'PCLT',
	'VDMX',
	'vhea',
	'vmtx',
	'BASE',
	'GDEF',
	'GPOS',
	'GSUB',
	'EBSC',
	'JSTF',
	'MATH',
	'CBDT',
	'CBLC',
	'COLR',
	'CPAL',
	'SVG ',
	'sbix',
	'acnt',
	'avar',
	'bdat',
	'bloc',
	'bsln',
	'cvar',
	'fdsc',
	'feat',
	'fmtx',
	'fvar',
	'gvar',
	'hsty',
	'just',
	'lcar',
	'mort',
	'morx',
	'opbd',
	'prop',
	'trak',
	'Zapf',
	'Silf',
	'Glat',
	'Gloc',
	'Feat',
	'Sill',
];

 
const STYLE_TAIL =
	/(?:\s+(?:(?:extra|ultra|semi|demi)\s?)?(?:black|light|bold)|\s+(?:hairline|thin|regular|medium|normal|heavy|roman|book|italic|oblique|variable|vf))+$/i;

 
const NEEDED = [ 'OS/2', 'name', 'fvar', 'head' ];

 
const MAX_SFNT = 64 * 1024 * 1024;

type Decompress = ( buffer: Uint8Array, outputSize?: number ) => Uint8Array;

let decoder: Promise< Decompress > | null = null;

 
const loadDecoder = () =>
	( decoder ??= import(
		  'brotli/decompress'
	).then( ( module ) => module.default ) );







export function normalizeWeight( weight: number ): number {
	const value = weight > 0 && weight < 10 ? weight * 100 : weight;
	return Math.min( 900, Math.max( 100, Math.round( value / 100 ) * 100 ) );
}








function base128( bytes: Uint8Array, at: { pos: number } ): number | null {
	let value = 0;
	for ( let i = 0; i < 5; i++ ) {
		if ( at.pos >= bytes.length ) {
			return null;
		}
		const byte = bytes[ at.pos++ ];
		
		if ( ( i === 0 && byte === 0x80 ) || value & 0xfe000000 ) {
			return null;
		}
		value = ( value << 7 ) | ( byte & 0x7f );
		if ( ! ( byte & 0x80 ) ) {
			return value >>> 0;
		}
	}
	return null;
}







export function woff2Tables(
	bytes: Uint8Array,
	decompress: Decompress
): Record< string, DataView > | null {
	const ascii = ( from: number, length: number ) =>
		String.fromCharCode( ...bytes.subarray( from, from + length ) );
	
	if (
		bytes.length < 48 ||
		ascii( 0, 4 ) !== 'wOF2' ||
		ascii( 4, 4 ) === 'ttcf'
	) {
		return null;
	}
	const view = new DataView( bytes.buffer, bytes.byteOffset, bytes.length );
	const count = view.getUint16( 12 );
	const at = { pos: 48 };
	const entries: Array< [ string, number ] > = [];
	for ( let i = 0; i < count && i < 200; i++ ) {
		if ( at.pos >= bytes.length ) {
			return null;
		}
		const flags = bytes[ at.pos++ ];
		const index = flags & 0x3f;
		let tag = KNOWN_TAGS[ index ] ?? '????';
		if ( index === 63 ) {
			tag = ascii( at.pos, 4 );
			at.pos += 4;
		}
		let length = base128( bytes, at );
		const version = ( flags >> 6 ) & 0x03;
		
		const transformed =
			tag === 'glyf' || tag === 'loca' ? version !== 3 : version !== 0;
		if ( transformed ) {
			length = base128( bytes, at );
		}
		if ( length === null ) {
			return null;
		}
		entries.push( [ tag, length ] );
	}
	const total = entries.reduce( ( sum, [ , length ] ) => sum + length, 0 );
	if ( total <= 0 || total > MAX_SFNT ) {
		return null;
	}
	const compressed = view.getUint32( 20 );
	
	const data = decompress(
		bytes.subarray( at.pos, at.pos + compressed ),
		total
	);
	const tables: Record< string, DataView > = {};
	let offset = 0;
	for ( const [ tag, length ] of entries ) {
		if ( NEEDED.includes( tag ) && offset + length <= data.length ) {
			tables[ tag ] = new DataView(
				data.buffer,
				data.byteOffset + offset,
				length
			);
		}
		offset += length;
	}
	return tables;
}







function nameText( raw: Uint8Array, platform: number ): string {
	try {
		return new TextDecoder(
			platform === 1 ? 'macintosh' : 'utf-16be'
		).decode( raw );
	} catch {
		
		return new TextDecoder( 'latin1' ).decode( raw );
	}
}







export function familyName( table: DataView ): string {
	if ( table.byteLength < 6 ) {
		return '';
	}
	const count = table.getUint16( 2 );
	const strings = table.getUint16( 4 );
	let best: [ number, string ] | null = null;
	for ( let i = 0; i < count && i < 500; i++ ) {
		const record = 6 + 12 * i;
		if ( table.byteLength < record + 12 ) {
			break;
		}
		const platform = table.getUint16( record );
		const encoding = table.getUint16( record + 2 );
		const language = table.getUint16( record + 4 );
		const id = table.getUint16( record + 6 );
		const length = table.getUint16( record + 8 );
		const start = strings + table.getUint16( record + 10 );
		if (
			( id !== 16 && id !== 1 ) ||
			start + length > table.byteLength ||
			( platform === 1 && encoding !== 0 ) ||
			( platform !== 0 && platform !== 1 && platform !== 3 )
		) {
			continue;
		}
		const raw = new Uint8Array(
			table.buffer,
			table.byteOffset + start,
			length
		);
		const text = nameText( raw, platform ).trim();
		const english =
			language === 0x409 || ( platform === 1 && language === 0 );
		const score =
			( id === 16 ? 10 : 0 ) +
			( english ? 2 : 0 ) +
			( platform === 3 ? 1 : 0 );
		if ( text && ( ! best || score > best[ 0 ] ) ) {
			best = [ score, text ];
		}
	}
	if ( ! best ) {
		return '';
	}
	
	
	const name =
		best[ 0 ] >= 10 ? best[ 1 ] : best[ 1 ].replace( STYLE_TAIL, '' );
	return cleanFamily( name.trim() ? name : best[ 1 ] );
}






export function cleanFamily( family: string ): string {
	return family
		.replace( /["'\\;{}<>]/g, '' )
		.replace( /\s+/g, ' ' )
		.trim()
		.slice( 0, 60 );
}






function weightAxis( table: DataView ): [ number, number ] | null {
	if ( table.byteLength < 16 ) {
		return null;
	}
	const offset = table.getUint16( 4 );
	const count = table.getUint16( 8 );
	const size = table.getUint16( 10 );
	const fixed = ( at: number ) => table.getInt32( at ) / 65536;
	for ( let i = 0; i < count && i < 64; i++ ) {
		const axis = offset + size * i;
		if ( table.byteLength < axis + 16 ) {
			break;
		}
		const tag = String.fromCharCode(
			table.getUint8( axis ),
			table.getUint8( axis + 1 ),
			table.getUint8( axis + 2 ),
			table.getUint8( axis + 3 )
		);
		if ( tag === 'wght' ) {
			const min = Math.round( fixed( axis + 4 ) );
			const max = Math.round( fixed( axis + 12 ) );
			if ( min >= 1 && max <= 1000 && min < max ) {
				return [ min, max ];
			}
		}
	}
	return null;
}






export function metaFromTables( tables: Record< string, DataView > ): FontMeta {
	const meta: FontMeta = {
		family: tables.name ? familyName( tables.name ) : '',
		weight: null,
		weightMax: null,
		style: null,
	};
	const os2 = tables[ 'OS/2' ];
	if ( os2 && os2.byteLength >= 64 ) {
		meta.weight = normalizeWeight( os2.getUint16( 4 ) );
		
		meta.style = os2.getUint16( 62 ) & 0x0201 ? 'italic' : 'normal';
	} else if ( tables.head && tables.head.byteLength >= 46 ) {
		meta.style = tables.head.getUint16( 44 ) & 0x02 ? 'italic' : 'normal';
	}
	const range = tables.fvar ? weightAxis( tables.fvar ) : null;
	if ( range ) {
		[ meta.weight, meta.weightMax ] = range;
	}
	return meta;
}







export async function readWoff2( url: string ): Promise< FontMeta | null > {
	try {
		const response = await fetch( url, { credentials: 'same-origin' } );
		if ( ! response.ok ) {
			return null;
		}
		const bytes = new Uint8Array( await response.arrayBuffer() );
		const tables = woff2Tables( bytes, await loadDecoder() );
		if ( ! tables ) {
			return null;
		}
		const meta = metaFromTables( tables );
		return meta.family || meta.weight !== null ? meta : null;
	} catch {
		return null;
	}
}

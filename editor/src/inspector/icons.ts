






import { __, _n, sprintf } from '../i18n';
import synonyms from '../../../library/icons/synonyms.json';
import { area } from '../api/current';
import { editorConfig } from '../config';

 
const iconsApi = area( 'icons' );

 
export const ICON_PATTERN = /^[a-z0-9-]+:[a-z0-9-]+$/;

 
export const FA_SETS = {
	'fa-solid': 'solid',
	'fa-regular': 'regular',
	'fa-brands': 'brands',
} as const;
export type FaSet = keyof typeof FA_SETS;
export type FaStyle = ( typeof FA_SETS )[ FaSet ];

 
export const ICON_SETS = [ 'lucide', ...Object.keys( FA_SETS ), 'custom' ];

export const isFaSet = ( set: string ): set is FaSet => set in FA_SETS;

 
export const isUploadedSet = ( set: string ): boolean =>
	/^ic-[a-z0-9-]+$/.test( set );

 
export const isFaProSet = ( set: string ): boolean =>
	/^fapro-[a-z0-9-]+$/.test( set );

 
export const isIconifySet = ( set: string ): boolean =>
	/^ify-[a-z0-9]+(?:-[a-z0-9]+)*$/.test( set );

 
export const isRemoteSet = ( set: string ): boolean =>
	isUploadedSet( set ) || isFaProSet( set ) || isIconifySet( set );

 
export type IconSetSource =
	'icomoon' | 'fontello' | 'fontastic' | 'iconify' | 'svgfont' | 'svg';

 
export interface IconSetSummary {
	id: string;
	 
	prefix: string;
	 
	name: string;
	source: IconSetSource;
	count: number;
	 
	color: boolean;
	created: number;
	updated: number;
}

 
export interface SetIcon {
	code: string;
	name: string;
	svg: string;
	tags: string[];
}

export interface IconSetPreview extends IconSetSummary {
	 
	preview: SetIcon[];
}

export interface IconSetDetail extends IconSetSummary {
	icons: SetIcon[];
}

 
export interface SvgUploadState {
	 
	enabled: boolean;
	 
	allowed: boolean;
	 
	settingsUrl: string;
}

 
export interface FaProResponse {
	enabled: boolean;
	styles: { key: string; label: string }[];
	icons: {
		code: string;
		name: string;
		label: string;
		style: string;
		svg: string;
	}[];
	error?: string;
}

 
export interface IconifyCollection {
	 
	key: string;
	label: string;
	total: number;
	license: string;
	url: string;
	author: string;
	 
	attribution: boolean;
}

 
export interface IconifyResponse {
	enabled: boolean;
	collections: IconifyCollection[];
	icons: {
		code: string;
		name: string;
		label: string;
		collection: string;
		svg: string;
	}[];
	error?: string;
}

 
export type IconNodes = [ string, Record< string, string > ][];

export interface LucideCatalog {
	nodes: Record< string, IconNodes >;
	tags: Record< string, string[] >;
}

 
export type FaIcon = [ number, string ];

export interface FontAwesomeCatalog {
	icons: Record< FaStyle, Record< string, FaIcon > >;
	tags: Record< string, string[] >;
	 
	aliases: Record< string, string >;
}

export interface CustomIcon {
	 
	name: string;
	title: string;
	 
	svg: string;
}






const SYNONYMS: Record< string, string[] > = synonyms;

 
export const normalize = ( text: string ): string =>
	text.toLowerCase().normalize( 'NFD' ).replace( /[̀-ͯ]/g, '' ).trim();






export function searchIcons(
	names: string[],
	tags: Record< string, string[] >,
	query: string
): string[] {
	const words = normalize( query.replace( /^[a-z0-9-]+:/i, '' ) )
		.split( /\s+/ )
		.filter( Boolean );
	if ( ! words.length ) {
		return names;
	}
	const choices = words.map( ( word ) => [
		word,
		...( SYNONYMS[ word ] ?? [] ),
	] );
	const whole = words.join( '-' );
	const scored: [ string, number ][] = [];
	for ( const name of names ) {
		const keywords = tags[ name ] ?? [];
		const found = choices.every( ( options ) =>
			options.some(
				( option ) =>
					name.includes( option ) ||
					keywords.some( ( keyword ) => keyword.includes( option ) )
			)
		);
		if ( ! found ) {
			continue;
		}
		let score = 3;
		if ( name === whole ) {
			score = 0;
		} else if (
			choices[ 0 ].some( ( option ) => name.startsWith( option ) )
		) {
			score = 1;
		} else if (
			choices.every( ( options ) =>
				options.some( ( option ) => name.includes( option ) )
			)
		) {
			score = 2;
		}
		scored.push( [ name, score ] );
	}
	
	return scored
		.sort( ( a, b ) => a[ 1 ] - b[ 1 ] )
		.map( ( [ name ] ) => name );
}

 
export function iconCodeError( value: string ): 'format' | 'set' | null {
	if ( ! value ) {
		return null;
	}
	if ( ! ICON_PATTERN.test( value ) ) {
		return 'format';
	}
	const set = value.split( ':' )[ 0 ];
	return ICON_SETS.includes( set ) || isRemoteSet( set ) ? null : 'set';
}

 
export function faIcon(
	catalog: Pick< FontAwesomeCatalog, 'icons' | 'aliases' >,
	set: FaSet,
	id: string
): FaIcon | undefined {
	const icons = catalog.icons[ FA_SETS[ set ] ];
	return icons[ id ] ?? icons[ catalog.aliases[ id ] ?? '' ];
}







export function iconExists(
	value: string,
	lucide: Pick< LucideCatalog, 'nodes' > | null,
	custom: Pick< CustomIcon, 'name' >[] | null,
	fontAwesome: Pick< FontAwesomeCatalog, 'icons' | 'aliases' > | null = null,
	remote: string | null | undefined = undefined
): boolean | undefined {
	if ( isRemoteSet( value.split( ':' )[ 0 ] ) ) {
		return typeof remote === 'string' ? remote !== '' : undefined;
	}
	const [ set, id ] = value.split( ':' );
	if ( set === 'lucide' ) {
		return lucide ? id in lucide.nodes : undefined;
	}
	if ( isFaSet( set ) ) {
		return fontAwesome ? !! faIcon( fontAwesome, set, id ) : undefined;
	}
	if ( set === 'custom' ) {
		return custom
			? custom.some( ( icon ) => icon.name === value )
			: undefined;
	}
	return false;
}

 
function iconFile< T >( file: string ): Promise< T > {
	const base = editorConfig()?.libraryUrl;
	if ( ! base ) {
		return Promise.reject( new Error( 'libraryUrl mancante' ) );
	}
	return fetch( `${ base }icons/${ file }` ).then( ( response ) => {
		if ( ! response.ok ) {
			throw new Error( `${ file }: ${ response.status }` );
		}
		return response.json() as Promise< T >;
	} );
}

let lucide: Promise< LucideCatalog > | null = null;

 
export function loadLucide(): Promise< LucideCatalog > {
	if ( ! lucide ) {
		lucide = Promise.all( [
			iconFile< Record< string, IconNodes > >( 'lucide.json' ),
			iconFile< Record< string, string[] > >( 'lucide-tags.json' ),
		] )
			.then( ( [ nodes, tags ] ) => ( { nodes, tags } ) )
			.catch( ( error ) => {
				lucide = null;
				throw error;
			} );
	}
	return lucide;
}

let fontAwesome: Promise< FontAwesomeCatalog > | null = null;





export function loadFontAwesome(): Promise< FontAwesomeCatalog > {
	if ( ! fontAwesome ) {
		const styles = Object.values( FA_SETS );
		fontAwesome = Promise.all( [
			Promise.all(
				styles.map( ( style ) =>
					iconFile< Record< string, FaIcon > >(
						`fontawesome-${ style }.json`
					)
				)
			),
			iconFile< Record< string, string[] > >( 'fontawesome-tags.json' ),
			iconFile< Record< string, string > >( 'fontawesome-aliases.json' ),
		] )
			.then( ( [ lists, tags, aliases ] ) => ( {
				icons: Object.fromEntries(
					styles.map( ( style, i ) => [ style, lists[ i ] ] )
				) as FontAwesomeCatalog[ 'icons' ],
				tags,
				aliases,
			} ) )
			.catch( ( error ) => {
				fontAwesome = null;
				throw error;
			} );
	}
	return fontAwesome;
}

export const listCustomIcons = () => iconsApi.listCustom();

export const addCustomIcon = ( data: {
	title: string;
	svg: string;
	currentColor: boolean;
} ) => iconsApi.addCustom( data );

export const deleteCustomIcon = ( name: string ) =>
	iconsApi.deleteCustom( name );

 
export interface IconUsage {
	total: number;
	 
	items: { id: number; title: string; type: string }[];
	 
	site: boolean;
}








export const iconUsage = ( of: { set?: string; code?: string } ) =>
	iconsApi.usage( of );







export function usageText( usage: IconUsage, set = false ): string {
	const parts: string[] = [];
	if ( usage.total > 0 ) {
		const titles = usage.items.map( ( item ) => `«${ item.title }»` );
		const more = usage.total - usage.items.length;
		if ( more > 0 ) {
			titles.push(
				sprintf(
					/* translators: %d: Other items not listed. */
					_n( '%d other', '%d others', more, 'blubiq' ),
					more
				)
			);
		}
		parts.push(
			sprintf(
				/* translators: 1: Number of pages, 2: Titles. */
				_n(
					'on %1$d page (%2$s)',
					'on %1$d pages (%2$s)',
					usage.total,
					'blubiq'
				),
				usage.total,
				titles.join( ', ' )
			)
		);
	}
	if ( usage.site ) {
		parts.push( __( 'in the site settings', 'blubiq' ) );
	}
	if ( ! parts.length ) {
		return set
			? __( 'Its icons aren’t used on any page.', 'blubiq' )
			: __( 'It isn’t used on any page.', 'blubiq' );
	}
	const where = parts.join( ` ${ __( 'and', 'blubiq' ) } ` );
	return set
		? sprintf(
				/* translators: %s: Where, e.g. "in 2 pages ("Home", "Contact")". */
				__(
					'Its icons are used %s: they will no longer appear there.',
					'blubiq'
				),
				where
			)
		: sprintf(
				/* translators: %s: Where, e.g. "in 2 pages ("Home", "Contact")". */
				__( 'It’s used %s: it will no longer appear there.', 'blubiq' ),
				where
			);
}

 
export const listIconSets = () => iconsApi.listSets();

const setCache = new Map< string, Promise< IconSetDetail > >();

 
export function loadIconSet( id: string ): Promise< IconSetDetail > {
	let promise = setCache.get( id );
	if ( ! promise ) {
		promise = Promise.resolve()
			.then( () => iconsApi.getSet( id ) )
			.catch( ( error ) => {
				setCache.delete( id );
				throw error;
			} );
		setCache.set( id, promise );
	}
	return promise;
}

 
const remoteCache = new Map< string, string >();








export async function remoteSvgs(
	codes: string[]
): Promise< Record< string, string > > {
	const missing = codes.filter(
		( code ) =>
			! remoteCache.has( code ) && isRemoteSet( code.split( ':' )[ 0 ] )
	);
	const groups: [ 'sets' | 'fontawesomePro' | 'iconify', string[] ][] = [
		[
			'sets',
			missing.filter( ( code ) =>
				isUploadedSet( code.split( ':' )[ 0 ] )
			),
		],
		[
			'fontawesomePro',
			missing.filter( ( code ) => isFaProSet( code.split( ':' )[ 0 ] ) ),
		],
		[
			'iconify',
			missing.filter( ( code ) =>
				isIconifySet( code.split( ':' )[ 0 ] )
			),
		],
	];
	await Promise.all(
		groups
			.filter( ( [ , list ] ) => list.length > 0 )
			.map( ( [ source, list ] ) =>
				Promise.resolve()
					.then( () => iconsApi.svgs( source, list ) )
					.then( ( response ) =>
						list.forEach( ( code ) => {
							const svg = response.icons?.[ code ];
							
							
							if ( typeof svg === 'string' ) {
								remoteCache.set( code, svg );
							} else if (
								isUploadedSet( code.split( ':' )[ 0 ] )
							) {
								remoteCache.set( code, '' );
							}
						} )
					)
					.catch( () => {} )
			)
	);
	const out: Record< string, string > = {};
	codes.forEach( ( code ) => {
		const svg = remoteCache.get( code );
		if ( svg !== undefined ) {
			out[ code ] = svg;
		}
	} );
	return out;
}

 
export function forgetIconSet( id: string ): void {
	setCache.delete( id );
	Array.from( remoteCache.keys() )
		.filter( ( code ) => code.startsWith( `ic-${ id }:` ) )
		.forEach( ( code ) => remoteCache.delete( code ) );
}








export function searchSetIcons( icons: SetIcon[], query: string ): SetIcon[] {
	if ( ! query.trim() ) {
		return icons;
	}
	const byName = new Map( icons.map( ( icon ) => [ icon.name, icon ] ) );
	return searchIcons(
		icons.map( ( icon ) => icon.name ),
		Object.fromEntries( icons.map( ( icon ) => [ icon.name, icon.tags ] ) ),
		query
	)
		.map( ( name ) => byName.get( name ) )
		.filter( ( icon ): icon is SetIcon => !! icon );
}









export const searchFontAwesomePro = (
	search: string,
	style: string,
	signal?: AbortSignal
) => iconsApi.searchFontAwesomePro( search, style, signal );









export const searchIconify = (
	search: string,
	collection: string,
	signal?: AbortSignal
) => iconsApi.searchIconify( search, collection, signal );

 
export const titleFromFile = ( file: string ): string =>
	file
		.replace( /\.svg$/i, '' )
		.replace( /[-_]+/g, ' ' )
		.trim();

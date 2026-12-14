




import { __ } from '../i18n';
import {
	type FontCategory,
	fromRow,
	type GoogleFont,
	type GoogleFontRow,
} from '../../../library/lib/googleFonts';
import { area } from '../api/current';
import { editorConfig, type EditorConfig } from '../config';

export type { FontCategory, GoogleFont };

export type FontSource = 'local' | 'google' | 'system' | 'custom';

 
export interface FontChoice {
	family: string;
	category: FontCategory;
	source: FontSource;
	 
	label?: string;
}





export interface CustomFont {
	family: string;
	label: string;
	category: FontCategory;
	origin: 'upload' | 'adobe';
	weights: number[];
	italic: boolean;
}






const onboarding = () =>
	(
		window as unknown as {
			blubiqOnboarding?: {
				customFonts?: CustomFont[];
				libraryUrl?: string;
			};
		}
	 ).blubiqOnboarding;

 
export function customFonts(): FontChoice[] {
	const list: CustomFont[] =
		editorConfig()?.customFonts ?? onboarding()?.customFonts ?? [];
	return list.map( ( font ) => ( {
		family: font.family,
		label: font.label,
		category: font.category,
		source: 'custom',
	} ) );
}








export function fontLabel( family: string, source?: string ): string {
	if ( source !== 'custom' ) {
		return family;
	}
	return (
		customFonts().find( ( font ) => font.family === family )?.label ??
		family
	);
}

 
export const SYSTEM_FONTS: FontChoice[] = [
	{ family: 'system-ui', category: 'sans-serif', source: 'system' },
	{ family: 'Arial', category: 'sans-serif', source: 'system' },
	{ family: 'Helvetica', category: 'sans-serif', source: 'system' },
	{ family: 'Georgia', category: 'serif', source: 'system' },
	{ family: 'Times New Roman', category: 'serif', source: 'system' },
	{ family: 'ui-monospace', category: 'monospace', source: 'system' },
];

export const categoryLabel = ( category: FontCategory ): string =>
	( {
		'sans-serif': __( 'Sans serif', 'blubiq' ),
		serif: __( 'Serif', 'blubiq' ),
		display: __( 'Display', 'blubiq' ),
		handwriting: __( 'Handwriting', 'blubiq' ),
		monospace: __( 'Monospace', 'blubiq' ),
	} )[ category ];

const GENERIC: Record< FontCategory, string > = {
	'sans-serif': 'sans-serif',
	serif: 'serif',
	display: 'sans-serif',
	handwriting: 'cursive',
	monospace: 'monospace',
};






export function fallbackFor( category: FontCategory, current = '' ): string {
	const generic = GENERIC[ category ];
	if (
		current
			.split( ',' )
			.map( ( part ) => part.trim() )
			.pop() === generic
	) {
		return current;
	}
	return {
		'sans-serif': 'system-ui, sans-serif',
		serif: 'Georgia, serif',
		display: 'system-ui, sans-serif',
		handwriting: 'cursive',
		monospace: 'ui-monospace, monospace',
	}[ category ];
}






export function fallbackStacks(): { value: string; label: string }[] {
	return [
		
		{
			value: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
			
			label: __( 'Device font, sans-serif (recommended)', 'blubiq' ),
		},
		{
			value: 'system-ui, sans-serif',
			label: __( 'Device font (system-ui)', 'blubiq' ),
		},
		{ value: 'Helvetica, Arial, sans-serif', label: 'Helvetica, Arial' },
		{ value: 'Verdana, Geneva, sans-serif', label: 'Verdana' },
		{ value: 'Tahoma, Geneva, sans-serif', label: 'Tahoma' },
		{
			value: '"Trebuchet MS", Helvetica, sans-serif',
			label: 'Trebuchet MS',
		},
		{
			value: 'Georgia, serif',
			label: __( 'Georgia (serif)', 'blubiq' ),
		},
		{
			value: '"Times New Roman", Times, serif',
			label: __( 'Times New Roman (serif)', 'blubiq' ),
		},
		{
			value: 'ui-monospace, monospace',
			label: __( 'Device monospace', 'blubiq' ),
		},
		{ value: '"Courier New", Courier, monospace', label: 'Courier New' },
		{ value: 'cursive', label: __( 'Calligraphic (cursive)', 'blubiq' ) },
	];
}

const normalize = ( text: string ) =>
	text.toLowerCase().replace( /\s+/g, ' ' ).trim();





export function searchFonts< T extends { family: string; category: string } >(
	fonts: T[],
	query: string,
	category: FontCategory | ''
): T[] {
	const text = normalize( query );
	const inCategory = category
		? fonts.filter( ( font ) => font.category === category )
		: fonts;
	if ( ! text ) {
		return inCategory;
	}
	const starts: T[] = [];
	const contains: T[] = [];
	for ( const font of inCategory ) {
		
		const name = normalize(
			`${ ( font as { label?: string } ).label ?? '' } ${ font.family }`
		);
		if ( name.startsWith( text ) ) {
			starts.push( font );
		} else if ( name.includes( text ) ) {
			contains.push( font );
		}
	}
	return [ ...starts, ...contains ];
}

let catalog: Promise< GoogleFont[] > | null = null;

 
export function loadGoogleFonts(): Promise< GoogleFont[] > {
	
	const base = editorConfig()?.libraryUrl ?? onboarding()?.libraryUrl;
	if ( ! base ) {
		return Promise.reject( new Error( 'libraryUrl mancante' ) );
	}
	catalog ??= fetch( `${ base }fonts/google.json` )
		.then( ( response ) => {
			if ( ! response.ok ) {
				throw new Error( `google.json: ${ response.status }` );
			}
			return response.json() as Promise< GoogleFontRow[] >;
		} )
		.then( ( rows ) => rows.map( fromRow ) )
		.catch( ( error ) => {
			catalog = null;
			throw error;
		} );
	return catalog;
}

 
const faces = new Map< string, string >();





export async function installGoogleFont( family: string ): Promise< string > {
	const known = faces.get( family );
	if ( known !== undefined ) {
		return known;
	}
	const { css } = await area( 'fonts' ).installGoogle( family );
	faces.set( family, css );
	const style =
		document.getElementById( 'zz-google-faces' ) ??
		document.head.appendChild(
			Object.assign( document.createElement( 'style' ), {
				id: 'zz-google-faces',
			} )
		);
	style.textContent = [ ...faces.values() ].join( '\n' );
	return css;
}

const previews = new Set< string >();

 
const GOOGLE_CSS2 = 'https://fonts.googleapis.com/css2';










export function googlePreviewUrl(
	params: Record< string, string >,
	config:
		| Pick< EditorConfig, 'googleFontsPreviewUrl' >
		| undefined = editorConfig()
): string | null {
	const given = config?.googleFontsPreviewUrl;
	const base = given === undefined ? GOOGLE_CSS2 : given;
	if ( ! base ) {
		return null;
	}
	return (
		base +
		( base.includes( '?' ) ? '&' : '?' ) +
		new URLSearchParams( params ).toString()
	);
}






export function previewGoogleFont( family: string ): void {
	if ( previews.has( family ) || ! /^[\w .'-]+$/.test( family ) ) {
		return;
	}
	previews.add( family );
	const href = googlePreviewUrl( {
		family,
		text: family,
		display: 'swap',
	} );
	
	if ( ! href ) {
		return;
	}
	const link = document.createElement( 'link' );
	link.rel = 'stylesheet';
	link.href = href;
	document.head.appendChild( link );
}






export function googleFamilyQuery( font: GoogleFont ): string {
	const weights = font.weights.length ? font.weights : [ 400 ];
	const axis =
		font.variable && weights.length > 1
			? [ `${ Math.min( ...weights ) }..${ Math.max( ...weights ) }` ]
			: weights.map( String );
	if ( ! font.italic ) {
		return `${ font.family }:wght@${ axis.join( ';' ) }`;
	}
	const tuples = [ 0, 1 ].flatMap( ( italic ) =>
		axis.map( ( weight ) => `${ italic },${ weight }` )
	);
	return `${ font.family }:ital,wght@${ tuples.join( ';' ) }`;
}







export async function previewFontInCanvas( family: string ): Promise< void > {
	const doc =
		document.querySelector< HTMLIFrameElement >(
			'.zz-canvas__frame'
		)?.contentDocument;
	const already = ( d: Document ) =>
		Array.from(
			d.head.querySelectorAll< HTMLLinkElement >(
				'link[data-zz-font-preview]'
			)
		).some( ( link ) => link.dataset.zzFontPreview === family );
	if ( ! doc?.head || already( doc ) ) {
		return;
	}
	
	if ( googlePreviewUrl( { family } ) === null ) {
		return;
	}
	const font = ( await loadGoogleFonts().catch( () => [] ) ).find(
		( each ) => each.family === family
	);
	if ( ! font ) {
		return;
	}
	if ( already( doc ) ) {
		return;
	}
	const href = googlePreviewUrl( {
		family: googleFamilyQuery( font ),
		display: 'swap',
	} );
	if ( ! href ) {
		return;
	}
	const link = doc.createElement( 'link' );
	link.rel = 'stylesheet';
	link.dataset.zzFontPreview = family;
	link.href = href;
	doc.head.appendChild( link );
}

 
export const googleFaces = (): string => [ ...faces.values() ].join( '\n' );





export const fontStack = ( family: string, fallback = '' ): string =>
	[
		/^[\w-]+$/.test( family )
			? family
			: `"${ family.replace( /["\\]/g, '' ) }"`,
		fallback,
	]
		.filter( Boolean )
		.join( ', ' );

 
export interface FontToken {
	family: string;
	fallback?: string;
	source?: string;
	weights?: number[];
}










export function fontTokenFor(
	fonts: Record< string, FontToken >,
	picked: FontChoice
): { key: string; token: FontToken | null } {
	const same = Object.entries( fonts ).find(
		( [ , font ] ) =>
			normalize( font.family ) === normalize( picked.family )
	);
	if ( same ) {
		return { key: same[ 0 ], token: null };
	}
	const base =
		picked.family
			.normalize( 'NFD' )
			.replace( /[̀-ͯ]/g, '' )
			.toLowerCase()
			.replace( /[^a-z0-9]+/g, '-' )
			.replace( /^-+|-+$/g, '' )
			.slice( 0, 36 ) || 'font';
	let key = base;
	for ( let i = 2; key in fonts; i++ ) {
		key = `${ base }-${ i }`;
	}
	return {
		key,
		token: {
			family: picked.family,
			source: picked.source,
			fallback: fallbackFor( picked.category ),
		},
	};
}

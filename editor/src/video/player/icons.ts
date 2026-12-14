/**
 * Icone del player, in linea per non caricare altri file.
 *
 * Tracciati di Lucide (https://lucide.dev, pacchetto lucide-static 1.48),
 * © Lucide Contributors, licenza ISC: «Permission to use, copy, modify,
 * and/or distribute this software for any purpose with or without fee is
 * hereby granted, provided that the above copyright notice and this
 * permission notice appear in all copies». Per il peso ogni icona è un
 * solo <path>: i pezzi sono uniti nello stesso «d», e i rettangoli e il
 * cerchio di pause, settings, captions e picture-in-picture-2 sono
 * riscritti come tracciati della stessa forma. Tratto e riempimento li dà
 * player.css (.bqvideo-player__icon). rewind e forward sono rotate-ccw e
 * rotate-cw, chapters è list-video, download è download (ZB-1547).
 *
 * Icone proprie (bqVideo Pro, ZB-1545): il config può portare una mappa
 * nome => SVG, già pulito dal server (Pro\Svg), che prende il posto delle
 * nostre in quel player (iconSet()). Hanno la classe bqvideo-player__own e
 * si colorano da sole (il server ha messo currentColor ai loro colori).
 */

const SPEAKER =
	'M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z';

const PATHS = {
	play: 'M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z',
	pause: 'M5 3h5v18H5zM14 3h5v18h-5z',
	'volume-high': `${ SPEAKER }M16 9a5 5 0 0 1 0 6M19.364 18.364a9 9 0 0 0 0-12.728`,
	'volume-low': `${ SPEAKER }M16 9a5 5 0 0 1 0 6`,
	'volume-off': `${ SPEAKER }M16.5 14.5l5-5M16.5 9.5l5 5`,
	maximize:
		'M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3',
	minimize:
		'M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3',
	settings:
		'M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
	captions:
		'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM7 15h4M15 15h2M7 11h2M13 11h4',
	pip: 'M21 9V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v10c0 1.1.9 2 2 2h4M14 13h6a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2z',
	back: 'm15 18-6-6 6-6',
	next: 'm9 18 6-6-6-6',
	check: 'M20 6 9 17l-5-5',
	replay: 'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5',
	rewind: 'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5',
	forward: 'M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8M21 3v5h-5',
	chapters:
		'M21 5H3M10 12H3M10 19H3M15 12.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997a1 1 0 0 1-1.517-.86z',
	download: 'M12 15V3M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5',
} as const;

export type IconName = keyof typeof PATHS;

 
export const ICON_NAMES = Object.keys( PATHS ) as IconName[];

 
export type IconMap = Partial< Record< IconName, string > >;

 
export type IconDraw = ( name: IconName ) => string;

 
const MAX_OWN = 12000;





const UNSAFE =
	/<\s*\/?\s*(script|foreignobject|iframe|object|embed|style|use|image|animate|set)\b|\son[a-z]+\s*=|javascript:|data:|href\s*=/i;

 
export function icon( name: IconName ): string {
	return `<svg class="bqvideo-player__icon bqvideo-player__i-${ name }" viewBox="0 0 24 24" aria-hidden="true"><path d="${ PATHS[ name ] }"/></svg>`;
}







export function normalizeIcons( raw: unknown ): IconMap | undefined {
	if ( ! raw || typeof raw !== 'object' ) {
		return undefined;
	}
	const out: IconMap = {};
	for ( const name of ICON_NAMES ) {
		const svg = ( raw as Record< string, unknown > )[ name ];
		if (
			typeof svg === 'string' &&
			svg.length <= MAX_OWN &&
			/^<svg\b[^>]*>[\s\S]*<\/svg>$/i.test( svg.trim() ) &&
			! UNSAFE.test( svg )
		) {
			out[ name ] = svg.trim();
		}
	}
	return Object.keys( out ).length ? out : undefined;
}








export function iconSet( own?: IconMap ): IconDraw {
	if ( ! own ) {
		return icon;
	}
	return ( name ) => {
		const svg = own[ name ];
		return svg
			? svg.replace(
					/^<svg\b/i,
					`<svg class="bqvideo-player__own bqvideo-player__own-${ name }" aria-hidden="true" focusable="false"`
				)
			: icon( name );
	};
}

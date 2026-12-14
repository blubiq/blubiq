





import { colorName } from '../design/colorChoices';
import type {
	BannerSettings,
	ButtonOffset,
	ColorValue,
	Radius,
	SiteColor,
	ToolbarSettings,
} from './types';

const TOKEN = /^var\(--zz-color-([a-z0-9-]{1,40})\)$/;
const HEX = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const OPAQUE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

 
export const isColorValue = ( value: string ): boolean =>
	value === '' || HEX.test( value ) || TOKEN.test( value );

 
export const tokenValue = ( key: string ): string => `var(--zz-color-${ key })`;

 
export const tokenKey = ( value: string ): string | null =>
	TOKEN.exec( value )?.[ 1 ] ?? null;

 
export function sitePalette(
	palette: SiteColor[] = ( typeof window !== 'undefined' &&
		window.blubiqPrivacyAdmin?.palette ) ||
		[]
): SiteColor[] {
	return palette.map( ( color ) => ( {
		...color,
		label: color.label.trim() || colorName( color.key ),
	} ) );
}

 
export function resolveColor(
	value: ColorValue,
	palette: SiteColor[] = sitePalette()
): string {
	const key = tokenKey( value );
	if ( key ) {
		return palette.find( ( color ) => color.key === key )?.color ?? '';
	}
	return value;
}

 
export function hexOf(
	value: ColorValue,
	palette: SiteColor[] = sitePalette()
): string {
	const color = resolveColor( value, palette ).trim();
	if ( ! OPAQUE.test( color ) ) {
		return '';
	}
	const hex = color.slice( 1 ).toLowerCase();
	return hex.length === 3
		? `#${ hex
				.split( '' )
				.map( ( c ) => c + c )
				.join( '' ) }`
		: `#${ hex }`;
}

 
function luminance( hex: string ): number {
	const channel = ( part: string ) => {
		const v = parseInt( part, 16 ) / 255;
		return v <= 0.03928 ? v / 12.92 : ( ( v + 0.055 ) / 1.055 ) ** 2.4;
	};
	return (
		0.2126 * channel( hex.slice( 1, 3 ) ) +
		0.7152 * channel( hex.slice( 3, 5 ) ) +
		0.0722 * channel( hex.slice( 5, 7 ) )
	);
}

 
export function ratioOf(
	a: ColorValue,
	b: ColorValue,
	palette: SiteColor[] = sitePalette()
): number {
	const x = hexOf( a, palette );
	const y = hexOf( b, palette );
	if ( ! x || ! y ) {
		return 0;
	}
	const [ high, low ] = [ luminance( x ), luminance( y ) ].sort(
		( p, q ) => q - p
	);
	return ( high + 0.05 ) / ( low + 0.05 );
}

 
export function onColor(
	value: ColorValue,
	palette: SiteColor[] = sitePalette()
): string {
	const hex = hexOf( value, palette );
	if ( ! hex ) {
		return '';
	}
	const l = luminance( hex );
	return 1.05 / ( l + 0.05 ) >= ( l + 0.05 ) / 0.0556 ? '#ffffff' : '#111111';
}

 
const site = ( palette: SiteColor[], key: string, fallback: string ) =>
	palette.find( ( color ) => color.key === key )?.color || fallback;

 
function readable(
	background: ColorValue,
	preset: string,
	palette: SiteColor[]
): string {
	const ratio = ratioOf( preset, background, palette );
	return ratio === 0 || ratio >= 4.5
		? preset
		: onColor( background, palette ) || preset;
}

type ButtonRole = 'accept' | 'reject' | 'secondary';









export function bannerColors(
	banner: BannerSettings,
	palette: SiteColor[] = sitePalette()
): Record< string, string > {
	const real = ( value: ColorValue ) => resolveColor( value, palette );
	const dark = banner.style === 'dark';
	const preset =
		banner.style === 'site'
			? {
					bg: site( palette, 'background', '#ffffff' ),
					fg: site( palette, 'text', '#1d1d1f' ),
				}
			: {
					bg: dark ? '#111827' : '#ffffff',
					fg: dark ? '#f9fafb' : '#1d1d1f',
				};
	const accent =
		real( banner.accent ) || site( palette, 'primary', '#1d4ed8' );
	const accentFg =
		( banner.accent && onColor( banner.accent, palette ) ) ||
		site( palette, 'primary-contrast', '#ffffff' );
	const out: Record< string, string > = { accent };

	const layer = ( prefs: boolean ) => {
		const pick = ( key: keyof BannerSettings, own: keyof BannerSettings ) =>
			( prefs && ( banner[ own ] as string ) ) ||
			( banner[ key ] as string );
		const bgValue = pick( 'background', 'prefsBackground' );
		const fgValue = pick( 'text', 'prefsText' );
		const bg = real( bgValue ) || preset.bg;
		const fg =
			real( fgValue ) ||
			( bgValue ? readable( bgValue, preset.fg, palette ) : preset.fg );
		const p = prefs ? 'prefs' : '';
		const name = ( key: string ) =>
			p ? `prefs${ key[ 0 ].toUpperCase() }${ key.slice( 1 ) }` : key;
		out[ name( 'background' ) ] = bg;
		out[ name( 'text' ) ] = fg;
		out[ name( 'close' ) ] = real( pick( 'close', 'prefsClose' ) ) || fg;
		if ( prefs ) {
			out.prefsSwitch = real( banner.prefsSwitch ) || accent;
		}
		const roles: Array< [ ButtonRole, string, string ] > = [
			[ 'accept', 'accept', 'prefsAccept' ],
			[ 'reject', 'reject', 'prefsReject' ],
			[ 'secondary', 'customize', 'prefsSave' ],
		];
		for ( const [ role, key, own ] of roles ) {
			const value = ( suffix: string ) =>
				banner[
					`${ key }${ suffix }` as keyof BannerSettings
				] as string;
			const mine = ( suffix: string ) =>
				prefs
					? ( banner[
							`${ own }${ suffix }` as keyof BannerSettings
						] as string )
					: '';
			
			const fresh = !! mine( 'Bg' );
			const bgV = mine( 'Bg' ) || value( 'Bg' );
			const fgV = fresh
				? mine( 'Text' )
				: mine( 'Text' ) || value( 'Text' );
			const borderV = fresh
				? mine( 'Border' )
				: mine( 'Border' ) || value( 'Border' );
			const secondary = role === 'secondary';
			const bgC = real( bgV ) || ( secondary ? 'transparent' : accent );
			const fgC =
				real( fgV ) ||
				( bgV && onColor( bgV, palette ) ) ||
				( secondary ? fg : accentFg );
			const borderC = real( borderV ) || ( secondary ? accent : bgC );
			const target = prefs ? own : key;
			out[ `${ target }Bg` ] = bgC;
			out[ `${ target }Text` ] = fgC;
			out[ `${ target }Border` ] = borderC;
		}
	};
	layer( false );
	layer( true );
	
	out.floatBg = real( banner.floatBg ) || out.background;
	out.floatFg =
		real( banner.floatFg ) ||
		( banner.floatBg && onColor( banner.floatBg, palette ) ) ||
		out.text;
	out.floatBorder = real( banner.floatBorder ) || out.text;
	return out;
}









export function toolbarColors(
	toolbar: ToolbarSettings,
	palette: SiteColor[] = sitePalette()
): Record< string, string > {
	const real = ( value: ColorValue ) => resolveColor( value, palette );
	const auto = ( value: ColorValue, fallback: string ) =>
		( value && onColor( value, palette ) ) || fallback;
	const accent =
		real( toolbar.accent ) || site( palette, 'primary', '#1d4ed8' );
	const accentFg = auto(
		toolbar.accent,
		site( palette, 'primary-contrast', '#ffffff' )
	);
	const toggleBg = real( toolbar.toggleBg ) || accent;
	const toggleIcon =
		real( toolbar.toggleIcon ) || auto( toolbar.toggleBg, accentFg );
	const panelBg = real( toolbar.panelBg ) || '#ffffff';
	const panelText =
		real( toolbar.panelText ) ||
		( toolbar.panelBg && onColor( toolbar.panelBg, palette ) === '#ffffff'
			? '#ffffff'
			: '#1d1d1f' );
	const line = toolbar.panelText
		? `color-mix(in srgb, ${ panelText } 22%, transparent)`
		: '#d1d5db';
	const tileBg = real( toolbar.tileBg ) || panelBg;
	const activeBg = real( toolbar.activeBg ) || accent;
	return {
		accent,
		toggleBg,
		toggleIcon,
		toggleBorder: real( toolbar.toggleBorder ) || toggleIcon,
		panelBg,
		panelText,
		panelClose: real( toolbar.panelClose ) || panelText,
		tileBg,
		tileText: real( toolbar.tileText ) || auto( toolbar.tileBg, panelText ),
		tileBorder: real( toolbar.tileBorder ) || line,
		activeBg,
		activeText:
			real( toolbar.activeText ) || auto( toolbar.activeBg, accentFg ),
		activeBorder: real( toolbar.activeBorder ) || activeBg,
	};
}

 
export const radiusCss = ( radius: Radius ): string =>
	radius.length === 4 ? radius.map( ( px ) => `${ px }px` ).join( ' ' ) : '';

 
export const RADIUS_MAX = 999;

 
export function cornerValue( text: string ): number | null {
	if ( text.trim() === '' ) {
		return null;
	}
	const number = Number( text );
	return Number.isFinite( number )
		? Math.max( 0, Math.min( RADIUS_MAX, Math.round( number ) ) )
		: null;
}











export function bannerStyleVars(
	banner: BannerSettings,
	prefs = false,
	palette: SiteColor[] = sitePalette()
): string {
	const color = ( key: string ): string =>
		( banner[ key as keyof BannerSettings ] as string | undefined ) ?? '';
	const layer = ( key: string, own: string ): string =>
		( prefs && color( own ) ) || color( key );
	const css = ( value: string ): string => {
		const token = tokenKey( value );
		const hex = token ? hexOf( value, palette ) : '';
		return token && hex ? `var(--zz-color-${ token }, ${ hex })` : value;
	};
	const vars: Array< [ string, string ] > = [];
	const accent = color( 'accent' );
	if ( accent ) {
		vars.push( [ 'accent', css( accent ) ] );
		const on = onColor( accent, palette );
		if ( on ) {
			vars.push( [ 'accent-fg', on ] );
		}
	}
	const background = layer( 'background', 'prefsBackground' );
	let text = layer( 'text', 'prefsText' );
	if ( background ) {
		vars.push( [ 'bg', css( background ) ] );
		if ( ! text && hexOf( background, palette ) ) {
			let preset = banner.style === 'dark' ? '#f9fafb' : '#1d1d1f';
			if ( banner.style === 'site' ) {
				preset = hexOf( tokenValue( 'text' ), palette ) || preset;
			}
			text =
				ratioOf( preset, background, palette ) >= 4.5
					? ''
					: onColor( background, palette );
		}
	}
	if ( text ) {
		const value = css( text );
		vars.push( [ 'fg', value ] );
		vars.push( [
			'muted',
			`color-mix(in srgb, ${ value } 75%, transparent)`,
		] );
		vars.push( [
			'border',
			`color-mix(in srgb, ${ value } 22%, transparent)`,
		] );
	}
	const close = layer( 'close', 'prefsClose' );
	if ( close ) {
		vars.push( [ 'close', css( close ) ] );
	}
	if ( prefs && color( 'prefsSwitch' ) ) {
		vars.push( [ 'switch', css( color( 'prefsSwitch' ) ) ] );
	}
	const roles: Array< [ string, string, string ] > = [
		[ 'accept', 'accept', 'prefsAccept' ],
		[ 'reject', 'reject', 'prefsReject' ],
		[ 'secondary', 'customize', 'prefsSave' ],
	];
	for ( const [ role, key, own ] of roles ) {
		const fresh = prefs && !! color( `${ own }Bg` );
		const bg = layer( `${ key }Bg`, `${ own }Bg` );
		let fg = fresh
			? color( `${ own }Text` )
			: layer( `${ key }Text`, `${ own }Text` );
		const border = fresh
			? color( `${ own }Border` )
			: layer( `${ key }Border`, `${ own }Border` );
		if ( bg ) {
			vars.push( [ `${ role }-bg`, css( bg ) ] );
			fg = fg || onColor( bg, palette );
		}
		if ( fg ) {
			vars.push( [ `${ role }-fg`, css( fg ) ] );
		}
		if ( border ) {
			vars.push( [ `${ role }-border`, css( border ) ] );
		}
	}
	const radius = radiusCss( banner.radius ?? [] );
	if ( radius ) {
		vars.push( [ 'radius', radius ] );
	}
	const buttons = radiusCss( banner.buttonRadius ?? [] );
	if ( buttons ) {
		vars.push( [ 'button-radius', buttons ] );
	}
	return vars
		.map( ( [ name, value ] ) => `--zz-consent-${ name }:${ value }` )
		.join( ';' );
}










export function toolbarStyleVars(
	toolbar: ToolbarSettings,
	palette: SiteColor[] = sitePalette()
): string {
	const color = ( key: string ): string =>
		( toolbar[ key as keyof ToolbarSettings ] as string | undefined ) ?? '';
	const css = ( value: string ): string => {
		const token = tokenKey( value );
		const hex = token ? hexOf( value, palette ) : '';
		return token && hex ? `var(--zz-color-${ token }, ${ hex })` : value;
	};
	const vars: Array< [ string, string ] > = [];
	const pairs: Array< [ string, string, string, string ] > = [
		[ 'accent', 'accent', 'accent-fg', '' ],
		[ 'toggle-bg', 'toggleBg', 'toggle-fg', 'toggleIcon' ],
		[ 'tile-bg', 'tileBg', 'tile-fg', 'tileText' ],
		[ 'on-bg', 'activeBg', 'on-fg', 'activeText' ],
	];
	for ( const [ name, key, fgName, fgKey ] of pairs ) {
		const value = color( key );
		let fg = fgKey ? color( fgKey ) : '';
		if ( value ) {
			vars.push( [ name, css( value ) ] );
			fg = fg || onColor( value, palette );
		}
		if ( fg ) {
			vars.push( [ fgName, css( fg ) ] );
		}
	}
	const panel = color( 'panelBg' );
	let text = color( 'panelText' );
	if ( panel ) {
		vars.push( [ 'bg', css( panel ) ] );
		text =
			text ||
			( onColor( panel, palette ) === '#ffffff' ? '#ffffff' : '' );
	}
	if ( text ) {
		const value = css( text );
		vars.push( [ 'fg', value ] );
		vars.push( [
			'muted',
			`color-mix(in srgb, ${ value } 75%, transparent)`,
		] );
		vars.push( [
			'line-color',
			`color-mix(in srgb, ${ value } 22%, transparent)`,
		] );
	}
	if ( panel || text ) {
		vars.push( [
			'soft',
			'color-mix(in srgb, var(--zz-a11y-fg) 8%, var(--zz-a11y-bg))',
		] );
	}
	const borders: Array< [ string, string ] > = [
		[ 'close', 'panelClose' ],
		[ 'toggle-border', 'toggleBorder' ],
		[ 'tile-border', 'tileBorder' ],
		[ 'on-border', 'activeBorder' ],
	];
	for ( const [ name, key ] of borders ) {
		if ( color( key ) ) {
			vars.push( [ name, css( color( key ) ) ] );
		}
	}
	const toggle = radiusCss( toolbar.toggleRadius ?? [] );
	if ( toggle ) {
		vars.push( [ 'toggle-radius', toggle ] );
	}
	const panelRadius = radiusCss( toolbar.panelRadius ?? [] );
	if ( panelRadius ) {
		vars.push( [ 'radius', panelRadius ] );
	}
	return vars
		.map( ( [ name, value ] ) => `--zz-a11y-${ name }:${ value }` )
		.join( ';' );
}









export function floatStyleVars(
	banner: BannerSettings,
	palette: SiteColor[] = sitePalette()
): string {
	const css = ( value: string ): string => {
		const token = tokenKey( value );
		const hex = token ? hexOf( value, palette ) : '';
		return token && hex ? `var(--zz-color-${ token }, ${ hex })` : value;
	};
	const vars: Array< [ string, string ] > = [];
	let fg = banner.floatFg ?? '';
	if ( banner.floatBg ) {
		vars.push( [ 'bg', css( banner.floatBg ) ] );
		fg = fg || onColor( banner.floatBg, palette );
	}
	if ( fg ) {
		vars.push( [ 'fg', css( fg ) ] );
	}
	if ( banner.floatBorder ) {
		vars.push( [ 'border', css( banner.floatBorder ) ] );
	}
	return vars
		.map( ( [ name, value ] ) => `--zz-consent-float-${ name }:${ value }` )
		.join( ';' );
}

 
const OFFSET_LENGTH = /^(?:0|\d{1,4}(?:\.\d{1,2})?(?:px|rem|em|%|vw|vh))$/;










export function offsetVars(
	offset: ButtonOffset | undefined,
	prefix: string,
	base: string
): string {
	if ( ! offset?.custom ) {
		return '';
	}
	const clean = ( value: string | undefined ): string => {
		const length = ( value ?? '' ).trim().toLowerCase();
		return OFFSET_LENGTH.test( length ) ? length : '';
	};
	const x = clean( offset.x ) || base;
	const y = clean( offset.y ) || base;
	const mx = clean( offset.mobileX ) || x;
	const my = clean( offset.mobileY ) || y;
	return `${ prefix }-x:${ x };${ prefix }-y:${ y };${ prefix }-mx:${ mx };${ prefix }-my:${ my }`;
}

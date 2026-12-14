











import { colord } from 'colord';
import { __ } from '../i18n';
import type { MailClient } from './clientSim';

export type DarkMode = 'none' | 'full' | 'partial';

export interface DarkPreview {
	html: string;
	mode: DarkMode;
	note: string;
}






export function darkModeOf( client: MailClient ): DarkMode {
	if ( client === 'apple' ) {
		return 'none';
	}
	if (
		client === 'outlook' ||
		client === 'outlook-new' ||
		client === 'yahoo'
	) {
		return 'partial';
	}
	return 'full';
}









export function partialColor(
	value: string,
	role: 'background' | 'text'
): string | null {
	const color = colord( value.trim() );
	if ( ! color.isValid() || color.alpha() === 0 ) {
		return null;
	}
	const hsl = color.toHsl();
	if ( role === 'background' && hsl.l > 60 ) {
		return colord( { ...hsl, l: Math.max( 8, 100 - hsl.l ) } ).toHex();
	}
	if ( role === 'text' && hsl.l < 40 ) {
		return colord( { ...hsl, l: Math.min( 92, 100 - hsl.l ) } ).toHex();
	}
	return null;
}

 
const DARK_PAGE = '#1f1f1f';
 
const LIGHT_TEXT = '#e8e8e8';

function partial( doc: Document ): void {
	for ( const el of Array.from(
		doc.querySelectorAll< HTMLElement >( '*' )
	) ) {
		const background = el.style.backgroundColor;
		if ( background ) {
			const next = partialColor( background, 'background' );
			if ( next ) {
				el.style.backgroundColor = next;
			}
		}
		const bgcolor = el.getAttribute( 'bgcolor' );
		if ( bgcolor ) {
			const next = partialColor( bgcolor, 'background' );
			if ( next ) {
				el.setAttribute( 'bgcolor', next );
			}
		}
		if ( el.style.color ) {
			const next = partialColor( el.style.color, 'text' );
			if ( next ) {
				el.style.color = next;
			}
		}
	}
	
	const page = doc.createElement( 'style' );
	page.textContent = `html,body{background-color:${ DARK_PAGE };color:${ LIGHT_TEXT }}`;
	doc.head.prepend( page );
}

function full( doc: Document ): void {
	const style = doc.createElement( 'style' );
	
	style.textContent =
		'html{filter:invert(1) hue-rotate(180deg);background-color:white}' +
		'img,video,picture,svg,[background],[style*="background-image"]{filter:invert(1) hue-rotate(180deg)}';
	doc.head.append( style );
}







export function darkPreview( html: string, client: MailClient ): DarkPreview {
	const mode = darkModeOf( client );
	if ( mode === 'none' ) {
		return {
			html,
			mode,
			note: __(
				'Apple Mail respects the light theme the email declares: in dark mode it shows it unchanged.',
				'blubiq'
			),
		};
	}
	const doc = new DOMParser().parseFromString( html, 'text/html' );
	if ( mode === 'partial' ) {
		partial( doc );
	} else {
		full( doc );
	}
	const doctype =
		/^\s*<!doctype[^>]*>/i.exec( html )?.[ 0 ] ?? '<!DOCTYPE html>';
	return {
		html: `${ doctype }\n${ doc.documentElement.outerHTML }`,
		mode,
		note:
			mode === 'partial'
				? __(
						'Simulation: light backgrounds turn dark and dark text turns light; bright colors and images stay. Check that the logo and buttons are still readable.',
						'blubiq'
					)
				: __(
						'Simulation: all colors are inverted, images are not. A dark logo on a transparent background can disappear: better use a version with an outline or a background.',
						'blubiq'
					),
	};
}

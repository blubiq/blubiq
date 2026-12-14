








import { __ } from '../../i18n';
import { countryName } from '../../ui/countries';
import '../../ui/loader.css';
import { notify } from './popup';
import { uiLocale } from '../../ui/locale';

 
export interface GeoAddress {
	street: string;
	postalCode: string;
	city: string;
	region: string;
	country: string;
}

const SEARCH = 'https://nominatim.openstreetmap.org/search';








export function geocodeUrls( address: GeoAddress, lang: string ): string[] {
	const base: Record< string, string > = {
		format: 'jsonv2',
		limit: '1',
		'accept-language': lang,
	};
	if ( address.country ) {
		base.countrycodes = address.country.toLowerCase();
	}
	const fields = ( withStreet: boolean ): Record< string, string > => {
		const out: Record< string, string > = {};
		if ( withStreet && address.street ) {
			out.street = address.street;
		}
		if ( address.postalCode ) {
			out.postalcode = address.postalCode;
		}
		if ( address.city ) {
			out.city = address.city;
		}
		if ( address.region ) {
			out.state = address.region;
		}
		return out;
	};
	const urls: string[] = [];
	const add = ( params: Record< string, string > ) => {
		if ( ! Object.keys( params ).length ) {
			return;
		}
		urls.push(
			`${ SEARCH }?${ new URLSearchParams( { ...base, ...params } ) }`
		);
	};
	add( fields( true ) );
	if ( address.street ) {
		add( fields( false ) );
	}
	return urls;
}






export function parseGeocode(
	data: unknown
): { lat: string; lng: string } | null {
	const first = Array.isArray( data ) ? data[ 0 ] : null;
	const lat = Number( first?.lat );
	const lng = Number( first?.lon );
	if ( ! Number.isFinite( lat ) || ! Number.isFinite( lng ) ) {
		return null;
	}
	return {
		lat: String( Math.round( lat * 1e6 ) / 1e6 ),
		lng: String( Math.round( lng * 1e6 ) / 1e6 ),
	};
}







export function priceText( symbol: string, level: number ): string {
	const count = Math.max( 1, Math.min( 4, level ) );
	return Array.from( symbol ).length === 1
		? symbol.repeat( count )
		: Array( count ).fill( symbol ).join( ' ' );
}

function field( form: ParentNode, name: string ): HTMLInputElement | null {
	return form.querySelector< HTMLInputElement >( `[name="${ name }"]` );
}

function setupGeocode( root: HTMLElement ): void {
	const button = root.querySelector< HTMLButtonElement >(
		'[data-zz-seo-geocode]'
	);
	const form = button?.closest( 'form' );
	const lat = form && field( form, 'seo[entity][geo][lat]' );
	const lng = form && field( form, 'seo[entity][geo][lng]' );
	if ( ! button || ! form || ! lat || ! lng ) {
		return;
	}
	const status = button
		.closest( 'td' )
		?.querySelector< HTMLElement >( '.zz-seo-geo__status' );
	const say = ( text: string, tone: 'error' | 'success' | '' = '' ) => {
		if ( status ) {
			status.textContent = text;
			status.dataset.tone = tone;
		}
	};
	button.addEventListener( 'click', async () => {
		const value = ( name: string ) =>
			( field( form, `seo[entity][address][${ name }]` )?.value ?? '' )
				.toString()
				.trim();
		const address: GeoAddress = {
			street: value( 'street' ),
			postalCode: value( 'postalCode' ),
			city: value( 'city' ),
			region: value( 'region' ),
			country: value( 'country' ),
		};
		if ( ! address.city && ! address.postalCode ) {
			say(
				__(
					'Enter at least the city or postal code, then click “Calculate”.',
					'blubiq'
				),
				'error'
			);
			return;
		}
		button.disabled = true;
		button.classList.add( 'is-busy' );
		button.setAttribute( 'aria-busy', 'true' );
		const spin = document.createElement( 'span' );
		spin.className = 'zz-loader__spin';
		spin.setAttribute( 'aria-hidden', 'true' );
		button.prepend( spin );
		say( __( 'Looking up the address…', 'blubiq' ) );
		try {
			let found: { lat: string; lng: string } | null = null;
			for ( const url of geocodeUrls(
				address,
				document.documentElement.lang || 'it'
			) ) {
				const response = await fetch( url, {
					headers: { Accept: 'application/json' },
				} );
				if ( ! response.ok ) {
					throw new Error( String( response.status ) );
				}
				found = parseGeocode( await response.json() );
				if ( found ) {
					break;
				}
			}
			if ( ! found ) {
				say(
					__(
						'Address not found: check the city and postal code, or enter the coordinates by hand.',
						'blubiq'
					),
					'error'
				);
				return;
			}
			lat.value = found.lat;
			lng.value = found.lng;
			notify( lat );
			notify( lng );
			say(
				__( 'Found: check them on the map before saving.', 'blubiq' ),
				'success'
			);
		} catch {
			say(
				__(
					'Search failed (network or service unreachable): try again or enter the coordinates by hand.',
					'blubiq'
				),
				'error'
			);
		} finally {
			spin.remove();
			button.disabled = false;
			button.classList.remove( 'is-busy' );
			button.removeAttribute( 'aria-busy' );
		}
	} );
}

function setupPrice( root: HTMLElement ): void {
	const currency = root.querySelector< HTMLSelectElement >(
		'#zz-seo-entity-currency'
	);
	const level = root.querySelector< HTMLSelectElement >(
		'[data-zz-price-level]'
	);
	if ( ! currency || ! level ) {
		return;
	}
	currency.addEventListener( 'change', () => {
		const symbol =
			currency.selectedOptions[ 0 ]?.dataset.symbol ?? currency.value;
		
		level
			.querySelectorAll< HTMLOptionElement >( 'option[data-name]' )
			.forEach( ( option ) => {
				option.textContent = `${ priceText(
					symbol,
					Number( option.value )
				) } · ${ option.dataset.name }`;
			} );
	} );
}

function fillCountryNames( root: HTMLElement ): void {
	const lang = uiLocale();
	root.querySelectorAll< HTMLOptionElement >(
		'select[data-zz-country-names] option'
	).forEach( ( option ) => {
		if ( option.value && option.textContent === option.value ) {
			option.textContent = countryName( option.value, lang );
		}
	} );
}






export function initEntity( root: HTMLElement ): void {
	fillCountryNames( root );
	setupGeocode( root );
	setupPrice( root );
}

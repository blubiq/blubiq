











import { legacyCookie, oldName } from './legacy';

export interface ConsentConfig {
	 
	v: string;
	 
	h: string;
	 
	m: number;
	 
	c: string[];
	 
	s: Record< string, string[] >;
	 
	k: Record< string, string[] >;
	 
	r: string;
	 
	g: string;
	 
	l: 0 | 1;
	 
	p: string;
	d: string;
}

export interface Choice {
	version: string;
	id: string;
	 
	time: number;
	categories: string[];
	denied: string[];
}

export type ChoiceAction = 'accept' | 'reject' | 'custom';

export const COOKIE = 'blubiq_consent';
const LETTERS: Record< string, string > = {
	preferences: 'p',
	statistics: 's',
	marketing: 'm',
};
const ATTRS = [ 'type', 'data-zz-consent', 'data-zz-service', 'data-zz-type' ];

 
export function parseChoice( value: string ): Choice | null {
	const parts = value.split( '~' );
	if (
		parts.length < 5 ||
		parts[ 0 ] !== '1' ||
		! /^[a-f0-9]{8}$/.test( parts[ 1 ] ) ||
		! /^[a-f0-9-]{36}$/.test( parts[ 2 ] ) ||
		! /^\d+$/.test( parts[ 3 ] )
	) {
		return null;
	}
	return {
		version: parts[ 1 ],
		id: parts[ 2 ],
		time: Number( parts[ 3 ] ),
		categories: Object.keys( LETTERS ).filter( ( category ) =>
			parts[ 4 ].includes( LETTERS[ category ] )
		),
		denied: ( parts[ 5 ] ?? '' ).split( '.' ).filter( Boolean ),
	};
}

 
export function serializeChoice( choice: Choice ): string {
	const letters = Object.keys( LETTERS )
		.filter( ( category ) => choice.categories.includes( category ) )
		.map( ( category ) => LETTERS[ category ] )
		.join( '' );
	return [
		'1',
		choice.version,
		choice.id,
		String( choice.time ),
		letters,
		choice.denied.join( '.' ),
	].join( '~' );
}

 
export function readChoice(
	cookies: string,
	config: Pick< ConsentConfig, 'v' | 'm' >,
	now: number
): Choice | null {
	const stored = legacyCookie( cookies, COOKIE );
	const choice = stored ? parseChoice( decodeURIComponent( stored ) ) : null;
	if (
		! choice ||
		choice.version !== config.v ||
		( choice.time + config.m * 30 * 86400 ) * 1000 < now
	) {
		return null;
	}
	return choice;
}

 
export function allows(
	config: Pick< ConsentConfig, 's' >,
	choice: Choice | null,
	serviceOrCategory: string
): boolean {
	if ( serviceOrCategory === 'necessary' ) {
		return true;
	}
	if ( ! choice ) {
		return false;
	}
	if ( LETTERS[ serviceOrCategory ] ) {
		return choice.categories.includes( serviceOrCategory );
	}
	if ( choice.denied.includes( serviceOrCategory ) ) {
		return false;
	}
	const categories = config.s[ serviceOrCategory ];
	return categories
		? categories.some( ( category ) =>
				choice.categories.includes( category )
			)
		: true;
}





export function elementAllowed(
	element: Element,
	config: Pick< ConsentConfig, 's' >,
	choice: Choice | null
): boolean {
	const categories = (
		element.getAttribute( 'data-zz-consent' ) ?? ''
	).split( ' ' );
	const services = ( element.getAttribute( 'data-zz-service' ) ?? '' )
		.split( ' ' )
		.filter( Boolean );
	return (
		!! choice &&
		categories.some( ( category ) =>
			choice.categories.includes( category )
		) &&
		services.every( ( service ) => allows( config, choice, service ) )
	);
}

 
export function signals( choice: Choice | null ): Record< string, string > {
	const state = ( category: string ) =>
		choice?.categories.includes( category ) ? 'granted' : 'denied';
	return {
		analytics_storage: state( 'statistics' ),
		ad_storage: state( 'marketing' ),
		ad_user_data: state( 'marketing' ),
		ad_personalization: state( 'marketing' ),
		functionality_storage: state( 'preferences' ),
		personalization_storage: state( 'preferences' ),
	};
}






export function grantService(
	config: Pick< ConsentConfig, 's' >,
	choice: Choice,
	service: string
): Choice {
	const categories = config.s[ service ] ?? [];
	const category = categories.find( ( item ) =>
		choice.categories.includes( item )
	);
	const next: Choice = {
		...choice,
		categories: [ ...choice.categories ],
		denied: choice.denied.filter( ( item ) => item !== service ),
	};
	if ( ! category && categories[ 0 ] ) {
		next.categories.push( categories[ 0 ] );
		for ( const [ other, otherCategories ] of Object.entries( config.s ) ) {
			if (
				other !== service &&
				otherCategories.length === 1 &&
				otherCategories[ 0 ] === categories[ 0 ] &&
				! allows( config, choice, other ) &&
				! next.denied.includes( other )
			) {
				next.denied.push( other );
			}
		}
	}
	return next;
}

 
export function matchingCookies(
	cookies: string,
	patterns: string[]
): string[] {
	const names = cookies
		.split( ';' )
		.map( ( cookie ) => cookie.split( '=' )[ 0 ].trim() )
		.filter( Boolean );
	return names.filter( ( name ) =>
		patterns.some( ( pattern ) =>
			new RegExp(
				'^' +
					pattern
						.replace( /[.+?^${}()|[\]\\]/g, '\\$&' )
						.replace( /\*/g, '.*' ) +
					'$'
			).test( name )
		)
	);
}

 
export function newId( view: Window ): string {
	if ( view.crypto?.randomUUID ) {
		return view.crypto.randomUUID();
	}
	const bytes = new Uint8Array( 16 );
	view.crypto.getRandomValues( bytes );
	
	bytes[ 6 ] = ( bytes[ 6 ] % 16 ) + 64;
	bytes[ 8 ] = ( bytes[ 8 ] % 64 ) + 128;
	const hex = Array.from( bytes, ( byte ) =>
		byte.toString( 16 ).padStart( 2, '0' )
	).join( '' );
	return `${ hex.slice( 0, 8 ) }-${ hex.slice( 8, 12 ) }-${ hex.slice(
		12,
		16
	) }-${ hex.slice( 16, 20 ) }-${ hex.slice( 20 ) }`;
}

 
function runScript( old: HTMLScriptElement, doc: Document ): Promise< void > {
	return new Promise( ( resolve ) => {
		const script = doc.createElement( 'script' );
		for ( const attr of Array.from( old.attributes ) ) {
			if ( ! ATTRS.includes( attr.name ) ) {
				script.setAttribute( attr.name, attr.value );
			}
		}
		const type = old.getAttribute( 'data-zz-type' );
		if ( type ) {
			script.type = type;
		}
		const external = old.hasAttribute( 'src' );
		if ( external ) {
			script.async = old.hasAttribute( 'async' );
			script.onload = script.onerror = () => resolve();
		} else {
			script.text = old.text;
		}
		old.replaceWith( script );
		if ( ! external || script.async ) {
			resolve();
		}
	} );
}





export function activate(
	doc: Document,
	config: Pick< ConsentConfig, 's' >,
	choice: Choice | null
): Promise< void > {
	doc.querySelectorAll( '.zz-consent-ph' ).forEach( ( holder ) => {
		const template = holder.querySelector( 'template' );
		if ( template && elementAllowed( holder, config, choice ) ) {
			holder.replaceWith( template.content.cloneNode( true ) );
		}
	} );
	const scripts = Array.from(
		doc.querySelectorAll< HTMLScriptElement >(
			'script[type="text/plain"][data-zz-consent]'
		)
	).filter( ( script ) => elementAllowed( script, config, choice ) );
	return scripts.reduce(
		( chain, script ) => chain.then( () => runScript( script, doc ) ),
		Promise.resolve()
	);
}

type Gtag = ( ...args: unknown[] ) => void;
interface ConsentWindow extends Window {
	gtag?: Gtag;
	clarity?: Gtag;
	fbq?: Gtag;
	uetq?: unknown[];
	wp_set_consent?: ( category: string, value: string ) => void;
	wp_consent_type?: string;
	blubiqConsent?: ConsentApi;
}

export interface ConsentApi {
	get: () => Choice | null;
	has: ( serviceOrCategory: string ) => boolean;
	open: () => void;
	accept: () => void;
	reject: () => void;
}





function notifyGoogle( view: ConsentWindow, choice: Choice | null ): void {
	view.gtag?.( 'consent', 'update', signals( choice ) );
}






function notifyOthers( view: ConsentWindow, choice: Choice | null ): void {
	const values = signals( choice );
	view.clarity?.( 'consentv2', {
		ad_Storage: values.ad_storage,
		analytics_Storage: values.analytics_storage,
	} );
	view.fbq?.(
		'consent',
		values.ad_storage === 'granted' ? 'grant' : 'revoke'
	);
	view.uetq?.push( 'consent', 'update', { ad_storage: values.ad_storage } );
	const set = view.wp_set_consent;
	if ( set ) {
		view.wp_consent_type = 'optin';
		set( 'functional', 'allow' );
		for ( const [ category, wp ] of [
			[ 'preferences', 'preferences' ],
			[ 'statistics', 'statistics' ],
			[ 'statistics', 'statistics-anonymous' ],
			[ 'marketing', 'marketing' ],
		] ) {
			set(
				wp,
				choice?.categories.includes( category ) ? 'allow' : 'deny'
			);
		}
	}
	view.document.dispatchEvent(
		new CustomEvent( 'zz:consent', { detail: choice } )
	);
}

 
function apply(
	view: ConsentWindow,
	config: ConsentConfig,
	choice: Choice | null
): Promise< void > {
	notifyGoogle( view, choice );
	return activate( view.document, config, choice ).then( () =>
		notifyOthers( view, choice )
	);
}

 
export function initConsent( view: ConsentWindow ): ConsentApi | null {
	const doc = view.document;
	const source = doc.getElementById( 'zz-consent-config' );
	if ( ! source ) {
		return null;
	}
	const config = JSON.parse( source.textContent ?? '{}' ) as ConsentConfig;
	const params = new URLSearchParams( view.location.search );

	
	if ( params.has( 'blubiq-cookie-scan' ) ) {
		activate( doc, config, {
			version: config.v,
			id: '',
			time: 0,
			categories: [ ...config.c ],
			denied: [],
		} );
		return null;
	}

	const banner = doc.getElementById( 'zz-consent' );
	const prefs = doc.getElementById(
		'zz-consent-preferences'
	) as HTMLDialogElement | null;
	const float = doc.querySelector< HTMLElement >( '.zz-consent-float' );
	const preview = params.has( 'blubiq-consent-preview' );
	let opener: HTMLElement | null = null;

	let choice = preview ? null : readChoice( doc.cookie, config, Date.now() );

	const show = ( element: HTMLElement | null, visible: boolean ) => {
		if ( element ) {
			element.hidden = ! visible;
		}
	};

	 
	const syncSwitches = () => {
		prefs
			?.querySelectorAll< HTMLInputElement >(
				'[data-zz-consent-service]'
			)
			.forEach( ( input ) => {
				input.checked = allows(
					config,
					choice,
					input.dataset.zzConsentService ?? ''
				);
			} );
		prefs
			?.querySelectorAll< HTMLInputElement >(
				'[data-zz-consent-category]'
			)
			.forEach( ( input ) => {
				const category = input.dataset.zzConsentCategory ?? '';
				input.checked = !! choice?.categories.includes( category );
				updateCategory( category );
			} );
		const id = prefs?.querySelector( '[data-zz-consent-id]' );
		if ( id ) {
			id.textContent = choice?.id || '—';
		}
	};

	 
	const updateCategory = ( category: string ) => {
		const services = Array.from(
			prefs?.querySelectorAll< HTMLInputElement >(
				`[data-zz-consent-service][data-zz-category="${ category }"]`
			) ?? []
		);
		const toggle = prefs?.querySelector< HTMLInputElement >(
			`[data-zz-consent-category="${ category }"]`
		);
		if ( toggle && services.length ) {
			const on = services.filter( ( input ) => input.checked ).length;
			toggle.checked = on > 0;
			toggle.indeterminate = on > 0 && on < services.length;
		}
	};

	 
	const save = ( next: Choice, action: ChoiceAction ) => {
		const previous = choice;
		choice = next;
		show( banner, false );
		show( float, true );
		if ( prefs?.open ) {
			prefs.close();
		}
		if ( ! preview ) {
			const maxAge = config.m * 30 * 86400;
			doc.cookie = `${ COOKIE }=${ serializeChoice(
				next
			) };max-age=${ maxAge };path=${ config.p || '/' }${
				config.d ? ';domain=' + config.d : ''
			};SameSite=Lax${
				view.location.protocol === 'https:' ? ';Secure' : ''
			}`;
			
			doc.cookie = `${ oldName( COOKIE ) }=;max-age=0;path=${
				config.p || '/'
			}${ config.d ? ';domain=' + config.d : '' }`;
			view.fetch?.( config.r, {
				method: 'POST',
				keepalive: true,
				credentials: 'same-origin',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify( {
					id: next.id,
					action,
					version: config.v,
					snapshot: config.h,
					categories: next.categories,
					denied: next.denied,
					url: view.location.pathname,
				} ),
			} ).catch( () => {} );
		}
		
		const revoked = Object.keys( config.s ).filter(
			( service ) =>
				allows( config, previous, service ) &&
				! allows( config, next, service )
		);
		if ( revoked.length ) {
			const names = matchingCookies(
				doc.cookie,
				revoked.flatMap( ( service ) => config.k[ service ] ?? [] )
			);
			const host = view.location.hostname.split( '.' );
			for ( const name of names ) {
				for ( let i = 0; i < host.length - 1; i++ ) {
					for ( const domain of [
						'',
						';domain=.' + host.slice( i ).join( '.' ),
					] ) {
						doc.cookie = `${ name }=;max-age=0;path=/${ domain }`;
					}
				}
			}
			if ( config.l && ! preview ) {
				notifyGoogle( view, next );
				notifyOthers( view, next );
				view.location.reload();
				return;
			}
		}
		apply( view, config, next );
	};

	const make = ( categories: string[], denied: string[] = [] ): Choice => ( {
		version: config.v,
		id: choice?.id || newId( view ),
		time: Math.floor( Date.now() / 1000 ),
		categories,
		denied,
	} );

	const openPrefs = () => {
		if ( ! prefs ) {
			return;
		}
		opener = doc.activeElement as HTMLElement | null;
		syncSwitches();
		if ( ! prefs.open ) {
			prefs.showModal();
		}
	};

	const api: ConsentApi = {
		get: () => choice,
		has: ( serviceOrCategory ) =>
			allows( config, choice, serviceOrCategory ),
		open: openPrefs,
		accept: () => save( make( [ ...config.c ] ), 'accept' ),
		reject: () => save( make( [] ), 'reject' ),
	};

	doc.addEventListener( 'click', ( event ) => {
		const target = event.target as HTMLElement;
		const control = target.closest< HTMLElement >(
			'[data-zz-consent-action], [data-zz-consent-accept], a[href$="#zz-consent"]'
		);
		if ( ! control ) {
			return;
		}
		event.preventDefault();
		const service = control.dataset.zzConsentAccept;
		if ( service ) {
			save(
				grantService( config, choice ?? make( [] ), service ),
				'custom'
			);
			return;
		}
		switch ( control.dataset.zzConsentAction ?? 'open' ) {
			case 'accept':
				api.accept();
				break;
			case 'reject':
				api.reject();
				break;
			case 'save': {
				const categories = Array.from(
					prefs?.querySelectorAll< HTMLInputElement >(
						'[data-zz-consent-category]:checked'
					) ?? []
				).map( ( input ) => input.dataset.zzConsentCategory ?? '' );
				const denied = Array.from(
					prefs?.querySelectorAll< HTMLInputElement >(
						'[data-zz-consent-service]:not(:checked)'
					) ?? []
				).map( ( input ) => input.dataset.zzConsentService ?? '' );
				save( make( categories, denied ), 'custom' );
				break;
			}
			case 'close':
				prefs?.close();
				break;
			default:
				openPrefs();
		}
	} );

	prefs?.addEventListener( 'change', ( event ) => {
		const input = event.target as HTMLInputElement;
		const category = input.dataset.zzConsentCategory;
		if ( category ) {
			prefs
				.querySelectorAll< HTMLInputElement >(
					`[data-zz-consent-service][data-zz-category="${ category }"]`
				)
				.forEach( ( service ) => ( service.checked = input.checked ) );
			input.indeterminate = false;
		} else if ( input.dataset.zzCategory ) {
			updateCategory( input.dataset.zzCategory );
		}
	} );
	prefs?.addEventListener( 'close', () => opener?.focus?.() );

	if ( choice ) {
		show( float, true );
	} else {
		show( banner, true );
	}
	apply( view, config, choice );
	syncSwitches();
	view.blubiqConsent = api;
	return api;
}

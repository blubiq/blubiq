



import apiFetch from '@wordpress/api-fetch';
import { __ } from '../i18n';
import type {
	BannerSettings,
	BrowserPage,
	Catalog,
	ConsentLogRow,
	ConsentReport,
	CustomService,
	DescribedCookie,
	LegalDocument,
	PrefillItem,
	PrivacyState,
	ScanResult,
	Settings,
	Snapshot,
	Withdrawal,
	WizardProgress,
} from './types';

const BASE = '/blubiq/v1/privacy';

 
export function withQuery(
	path: string,
	query: Record< string, unknown >
): string {
	const params = new URLSearchParams();
	for ( const [ key, value ] of Object.entries( query ) ) {
		if ( value !== undefined && value !== null && value !== '' ) {
			params.set( key, String( value ) );
		}
	}
	const search = params.toString();
	return search ? `${ path }?${ search }` : path;
}

const get = < T >( path: string, query: Record< string, unknown > = {} ) =>
	apiFetch< T >( { path: withQuery( `${ BASE }${ path }`, query ) } );

const post = < T >( path: string, data: Record< string, unknown > = {} ) =>
	apiFetch< T >( { path: `${ BASE }${ path }`, method: 'POST', data } );

export type ServiceAction =
	| {
			action: 'add' | 'dismiss' | 'remove' | 'restore' | 'delete';
			service: string;
	  }
	| { action: 'use-many'; services: string[] }
	| { action: 'category'; service: string; category: string }
	| { action: 'custom'; service?: string; custom: Partial< CustomService > }
	| {
			action: 'cookies';
			cookies: Record< string, Partial< DescribedCookie > >;
	  };

export const privacyApi = {
	state: () => get< PrivacyState >( '/settings' ),
	




	save: (
		settings: Partial< Record< keyof Settings, unknown > >,
		step?: string
	) =>
		post< PrivacyState >(
			'/settings',
			step ? { settings, step } : { settings }
		),
	prefill: () =>
		post< {
			filled: number;
			items?: PrefillItem[];
			state: PrivacyState;
		} >( '/prefill' ),
	wizard: ( body: {
		done?: boolean;
		step?: string;
		completed?: string[];
		closed?: boolean;
	} ) =>
		post< { done: string; progress: WizardProgress } >( '/wizard', body ),
	services: ( change: ServiceAction ) =>
		post< PrivacyState >(
			'/services',
			change as Record< string, unknown >
		),
	catalog: () => get< Catalog >( '/catalog' ),
	refreshCatalog: () => post< Catalog >( '/catalog/refresh' ),
	scanServer: () => post< ScanResult >( '/scan/server' ),
	scanBrowser: ( pages: BrowserPage[] ) =>
		post< ScanResult >( '/scan', { pages } ),
	bannerPreview: ( banner: BannerSettings ) =>
		post< { html: string; css: string; tokens: string; fonts: string } >(
			'/banner/preview',
			{
				banner: banner as unknown as Record< string, unknown >,
			}
		),
	createMissing: () =>
		post< { created: number; documents: LegalDocument[] } >(
			'/documents/create-missing'
		),
	regenerate: () =>
		post< { changed: string[]; documents: LegalDocument[] } >(
			'/documents/regenerate'
		),
	document: ( id: string, language = '' ) =>
		get< {
			id: string;
			title: string;
			html: string;
			 
			generated?: string;
			 
			custom?: string | null;
			outdated?: boolean;
			versions: Array< { id: number; created_at: string } >;
		} >( `/documents/${ id }`, language ? { language } : {} ),
	 
	saveCustom: ( doc: string, html: string, language = '' ) =>
		post< { documents: LegalDocument[] } >( `/documents/${ doc }/custom`, {
			html,
			language,
		} ),
	 
	deleteCustom: ( doc: string, language = '' ) =>
		apiFetch< { documents: LegalDocument[] } >( {
			path: withQuery( `${ BASE }/documents/${ doc }/custom`, {
				language,
			} ),
			method: 'DELETE',
		} ),
	 
	keepCustom: ( doc: string, language = '' ) =>
		post< { documents: LegalDocument[] } >(
			`/documents/${ doc }/custom/keep`,
			{ language }
		),
	version: ( id: number ) =>
		get< { doc: string; title: string; createdAt: string; html: string } >(
			`/documents/versions/${ id }`
		),
	page: ( doc: string, body: { pageId?: number; unlink?: boolean } = {} ) =>
		post< { pageId: number; url: string; documents: LegalDocument[] } >(
			`/documents/${ doc }/page`,
			body
		),
	 
	translateExtra: ( doc: string, language: string ) =>
		post< { text: string } >( '/extras/translate', { doc, language } ),
	menu: ( menuId: number ) =>
		post< { added: number } >( '/menu', { menuId } ),
	report: ( from: string, to: string ) =>
		get< ConsentReport >( '/consents/report', { from, to } ),
	consents: ( filters: Record< string, string >, page: number, per = 50 ) =>
		get< { items: ConsentLogRow[]; total: number } >( '/consents', {
			...filters,
			page,
			per,
		} ),
	exportConsents: ( filters: Record< string, string > ) =>
		get< { filename: string; csv: string } >( '/consents/export', filters ),
	snapshot: ( id: string ) =>
		get< Snapshot >( `/consents/snapshots/${ id }` ),
	withdrawals: ( page: number, per = 50 ) =>
		get< {
			items: Withdrawal[];
			total: number;
			requests: {
				pending: number;
				confirmed: number;
				exportUrl: string;
				eraseUrl: string;
			};
		} >( '/withdrawals', { page, per } ),
};

 
export const errorMessage = ( error: unknown, fallback: string ): string => {
	const { code, message } = ( error ?? {} ) as {
		code?: string;
		message?: string;
	};
	
	
	if ( code === 'internal_server_error' ) {
		return __(
			'Server error: the save failed. Details are in blubiq › Tools › System status.',
			'blubiq'
		);
	}
	const text = ( message ?? '' ).replace( /<[^>]*>/g, ' ' ).trim();
	return text.replace( /\s+/g, ' ' ) || fallback;
};







export function scanPage( url: string ): Promise< BrowserPage > {
	return new Promise( ( done ) => {
		const frame = document.createElement( 'iframe' );
		let ended = false;
		frame.setAttribute( 'aria-hidden', 'true' );
		frame.tabIndex = -1;
		frame.style.cssText =
			'position:absolute;left:-10000px;top:0;width:1280px;height:900px;border:0;visibility:hidden';
		const finish = () => {
			if ( ended ) {
				return;
			}
			ended = true;
			const out: BrowserPage = {
				url,
				cookies: [],
				local: [],
				session: [],
				resources: [],
			};
			try {
				const win = frame.contentWindow as Window;
				out.cookies = win.document.cookie
					.split( ';' )
					.map( ( part ) => part.split( '=' )[ 0 ].trim() )
					.filter( Boolean );
				out.local = Object.keys( win.localStorage );
				out.session = Object.keys( win.sessionStorage );
				out.resources = win.performance
					.getEntriesByType( 'resource' )
					.map( ( entry ) => entry.name );
			} catch {}
			frame.remove();
			done( out );
		};
		
		frame.onload = () => window.setTimeout( finish, 6000 );
		window.setTimeout( finish, 25000 );
		frame.src = url;
		document.body.appendChild( frame );
	} );
}

 
export const scanUrl = ( url: string, token: string ): string =>
	`${ url }${ url.includes( '?' ) ? '&' : '?' }blubiq-cookie-scan=${ encodeURIComponent(
		token
	) }`;

 
export function download( filename: string, text: string, type: string ) {
	
	const blob = new Blob( [ '﻿', text ], { type } );
	const link = document.createElement( 'a' );
	link.href = URL.createObjectURL( blob );
	link.download = filename;
	document.body.appendChild( link );
	link.click();
	link.remove();
	window.setTimeout( () => URL.revokeObjectURL( link.href ), 1000 );
}

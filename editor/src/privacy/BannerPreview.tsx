









import { useState } from 'react';
import { __ } from '../i18n';
import { Button } from '@wordpress/components';
import { privacyApi } from './api';
import { bannerStyleVars, floatStyleVars, offsetVars } from './appearance';
import { PvSwitch } from './AppearanceControls';
import { bannerShape } from './format';
import { PIcon } from './icons';
import { LiveFrame, useLivePreview } from './LiveFrame';
import type { BannerSettings, Category } from './types';

type Device = 'desktop' | 'mobile';

 
export type PreviewView = 'banner' | 'prefs';

const WIDTH: Record< Device, number > = { desktop: 1280, mobile: 390 };
const HEIGHT: Record< Device, number > = { desktop: 800, mobile: 780 };

 
const FAKE_PAGE = `<div class="pv-page" aria-hidden="true">
<header><span class="pv-logo"></span><nav><i></i><i></i><i></i><i></i></nav></header>
<section class="pv-hero"><b></b><b class="pv-short"></b><p></p><p></p><span class="pv-btn"></span></section>
<section class="pv-cards"><div></div><div></div><div></div></section>
<section class="pv-text"><p></p><p></p><p class="pv-short"></p><p></p><p></p></section>
</div>`;

const PAGE_CSS = `
html,body{margin:0;min-height:100%;background:#f4f5f7}
.pv-page{font-family:system-ui,sans-serif}
.pv-page header{display:flex;align-items:center;justify-content:space-between;padding:22px 6%;background:#fff;border-bottom:1px solid #e6e7eb}
.pv-logo{width:120px;height:26px;border-radius:8px;background:#d2d4da}
.pv-page nav{display:flex;gap:18px}.pv-page nav i{width:64px;height:12px;border-radius:6px;background:#e6e7eb}
.pv-hero{padding:72px 6% 56px;display:grid;gap:16px;max-width:780px}
.pv-hero b{height:42px;border-radius:10px;background:#d2d4da}.pv-hero b.pv-short{width:60%}
.pv-hero p,.pv-text p{height:14px;margin:0;border-radius:7px;background:#e1e3e8}
.pv-btn{width:170px;height:46px;border-radius:12px;background:#c4c7ce;margin-top:10px}
.pv-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;padding:0 6% 48px}
.pv-cards div{height:180px;border-radius:16px;background:#fff;border:1px solid #e6e7eb}
.pv-text{display:grid;gap:14px;padding:0 6% 120px;max-width:900px}.pv-text .pv-short{width:55%}
@media (max-width:600px){.pv-page nav{display:none}.pv-cards{grid-template-columns:1fr}.pv-cards div{height:120px}}
[data-zz-consent-action]{cursor:pointer}
`;

 
const BANNER_CSS = '#zz-consent[hidden]{display:flex!important}';

 
const DONE_CSS = '.zz-consent-float[hidden]{display:grid!important}';

const PREFS_CSS = `.pv-backdrop{position:fixed;inset:0;z-index:2147483000;background:rgb(0 0 0 / 45%)}
#zz-consent-preferences[open]{position:fixed;inset:0;z-index:2147483001;margin:auto}
#zz-consent-preferences.zz-consent-prefs--left[open]{margin:0}
#zz-consent-preferences.zz-consent-prefs--right[open]{margin:0 0 0 auto}`;

 
export type PreviewStage = 'banner' | 'prefs' | 'done';

 
export function previewDocument(
	html: string,
	css: string,
	tokens: string,
	fonts: string,
	stage: PreviewStage | boolean
): string {
	
	let shown: PreviewStage = 'banner';
	if ( typeof stage === 'string' ) {
		shown = stage;
	} else if ( stage ) {
		shown = 'prefs';
	}
	const links = [ fonts, css ]
		.filter( Boolean )
		.map( ( href ) => `<link rel="stylesheet" href="${ href }">` )
		.join( '' );
	
	
	let body = html;
	if ( shown !== 'banner' ) {
		body = body.replace(
			/<div id="zz-consent"[\s\S]*?<\/section><\/div>/,
			''
		);
	}
	if ( shown === 'prefs' ) {
		body = body
			.replace(
				'<dialog id="zz-consent-preferences"',
				'<div class="pv-backdrop"></div><dialog open id="zz-consent-preferences"'
			)
			
			.replace(
				'<code data-zz-consent-id>—</code>',
				'<code data-zz-consent-id>1b4e28ba-2fa1-11d2-883f-0016d3cca427</code>'
			);
	}
	const extra = {
		banner: BANNER_CSS,
		prefs: PREFS_CSS,
		done: DONE_CSS,
	}[ shown ];
	return `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${ links }<style>${ tokens }${ PAGE_CSS }${ extra }</style></head><body>${ FAKE_PAGE }${ body }</body></html>`;
}









export function patchBanner( doc: Document, banner: BannerSettings ): void {
	const theme = `zz-consent--style-${ banner.style }`;
	const box = doc.getElementById( 'zz-consent' );
	if ( box ) {
		box.className = [
			'zz-consent',
			`zz-consent--${ bannerShape( banner.placement ) }`,
			`zz-consent--${ banner.placement }`,
			theme,
		].join( ' ' );
		box.setAttribute( 'style', bannerStyleVars( banner ) );
	}
	const prefs = doc.getElementById( 'zz-consent-preferences' );
	if ( prefs ) {
		prefs.className = `zz-consent-prefs zz-consent-prefs--${ banner.prefsPosition } ${ theme }`;
		prefs.setAttribute( 'style', bannerStyleVars( banner, true ) );
	}
	
	const float = doc.querySelector< HTMLElement >( '.zz-consent-float' );
	if ( float ) {
		const moved = offsetVars( banner.floatingOffset, '--zz-cf', '1rem' );
		float.className = [
			'zz-consent-float',
			`zz-consent-float--${ banner.floatingPosition }`,
			...( moved ? [ 'zz-consent-float--moved' ] : [] ),
			...( false === banner.floatingMobile
				? [ 'zz-consent-float--no-mobile' ]
				: [] ),
			theme,
		].join( ' ' );
		float.setAttribute(
			'style',
			[ bannerStyleVars( banner ), moved, floatStyleVars( banner ) ]
				.filter( Boolean )
				.join( ';' )
		);
	}
	
	doc.querySelectorAll< HTMLElement >( '.zz-consent-cat' ).forEach(
		( section ) => {
			const own =
				banner.categoryTexts?.[
					section.dataset.zzCategory as Category
				];
			const heading = section.querySelector( 'h3' );
			const text = section.querySelector( '.zz-consent-cat__text' );
			if ( own?.title && heading ) {
				heading.textContent = own.title;
			}
			if ( own?.text && text ) {
				text.textContent = own.text;
			}
		}
	);
	const texts: Array< [ string, string | undefined, string ] > = [
		[ 'accept', banner.acceptLabel, __( 'Accept all', 'blubiq' ) ],
		[ 'reject', banner.rejectLabel, __( 'Reject all', 'blubiq' ) ],
		[ 'customize', banner.customizeLabel, __( 'Customize', 'blubiq' ) ],
		[ 'save', banner.saveLabel, __( 'Save choices', 'blubiq' ) ],
	];
	for ( const [ action, label, fallback ] of texts ) {
		doc.querySelectorAll< HTMLElement >(
			`.zz-consent__button[data-zz-consent-action="${ action }"]`
		).forEach( ( button ) => {
			button.textContent = label || fallback;
		} );
	}
	const title = doc.getElementById( 'zz-consent-title' );
	if ( title && banner.title ) {
		title.textContent = banner.title;
	}
	const prefsTitle = doc.getElementById( 'zz-consent-prefs-title' );
	if ( prefsTitle && banner.prefsTitle ) {
		prefsTitle.textContent = banner.prefsTitle;
	}
}

 
const wired = new WeakSet< Document >();









export function BannerPreview( {
	banner,
	view: shownView,
	onView,
}: {
	banner: BannerSettings;
	view?: PreviewView;
	onView?: ( view: PreviewView ) => void;
} ) {
	const [ device, setDevice ] = useState< Device >( 'desktop' );
	const [ ownView, setOwnView ] = useState< PreviewView >( 'banner' );
	
	const [ done, setDone ] = useState( false );
	const view = shownView ?? ownView;
	const setView = ( next: PreviewView ) => {
		setOwnView( next );
		onView?.( next );
	};
	const { data, loading, failed } = useLivePreview(
		privacyApi.bannerPreview,
		banner
	);

	let stage: PreviewStage = 'banner';
	if ( view === 'prefs' ) {
		stage = 'prefs';
	} else if ( done ) {
		stage = 'done';
	}
	const html = data
		? previewDocument( data.html, data.css, data.tokens, data.fonts, stage )
		: null;

	
	const act = ( action: string ) => {
		switch ( action ) {
			case 'accept':
			case 'reject':
			case 'save':
				setDone( true );
				setView( 'banner' );
				break;
			case 'customize':
			case 'open':
				setView( 'prefs' );
				break;
			case 'close':
				setView( 'banner' );
				break;
		}
	};

	return (
		<div className="zz-pv-preview">
			<div className="zz-pv-preview__bar zz-pv-preview__bar--three">
				<PvSwitch
					items={ [
						[ 'banner', __( 'Banner', 'blubiq' ), 'cookie' ],
						[ 'prefs', __( 'Preferences', 'blubiq' ), 'sliders' ],
					] }
					value={ view }
					onChange={ setView }
					label={ __( 'What to show', 'blubiq' ) }
				/>
				<span className="zz-pv-preview__middle">
					{ done && view === 'banner' && (
						<Button
							variant="secondary"
							size="compact"
							className="zz-pv-preview__again zz-view-in"
							icon={ <PIcon name="cookie" size={ 15 } /> }
							onClick={ () => setDone( false ) }
						>
							{ __( 'Show banner', 'blubiq' ) }
						</Button>
					) }
				</span>
				<PvSwitch
					items={ [
						[ 'desktop', __( 'Desktop', 'blubiq' ), 'monitor' ],
						[ 'mobile', __( 'Phone', 'blubiq' ), 'smartphone' ],
					] }
					value={ device }
					onChange={ setDevice }
					label={ __( 'Device', 'blubiq' ) }
				/>
			</div>
			<LiveFrame
				html={ html }
				width={ WIDTH[ device ] }
				height={ HEIGHT[ device ] }
				device={ device }
				loading={ loading }
				failed={ failed }
				title={ __( 'Banner preview', 'blubiq' ) }
				patch={ ( doc ) => patchBanner( doc, banner ) }
				patchKey={ JSON.stringify( banner ) }
				onFrame={ ( doc ) => {
					( doc as Document & { zzAct?: typeof act } ).zzAct = act;
					if ( wired.has( doc ) ) {
						return;
					}
					wired.add( doc );
					doc.addEventListener( 'click', ( event ) => {
						const target = event.target as Element | null;
						
						if ( target?.closest( 'a' ) ) {
							event.preventDefault();
						}
						const button = target?.closest< HTMLElement >(
							'[data-zz-consent-action]'
						);
						if ( button ) {
							event.preventDefault();
							(
								doc as Document & {
									zzAct?: ( action: string ) => void;
								}
							 ).zzAct?.( button.dataset.zzConsentAction ?? '' );
						}
					} );
				} }
			/>
			<p className="zz-pv-preview__hint">
				{ done
					? __(
							'Simulated choice: click the cookie button to reopen the preferences.',
							'blubiq'
						)
					: __(
							'Try the buttons: Accept, Reject or the X close the banner, Customize opens the preferences.',
							'blubiq'
						) }
			</p>
		</div>
	);
}

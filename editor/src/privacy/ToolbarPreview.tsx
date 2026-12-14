








import { useState } from 'react';
import { __ } from '../i18n';
import { offsetVars, toolbarStyleVars } from './appearance';
import { PvSwitch } from './AppearanceControls';
import { LiveFrame, useLivePreview } from './LiveFrame';
import { toolbarApi, type ToolbarPreviewData } from './toolbarApi';
import type { ToolbarSettings } from './types';

type Device = 'desktop' | 'mobile';

const WIDTH: Record< Device, number > = { desktop: 1024, mobile: 390 };
const HEIGHT: Record< Device, number > = { desktop: 760, mobile: 780 };

 
const FAKE_PAGE = `<div class="pv-page" aria-hidden="true">
<header><span class="pv-logo"></span><nav><i></i><i></i><i></i></nav></header>
<section class="pv-hero"><b></b><b class="pv-short"></b><p></p><p></p><span class="pv-btn"></span></section>
<section class="pv-cards"><div></div><div></div><div></div></section>
<section class="pv-text"><p></p><p></p><p class="pv-short"></p><p></p></section>
</div>`;

const PAGE_CSS = `
html,body{margin:0;min-height:100%;background:#f4f5f7}
.pv-page{font-family:system-ui,sans-serif}
.pv-page header{display:flex;align-items:center;justify-content:space-between;padding:22px 6%;background:#fff;border-bottom:1px solid #e6e7eb}
.pv-logo{width:120px;height:26px;border-radius:8px;background:#d2d4da}
.pv-page nav{display:flex;gap:18px}.pv-page nav i{width:64px;height:12px;border-radius:6px;background:#e6e7eb}
.pv-hero{padding:64px 6% 48px;display:grid;gap:16px;max-width:720px}
.pv-hero b{height:40px;border-radius:10px;background:#d2d4da}.pv-hero b.pv-short{width:60%}
.pv-hero p,.pv-text p{height:14px;margin:0;border-radius:7px;background:#e1e3e8}
.pv-btn{width:170px;height:46px;border-radius:12px;background:#c4c7ce;margin-top:10px}
.pv-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;padding:0 6% 40px}
.pv-cards div{height:160px;border-radius:16px;background:#fff;border:1px solid #e6e7eb}
.pv-text{display:grid;gap:14px;padding:0 6% 120px;max-width:820px}.pv-text .pv-short{width:55%}
@media (max-width:600px){.pv-page nav{display:none}.pv-cards{grid-template-columns:1fr}.pv-cards div{height:110px}}
`;

 
const CLOSED_CSS = '#zz-a11y-panel{display:none!important}';

 
export function toolbarDocument(
	data: ToolbarPreviewData,
	open: boolean
): string {
	const links = [ data.fonts, data.css ]
		.filter( Boolean )
		.map( ( href ) => `<link rel="stylesheet" href="${ href }">` )
		.join( '' );
	
	const html = data.html.replace(
		'data-zz-a11y-action="speak" hidden',
		'data-zz-a11y-action="speak"'
	);
	return `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${ links }<style>${
		data.tokens
	}${ PAGE_CSS }${
		open ? '' : CLOSED_CSS
	}</style></head><body>${ FAKE_PAGE }${ html }</body></html>`;
}









export function patchToolbar( doc: Document, toolbar: ToolbarSettings ): void {
	const root = doc.getElementById( 'zz-a11y' );
	if ( ! root ) {
		return;
	}
	const keep = Array.from( root.classList ).filter(
		( name ) =>
			! /^zz-a11y--(top|middle|bottom)-(left|right)$/.test( name ) &&
			! /^zz-a11y--(small|medium|large)$/.test( name ) &&
			name !== 'zz-a11y--no-mobile' &&
			name !== 'zz-a11y--moved'
	);
	
	const moved = offsetVars(
		toolbar.offset,
		'--zz-a11y-off',
		'var(--zz-a11y-edge)'
	);
	root.className = [
		...keep,
		`zz-a11y--${ toolbar.position }`,
		`zz-a11y--${ toolbar.size }`,
		...( toolbar.mobile ? [] : [ 'zz-a11y--no-mobile' ] ),
		...( moved ? [ 'zz-a11y--moved' ] : [] ),
	].join( ' ' );
	root.setAttribute(
		'style',
		[ toolbarStyleVars( toolbar ), moved ].filter( Boolean ).join( ';' )
	);
}

 
const wired = new WeakSet< Document >();

export function ToolbarPreview( { toolbar }: { toolbar: ToolbarSettings } ) {
	const [ device, setDevice ] = useState< Device >( 'desktop' );
	const [ view, setView ] = useState< 'panel' | 'button' >( 'panel' );
	const { data, loading, failed } = useLivePreview(
		toolbarApi.preview,
		toolbar
	);
	const hidden = device === 'mobile' && ! toolbar.mobile;
	
	const act = ( target: Element ) => {
		if ( target.closest( '.zz-a11y__toggle' ) ) {
			setView( ( now ) => ( now === 'panel' ? 'button' : 'panel' ) );
		} else if ( target.closest( '[data-zz-a11y-action="close"]' ) ) {
			setView( 'button' );
		}
	};

	return (
		<div className="zz-pv-preview">
			<div className="zz-pv-preview__bar">
				<PvSwitch
					items={ [
						[ 'panel', __( 'Panel', 'blubiq' ), 'sliders' ],
						[ 'button', __( 'Button', 'blubiq' ), 'accessibility' ],
					] }
					value={ view }
					onChange={ setView }
					label={ __( 'What to show', 'blubiq' ) }
				/>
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
				html={ data ? toolbarDocument( data, view === 'panel' ) : null }
				width={ WIDTH[ device ] }
				height={ HEIGHT[ device ] }
				device={ device }
				loading={ loading }
				failed={ failed }
				title={ __( 'Accessibility tools preview', 'blubiq' ) }
				patch={ ( doc ) => patchToolbar( doc, toolbar ) }
				patchKey={ JSON.stringify( toolbar ) }
				onFrame={ ( doc ) => {
					( doc as Document & { zzAct?: typeof act } ).zzAct = act;
					if ( wired.has( doc ) ) {
						return;
					}
					wired.add( doc );
					doc.addEventListener( 'click', ( event ) => {
						const target = event.target as Element | null;
						if ( ! target ) {
							return;
						}
						if ( target.closest( 'a' ) ) {
							event.preventDefault();
						}
						(
							doc as Document & {
								zzAct?: ( el: Element ) => void;
							}
						 ).zzAct?.( target );
					} );
				} }
			/>
			{ hidden && (
				<p className="zz-pv-note">
					{ __(
						'On phones the tools don’t appear: turn on “Show on phones too”.',
						'blubiq'
					) }
				</p>
			) }
		</div>
	);
}

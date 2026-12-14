




import { tokensToCss, type Tokens } from '../../../schema/tokens-css';
import defaultTokens from '../../../library/kits/default/tokens.json';
import { LIVE_DRAG_CSS } from './liveDrag';
import { LIVE_INSERT_CSS } from './liveInsert';
import { refreshMotion } from './sync';
import { conditionsMarkCss } from './conditionsMark';
import { HOST_PREVIEW_CSS, watchHostPreviews } from '../host/hostPreview';
import { PLACEHOLDER_CSS } from './placeholders';

const STYLE_ID = 'zz-editor-frame-style';
 
export const EDITOR_CLASS = 'zz-is-editor';
 
export const PREVIEW_CLASS = 'zz-is-preview';
 
export const ADD_SECTION_SPACE = 96;
export const TOKENS_STYLE_ID = 'zz-editor-default-tokens';

function hasTokens( doc: Document ): boolean {
	const view = doc.defaultView;
	return (
		!! view &&
		view
			.getComputedStyle( doc.documentElement )
			.getPropertyValue( '--zz-color-primary' )
			.trim() !== ''
	);
}







const CSS = `
#wpadminbar { display: none !important; }
[data-zz-type="page"]::after { content: ""; display: block; height: ${ ADD_SECTION_SPACE }px; }
/* Pagina che finisce con un footer: lo spazio sta sopra il footer (ZB-297, canvas/addSpace.ts). */
[data-zz-add-space] { display: block; height: ${ ADD_SECTION_SPACE }px; }
[data-zz-type="page"]:has(> [data-zz-add-space])::after { display: none; }
/* La barra non c'è, quindi neanche il suo spazio: WordPress lascia 32 px in questa variabile e l'header fisso o sovrapposto (runtime header.css) li userebbe come distanza dall'alto. */
html { margin-top: 0 !important; --wp-admin--admin-bar--height: 0px !important; }
[data-zz-id] { cursor: default; }
/* Testo in modifica (ZB-1851): il cursore da testo anche su pulsanti e link, la parola si sceglie col doppio clic; le immagini nel testo si cliccano (ZB-1850). */
[contenteditable="true"], [contenteditable="true"] * { cursor: text !important; -webkit-user-select: text !important; user-select: text !important; }
[contenteditable="true"] img { cursor: pointer !important; }
html.zz-is-dragging, html.zz-is-dragging * { cursor: grabbing !important; user-select: none !important; }
.zz-global { display: block !important; position: relative; }
.zz-global > * { pointer-events: none; }
.zz-global:empty { min-height: 96px; outline: 1px dashed #a184ce; outline-offset: -8px; }
/* Eliminato: sparisce subito, mentre il server salva (ZB-1064). */
[data-zz-removing] { display: none !important; }
/* Sezioni e contenitori vuoti (es. appena aggiunti dal pannello Widget): visibili e selezionabili.
   Sfondo e separatori (ZB-242, ZB-243) non contano come contenuto. */
.zz-section__inner:empty, [data-zz-type="container"]:not(:has(> :not(.zz-bg, .zz-shape))) { min-height: 80px; outline: 1px dashed #a184ce; outline-offset: -4px; }
/* Componenti del negozio senza WooCommerce: nel sito niente, qui l'avviso scritto dal server. */
[data-zz-no-video]::before { content: attr(data-zz-no-video); display: grid; min-height: 120px; place-items: center; padding: 16px; outline: 1px dashed #a184ce; outline-offset: -4px; background: #f8f8f4; color: #31264b; font: 14px/1.4 system-ui, sans-serif; text-align: center; }
[data-zz-no-shop]::before { content: attr(data-zz-no-shop); display: block; padding: 16px; outline: 1px dashed #a184ce; outline-offset: -4px; background: #f8f8f4; color: #31264b; font: 14px/1.4 system-ui, sans-serif; }
/* Nascosto all'inizio dalle interazioni (ZB-1429): qui si vede, tratteggiato e più chiaro (runtime elements.css). */
html:not(.zz-ix-testing) .zz-ix-hidden { outline: 1px dashed #a184ce; outline-offset: -4px; opacity: 0.6; }
/* Scelta di un elemento per un'interazione (interactions/canvas.ts): mirino e tratteggio sull'elemento sotto il mouse. */
html.zz-ix-picking, html.zz-ix-picking * { cursor: crosshair !important; }
html.zz-ix-picking [data-zz-id]:hover { outline: 2px dashed #a184ce !important; outline-offset: -2px; }
/* Anteprima (pannello dei widget chiuso, ZB-957): la pagina come sul sito, senza gli aiuti dell'editor. */
html.${ PREVIEW_CLASS } [data-zz-type="page"]::after, html.${ PREVIEW_CLASS } [data-zz-add-space] { display: none; }
html.${ PREVIEW_CLASS } .zz-global:empty, html.${ PREVIEW_CLASS } .zz-section__inner:empty, html.${ PREVIEW_CLASS } [data-zz-type="container"] { outline: none; }
/* Niente anello di fuoco nel canvas (ZB-1408): il testo in modifica (contenteditable), i pulsanti, i link, i campi, i summary e l'indice
   prendono il fuoco al clic e il bordo del sito (runtime elements.css, tema) o del browser sembrerebbe una selezione di WordPress.
   Sul sito resta, solo da tastiera (:focus-visible). Bordi e ombre scelti nello stile non sono outline e restano. */
html.${ EDITOR_CLASS } :is(:focus, :focus-visible) { outline: none !important; }
/* Trascinamento dal vivo (ZB-285, ZB-286): copia, buco, riquadro di arrivo, anteprima dal pannello. */
${ LIVE_DRAG_CSS }${ LIVE_INSERT_CSS }${ conditionsMarkCss( PREVIEW_CLASS ) }${ HOST_PREVIEW_CSS }
/* Segnaposto {{nome}} mentre si modifica (ZB-2126, canvas/placeholders.ts). */
${ PLACEHOLDER_CSS }
html.${ PREVIEW_CLASS } .zz-host__placeholder { outline: none; }`;

export function prepareFrame( doc: Document ): () => void {
	
	doc.documentElement.classList.add( EDITOR_CLASS );
	
	doc.body?.classList.remove( 'admin-bar' );
	if ( ! doc.getElementById( STYLE_ID ) ) {
		const style = doc.createElement( 'style' );
		style.id = STYLE_ID;
		style.textContent = CSS;
		doc.head.appendChild( style );
	}

	if ( ! hasTokens( doc ) && ! doc.getElementById( TOKENS_STYLE_ID ) ) {
		const tokens = doc.createElement( 'style' );
		tokens.id = TOKENS_STYLE_ID;
		tokens.textContent = tokensToCss( defaultTokens as unknown as Tokens );
		doc.head.prepend( tokens );
	}

	
	refreshMotion( doc );

	const blockLinks = ( event: Event ) => {
		const target = event.target as Element | null;
		if ( target?.closest?.( 'a[href]' ) ) {
			event.preventDefault();
		}
	};
	const blockSubmit = ( event: Event ) => event.preventDefault();

	doc.addEventListener( 'click', blockLinks, true );
	doc.addEventListener( 'submit', blockSubmit, true );
	
	const stopHostPreviews = watchHostPreviews( doc );

	return () => {
		doc.removeEventListener( 'click', blockLinks, true );
		doc.removeEventListener( 'submit', blockSubmit, true );
		stopHostPreviews();
	};
}






export function canvasNode( id: string ): HTMLElement | null {
	const frame =
		document.querySelector< HTMLIFrameElement >( '.zz-canvas__frame' );
	return (
		frame?.contentDocument?.querySelector< HTMLElement >(
			`[data-zz-id="${ window.CSS.escape( id ) }"]`
		) ?? null
	);
}

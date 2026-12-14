





import { __, _x } from '../i18n';

export interface CodeDoc {
	 
	name: string;
	 
	code: string;
	 
	text: string;
	 
	url?: string;
}

export interface CodeGuide {
	title: string;
	 
	url: string;
	source: string;
	docs: CodeDoc[];
}

const MDN = 'https://developer.mozilla.org/it/docs/Web';

const tag = ( name: string, code: string, text: string, ref = name ) => ( {
	name,
	code,
	text,
	url: `${ MDN }/HTML/Element/${ ref }`,
} );

const css = ( name: string, code: string, text: string, ref: string ) => ( {
	name,
	code,
	text,
	url: `${ MDN }/CSS/${ ref }`,
} );

 
const js = ( name: string, code: string, text: string, ref: string ) => ( {
	name,
	code,
	text,
	url: ref.startsWith( 'API/' )
		? `${ MDN }/${ ref }`
		: `${ MDN }/JavaScript/Reference/${ ref }`,
} );

function html(): CodeGuide {
	return {
		title: __( 'HTML guide', 'blubiq' ),
		url: `${ MDN }/HTML/Element`,
		source: 'MDN Web Docs',
		docs: [
			tag(
				__( 'Paragraph', 'blubiq' ),
				'<p>Testo</p>',
				__(
					'A block of text; two paragraphs have space between them.',
					'blubiq'
				),
				'p'
			),
			tag(
				__( 'Line break (new line)', 'blubiq' ),
				'Prima riga<br>Seconda riga',
				__(
					'Breaks the line within the same paragraph. It is also written <br />.',
					'blubiq'
				),
				'br'
			),
			tag(
				__( 'Title', 'blubiq' ),
				'<h2>Titolo</h2>',
				__(
					'Headings from the most important (h1, one per page) to the least important (h6).',
					'blubiq'
				),
				'Heading_Elements'
			),
			tag(
				__( 'Bold', 'blubiq' ),
				'<strong>importante</strong>',
				__( 'Important text, in bold.', 'blubiq' ),
				'strong'
			),
			tag(
				__( 'Italic', 'blubiq' ),
				'<em>enfasi</em>',
				__( 'Text with emphasis, in italics.', 'blubiq' ),
				'em'
			),
			tag(
				__( 'Underline', 'blubiq' ),
				'<u>testo</u>',
				__( 'Underlined text.', 'blubiq' ),
				'u'
			),
			tag(
				__( 'Strikethrough', 'blubiq' ),
				'<s>prezzo vecchio</s>',
				__( 'Text no longer valid, struck through.', 'blubiq' ),
				's'
			),
			tag(
				__( 'Highlighted', 'blubiq' ),
				'<mark>parola</mark>',
				__( 'Text highlighted as with a marker.', 'blubiq' ),
				'mark'
			),
			tag(
				__( 'Link', 'blubiq' ),
				'<a href="https://esempio.it">Testo</a>',
				__( 'A link to another page or another site.', 'blubiq' ),
				'a'
			),
			tag(
				__( 'Link in a new tab', 'blubiq' ),
				'<a href="https://esempio.it" target="_blank" rel="noopener">Testo</a>',
				__( 'Opens the link in a new browser tab.', 'blubiq' ),
				'a'
			),
			tag(
				__( 'Link to an email or a phone', 'blubiq' ),
				'<a href="mailto:info@esempio.it">Scrivici</a>\n<a href="tel:+390612345678">Chiamaci</a>',
				__( 'Opens the mail program or the call.', 'blubiq' ),
				'a'
			),
			tag(
				__( 'Image', 'blubiq' ),
				'<img src="foto.jpg" alt="Descrizione" width="800" height="600">',
				__(
					'An image; alt describes the photo to those who cannot see it.',
					'blubiq'
				),
				'img'
			),
			tag(
				__( 'Bulleted list', 'blubiq' ),
				'<ul>\n  <li>Primo</li>\n  <li>Secondo</li>\n</ul>',
				__( 'A list with bullets.', 'blubiq' ),
				'ul'
			),
			tag(
				__( 'Numbered list', 'blubiq' ),
				'<ol>\n  <li>Primo</li>\n  <li>Secondo</li>\n</ol>',
				__( 'A list with numbers.', 'blubiq' ),
				'ol'
			),
			tag(
				__( 'Quote', 'blubiq' ),
				'<blockquote>Frase citata</blockquote>',
				__( 'A long quotation, in a separate block.', 'blubiq' ),
				'blockquote'
			),
			tag(
				__( 'Container (div)', 'blubiq' ),
				'<div class="riquadro">…</div>',
				__( 'A container with no meaning, to use with CSS.', 'blubiq' ),
				'div'
			),
			tag(
				__( 'Piece of text (span)', 'blubiq' ),
				'<span class="evidenza">parola</span>',
				__(
					'A piece of text within a line, to use with CSS.',
					'blubiq'
				),
				'span'
			),
			tag(
				__( 'Horizontal line', 'blubiq' ),
				'<hr>',
				__( 'A line that separates two parts.', 'blubiq' ),
				'hr'
			),
			tag(
				__( 'Table', 'blubiq' ),
				'<table>\n  <tr><th>Nome</th><th>Prezzo</th></tr>\n  <tr><td>Caffè</td><td>1 €</td></tr>\n</table>',
				__(
					'Data in rows (tr) and cells: th for headings, td for values.',
					'blubiq'
				),
				'table'
			),
			tag(
				__( 'Button', 'blubiq' ),
				'<button type="button">Clicca</button>',
				__( 'A button, usually with some JavaScript.', 'blubiq' ),
				'button'
			),
			tag(
				__( 'Video', 'blubiq' ),
				'<video src="video.mp4" controls></video>',
				__( 'A video with the browser’s controls.', 'blubiq' ),
				'video'
			),
			tag(
				__( 'YouTube video (iframe)', 'blubiq' ),
				'<iframe src="https://www.youtube.com/embed/ID" width="560" height="315" allowfullscreen></iframe>',
				__(
					'Shows a page from another site, such as a video or a map.',
					'blubiq'
				),
				'iframe'
			),
			tag(
				__( 'Open and close', 'blubiq' ),
				'<details>\n  <summary>Domanda</summary>\n  Risposta\n</details>',
				__( 'A block that opens with a click.', 'blubiq' ),
				'details'
			),
			tag(
				__( 'Module', 'blubiq' ),
				'<form action="/invia" method="post">…</form>',
				__(
					'A form to fill in; better to use blubiq’s Form widget.',
					'blubiq'
				),
				'form'
			),
			tag(
				__( 'Text field', 'blubiq' ),
				'<label for="nome">Nome</label>\n<input id="nome" type="text">',
				__( 'A field to fill in, with its label.', 'blubiq' ),
				'input'
			),
			tag(
				__( 'Script', 'blubiq' ),
				'<script>\n  console.log( "Ciao" );\n</script>',
				__( 'JavaScript code inside the HTML.', 'blubiq' ),
				'script'
			),
			tag(
				__( 'Style', 'blubiq' ),
				'<style>\n  .riquadro { padding: 20px; }\n</style>',
				__( 'CSS rules inside the HTML.', 'blubiq' ),
				'style'
			),
			{
				name: __( 'Comment', 'blubiq' ),
				code: '<!-- nota che non si vede -->',
				text: __(
					'A note in the code, which the page does not show.',
					'blubiq'
				),
				url: `${ MDN }/HTML/Comments`,
			},
			{
				name: __( 'Special characters', 'blubiq' ),
				code: '&amp;  &lt;  &gt;  &nbsp;  &copy;  &euro;',
				text: __(
					'To write &, <, >, the non-breaking space, © and €.',
					'blubiq'
				),
				url: `${ MDN }/HTML/Reference/Entities`,
			},
			{
				name: __( 'Class and ID', 'blubiq' ),
				code: '<div class="card evidenza" id="offerta">…</div>',
				text: __(
					'class gives one or more names for CSS; id is a unique name in the page (also for #offer links).',
					'blubiq'
				),
				url: `${ MDN }/HTML/Global_attributes`,
			},
		],
	};
}

function cssGuide(): CodeGuide {
	return {
		title: __( 'CSS guide', 'blubiq' ),
		url: `${ MDN }/CSS/Reference`,
		source: 'MDN Web Docs',
		docs: [
			css(
				__( 'Rule', 'blubiq' ),
				'.classe {\n  color: red;\n}',
				__(
					'A selector and, between the braces, the properties with their value.',
					'blubiq'
				),
				'Syntax'
			),
			css(
				__( 'This element (&)', 'blubiq' ),
				'& { padding: 20px; }\n&:hover { opacity: 0.8; }',
				__(
					'In the CSS of a blubiq element, & is the element itself.',
					'blubiq'
				),
				'Nesting_selector'
			),
			css(
				__( 'Text color', 'blubiq' ),
				'color: #31264b;',
				__(
					'Text color: name, hex, rgb() or a site color var(--zz-color-primary).',
					'blubiq'
				),
				'color'
			),
			css(
				__( 'Background color', 'blubiq' ),
				'background-color: var(--zz-color-surface);',
				__( 'Color behind the element.', 'blubiq' ),
				'background-color'
			),
			css(
				__( 'Background image', 'blubiq' ),
				'background: url(foto.jpg) center / cover no-repeat;',
				__(
					'Image behind the element, centered and covering it.',
					'blubiq'
				),
				'background'
			),
			css(
				__( 'Text size', 'blubiq' ),
				'font-size: 1.25rem;',
				__(
					'Size of the characters (rem: relative to the page’s text).',
					'blubiq'
				),
				'font-size'
			),
			css(
				__( 'Bold', 'blubiq' ),
				'font-weight: 700;',
				__( 'Weight of the characters, from 100 to 900.', 'blubiq' ),
				'font-weight'
			),
			css(
				__( 'Text alignment', 'blubiq' ),
				'text-align: center;',
				__( 'left, center, right or justify.', 'blubiq' ),
				'text-align'
			),
			css(
				__( 'Line height', 'blubiq' ),
				'line-height: 1.6;',
				__( 'Distance between the lines of text.', 'blubiq' ),
				'line-height'
			),
			css(
				__( 'Margin (outer space)', 'blubiq' ),
				'margin: 20px 0;',
				__(
					'Space outside the element: top and bottom, then right and left.',
					'blubiq'
				),
				'margin'
			),
			css(
				__( 'Padding (inner space)', 'blubiq' ),
				'padding: 16px 24px;',
				__( 'Space between the border and the content.', 'blubiq' ),
				'padding'
			),
			css(
				__( 'Width and height', 'blubiq' ),
				'width: 100%;\nmax-width: 600px;\nheight: 300px;',
				__(
					'Sizes of the element; max-width stops it from growing beyond.',
					'blubiq'
				),
				'width'
			),
			css(
				__( 'Border', 'blubiq' ),
				'border: 1px solid #e3e7e3;',
				__(
					'Thickness, style and color of the line around.',
					'blubiq'
				),
				'border'
			),
			css(
				__( 'Rounded corners', 'blubiq' ),
				'border-radius: 12px;',
				__(
					'Rounds the corners; half of the size makes a circle.',
					'blubiq'
				),
				'border-radius'
			),
			css(
				__( 'Shadow', 'blubiq' ),
				'box-shadow: 0 8px 24px rgb(0 0 0 / 0.12);',
				__( 'Shadow around the element.', 'blubiq' ),
				'box-shadow'
			),
			css(
				_x( 'Opacity', 'code docs, transparency', 'blubiq' ),
				'opacity: 0.6;',
				__( 'From 0 (invisible) to 1 (full).', 'blubiq' ),
				'opacity'
			),
			css(
				_x( 'Hide', 'infinitive, code docs', 'blubiq' ),
				'display: none;',
				__(
					'The element is not visible and takes up no space.',
					'blubiq'
				),
				'display'
			),
			css(
				__( 'In a row (flex)', 'blubiq' ),
				'display: flex;\ngap: 16px;\nalign-items: center;\njustify-content: space-between;',
				__(
					'Puts the children in a row, with space between them and aligned.',
					'blubiq'
				),
				'CSS_flexible_box_layout'
			),
			css(
				_x( 'Grid', 'code docs, with English term', 'blubiq' ),
				'display: grid;\ngrid-template-columns: repeat(3, 1fr);\ngap: 24px;',
				__( 'Puts the children in equal columns.', 'blubiq' ),
				'CSS_grid_layout'
			),
			css(
				__( 'Position', 'blubiq' ),
				'position: absolute;\ntop: 0;\nright: 0;',
				__(
					'Moves the element relative to the container with position: relative.',
					'blubiq'
				),
				'position'
			),
			css(
				__( 'Above or below the others', 'blubiq' ),
				'z-index: 10;',
				__(
					'With a position, the higher number sits on top.',
					'blubiq'
				),
				'z-index'
			),
			css(
				__( 'On hover', 'blubiq' ),
				'&:hover {\n  transform: translateY(-4px);\n}',
				__( 'Rules that apply when the mouse is over.', 'blubiq' ),
				':hover'
			),
			css(
				__( 'Transition', 'blubiq' ),
				'transition: transform 200ms ease;',
				__(
					'The change of value happens smoothly, not abruptly.',
					'blubiq'
				),
				'transition'
			),
			css(
				__( 'Animation', 'blubiq' ),
				'@keyframes entra {\n  from { opacity: 0; }\n}\n& { animation: entra 400ms ease-out; }',
				__( 'A movement with its steps, to repeat or not.', 'blubiq' ),
				'animation'
			),
			css(
				__( 'Mobile only', 'blubiq' ),
				'@media (max-width: 767px) {\n  & { padding: 12px; }\n}',
				__( 'Rules that apply only on narrow screens.', 'blubiq' ),
				'CSS_media_queries'
			),
			css(
				__( 'Variable', 'blubiq' ),
				'--mio-spazio: 24px;\npadding: var(--mio-spazio);',
				__(
					'A named value, to use several times. The site’s colors are --zz-color-*.',
					'blubiq'
				),
				'Using_CSS_custom_properties'
			),
			css(
				__( 'Children and descendants', 'blubiq' ),
				'& > p { margin: 0; }\n& img { border-radius: 8px; }',
				__(
					'> only direct children, the space all those inside.',
					'blubiq'
				),
				'Child_combinator'
			),
			css(
				__( 'First and last', 'blubiq' ),
				'& li:first-child { … }\n& li:last-child { … }',
				__( 'The first or the last of a group.', 'blubiq' ),
				':first-child'
			),
			css(
				__( 'Comment', 'blubiq' ),
				'/* nota */',
				__( 'A note in the code, ignored by the browser.', 'blubiq' ),
				'Comments'
			),
			css(
				__( 'Important', 'blubiq' ),
				'color: red !important;',
				__( 'Wins over the other rules: use sparingly.', 'blubiq' ),
				'important'
			),
		],
	};
}

function javascript(): CodeGuide {
	return {
		title: __( 'JavaScript guide', 'blubiq' ),
		url: `${ MDN }/JavaScript/Reference`,
		source: 'MDN Web Docs',
		docs: [
			{
				name: __( 'This element (element)', 'blubiq' ),
				code: 'element.classList.add( "pronto" );',
				text: __(
					'In the JavaScript of a blubiq element, element is the element itself in the page; the code runs when the page is ready.',
					'blubiq'
				),
				url: `${ MDN }/API/Element`,
			},
			js(
				__( 'Variable', 'blubiq' ),
				'const nome = "Anna";\nlet conta = 0;',
				__( 'const does not change, let does.', 'blubiq' ),
				'Statements/const'
			),
			js(
				__( 'Function', 'blubiq' ),
				'function saluta( nome ) {\n  return "Ciao " + nome;\n}',
				__( 'A piece of code with a name, to call.', 'blubiq' ),
				'Statements/function'
			),
			js(
				__( 'Arrow function', 'blubiq' ),
				'const doppio = ( n ) => n * 2;',
				__( 'A function written short.', 'blubiq' ),
				'Functions/Arrow_functions'
			),
			js(
				__( 'If… else', 'blubiq' ),
				'if ( conta > 3 ) {\n  …\n} else {\n  …\n}',
				__(
					'Does one thing or the other depending on a condition.',
					'blubiq'
				),
				'Statements/if...else'
			),
			js(
				__( 'Loop over a list', 'blubiq' ),
				'for ( const voce of elenco ) {\n  console.log( voce );\n}',
				__( 'Repeats the code for each item.', 'blubiq' ),
				'Statements/for...of'
			),
			js(
				__( 'List (array)', 'blubiq' ),
				'const colori = [ "rosso", "verde" ];\ncolori.push( "blu" );',
				__( 'Several values in order.', 'blubiq' ),
				'Global_Objects/Array'
			),
			js(
				__( 'Subject', 'blubiq' ),
				'const utente = { nome: "Anna", eta: 30 };\nutente.nome;',
				__( 'Named values.', 'blubiq' ),
				'Global_Objects/Object'
			),
			js(
				__( 'Find an element', 'blubiq' ),
				'const titolo = document.querySelector( ".titolo" );',
				__(
					'The first element of the page with that CSS selector.',
					'blubiq'
				),
				'API/Document/querySelector'
			),
			js(
				__( 'Find all elements', 'blubiq' ),
				'document.querySelectorAll( ".card" ).forEach( ( card ) => { … } );',
				__( 'All the elements with that selector.', 'blubiq' ),
				'API/Document/querySelectorAll'
			),
			js(
				__( 'On click', 'blubiq' ),
				'element.addEventListener( "click", () => {\n  …\n} );',
				__( 'Runs the code when clicked.', 'blubiq' ),
				'API/EventTarget/addEventListener'
			),
			js(
				_x( 'Change the text', 'code docs, infinitive', 'blubiq' ),
				'element.textContent = "Nuovo testo";',
				__( 'Writes plain text in the element.', 'blubiq' ),
				'API/Node/textContent'
			),
			js(
				__( 'Add or remove a class', 'blubiq' ),
				'element.classList.toggle( "aperto" );',
				__( 'add, remove or toggle (adds or removes).', 'blubiq' ),
				'API/Element/classList'
			),
			js(
				__( 'Change a style', 'blubiq' ),
				'element.style.backgroundColor = "red";',
				__( 'A style on this element only.', 'blubiq' ),
				'API/HTMLElement/style'
			),
			js(
				__( 'After a while', 'blubiq' ),
				'setTimeout( () => { … }, 2000 );',
				__( 'Runs the code after the given milliseconds.', 'blubiq' ),
				'API/Window/setTimeout'
			),
			js(
				__( 'Every so often', 'blubiq' ),
				'setInterval( () => { … }, 1000 );',
				__(
					'Repeats the code every given number of milliseconds.',
					'blubiq'
				),
				'API/Window/setInterval'
			),
			js(
				__( 'When it enters the screen', 'blubiq' ),
				'new IntersectionObserver( ( voci ) => { … } ).observe( element );',
				__(
					'Runs the code when the element becomes visible.',
					'blubiq'
				),
				'API/IntersectionObserver'
			),
			js(
				__( 'Request data from a server', 'blubiq' ),
				'const risposta = await fetch( "/wp-json/…" );\nconst dati = await risposta.json();',
				__( 'Reads data without reloading the page.', 'blubiq' ),
				'API/Fetch_API'
			),
			js(
				__( 'Remember a value', 'blubiq' ),
				'localStorage.setItem( "visto", "1" );\nlocalStorage.getItem( "visto" );',
				__( 'A value that stays in the visitor’s browser.', 'blubiq' ),
				'API/Window/localStorage'
			),
			js(
				__( 'Write to the console', 'blubiq' ),
				'console.log( "valore", valore );',
				__( 'To check the code from the browser tools.', 'blubiq' ),
				'API/console/log_static'
			),
			js(
				__( 'Text with values', 'blubiq' ),
				'const frase = `Ciao ${ nome }!`;',
				__(
					'A text with variables inside, between backticks.',
					'blubiq'
				),
				'Template_literals'
			),
			js(
				__( 'Errors', 'blubiq' ),
				'try {\n  …\n} catch ( errore ) {\n  console.error( errore );\n}',
				__( 'Handles an error without stopping the rest.', 'blubiq' ),
				'Statements/try...catch'
			),
			js(
				__( 'Comment', 'blubiq' ),
				'// una riga\n/* più righe */',
				__( 'A note in the code, which is not executed.', 'blubiq' ),
				'Lexical_grammar'
			),
		],
	};
}

function json(): CodeGuide {
	const site = 'https://www.json.org/json-it.html';
	return {
		title: __( 'JSON guide', 'blubiq' ),
		url: site,
		source: 'json.org',
		docs: [
			{
				name: __( 'Subject', 'blubiq' ),
				code: '{ "nome": "Anna", "eta": 30 }',
				text: __(
					'Name and value pairs between braces; names always in double quotes.',
					'blubiq'
				),
				url: site,
			},
			{
				name: __( 'List', 'blubiq' ),
				code: '[ "rosso", "verde", "blu" ]',
				text: __(
					'Values in order between square brackets.',
					'blubiq'
				),
				url: site,
			},
			{
				name: __( 'Text', 'blubiq' ),
				code: '"Ciao \\"mondo\\""',
				text: __(
					'Always in double quotes; \\" for quotes inside.',
					'blubiq'
				),
				url: site,
			},
			{
				name: __( 'Number', 'blubiq' ),
				code: '42  3.14  -1',
				text: __(
					'Without quotes, with a period for decimals.',
					'blubiq'
				),
				url: site,
			},
			{
				name: __( 'True, false, empty', 'blubiq' ),
				code: 'true  false  null',
				text: __( 'In lowercase, without quotes.', 'blubiq' ),
				url: site,
			},
			{
				name: __( 'Commas', 'blubiq' ),
				code: '{ "a": 1, "b": 2 }',
				text: __( 'Between items yes, after the last no.', 'blubiq' ),
				url: site,
			},
			{
				name: __( 'Comments', 'blubiq' ),
				code: '—',
				text: __( 'JSON has no comments.', 'blubiq' ),
				url: site,
			},
		],
	};
}






export function guideFor( language: string ): CodeGuide {
	switch ( language ) {
		case 'css':
			return cssGuide();
		case 'javascript':
			return javascript();
		case 'json':
			return json();
		default:
			return html();
	}
}








export function searchDocs( docs: CodeDoc[], query: string ): CodeDoc[] {
	const fold = ( text: string ) =>
		text.normalize( 'NFD' ).replace( /[̀-ͯ]/g, '' ).toLowerCase();
	const words = fold( query ).split( /\s+/ ).filter( Boolean );
	return words.length
		? docs.filter( ( doc ) => {
				const text = fold(
					`${ doc.name } ${ doc.code } ${ doc.text }`
				);
				return words.every( ( word ) => text.includes( word ) );
			} )
		: docs;
}












import { basicSetup, EditorView } from 'codemirror';
import { keymap, ViewPlugin } from '@codemirror/view';
import { Compartment, type Extension } from '@codemirror/state';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags } from '@lezer/highlight';
import { indentWithTab } from '@codemirror/commands';
import { css } from '@codemirror/lang-css';
import { html } from '@codemirror/lang-html';
import { javascript } from '@codemirror/lang-javascript';
import { json } from '@codemirror/lang-json';
import { isDarkTheme, THEME_EVENT } from '../../ui/theme';

export type Language = 'twig' | 'html' | 'css' | 'javascript' | 'json';

const LANGUAGES = {
	
	twig: () => html(),
	html: () => html(),
	css: () => css(),
	javascript: () => javascript(),
	json: () => json(),
};

 
const SELECTION =
	'color-mix(in srgb, var(--zz-ui-accent, #d0ea63) 28%, transparent)';

 
const CARET = 'var(--zz-ui-accent, #d0ea63)';

 
const darkView = EditorView.theme(
	{
		'&': {
			color: 'var(--zz-ui-text, #f8f8f4)',
			backgroundColor: 'transparent',
		},
		'.cm-content': { caretColor: CARET },
		'.cm-cursor, .cm-dropCursor': { borderLeftColor: CARET },
		'&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection':
			{ backgroundColor: SELECTION },
		'.cm-activeLine': { backgroundColor: 'rgba(255, 255, 255, 0.04)' },
		'.cm-gutters': {
			backgroundColor: 'transparent',
			color: '#8b8f97',
			borderRight: '1px solid rgba(255, 255, 255, 0.08)',
		},
		'.cm-activeLineGutter': {
			backgroundColor: 'rgba(255, 255, 255, 0.06)',
			color: '#d7d9de',
		},
		'&.cm-focused .cm-matchingBracket': {
			backgroundColor: 'rgba(255, 255, 255, 0.14)',
			outline: 'none',
		},
		'&.cm-focused .cm-nonmatchingBracket': {
			backgroundColor: 'rgba(255, 107, 107, 0.25)',
		},
		'.cm-searchMatch': {
			backgroundColor: 'rgba(97, 175, 239, 0.25)',
			outline: '1px solid rgba(97, 175, 239, 0.5)',
		},
		'.cm-searchMatch.cm-searchMatch-selected': {
			backgroundColor: SELECTION,
		},
		'.cm-selectionMatch': { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
		'.cm-foldPlaceholder': {
			backgroundColor: 'rgba(255, 255, 255, 0.08)',
			border: 'none',
			color: '#c8ccd4',
		},
		
		'.cm-tooltip, .cm-panels': {
			backgroundColor: 'var(--zz-ui-raised, #2d3340)',
			color: 'var(--zz-ui-text, #f8f8f4)',
			border: '1px solid rgba(255, 255, 255, 0.1)',
		},
		'.cm-tooltip-autocomplete > ul > li[aria-selected]': {
			backgroundColor: SELECTION,
			color: 'var(--zz-ui-text, #f8f8f4)',
		},
	},
	{ dark: true }
);

 
const darkSyntax = HighlightStyle.define( [
	{ tag: [ tags.keyword, tags.modifier ], color: '#c792ea' },
	{
		tag: [ tags.tagName, tags.deleted, tags.invalid ],
		color: '#f07178',
	},
	{ tag: [ tags.attributeName, tags.propertyName ], color: '#ffcb6b' },
	{
		tag: [ tags.string, tags.attributeValue, tags.inserted ],
		color: '#c3e88d',
	},
	{
		tag: [ tags.number, tags.bool, tags.atom, tags.null ],
		color: '#f78c6c',
	},
	{
		tag: [ tags.typeName, tags.className, tags.namespace ],
		color: '#ffcb6b',
	},
	{
		tag: [ tags.function( tags.variableName ), tags.labelName ],
		color: '#82aaff',
	},
	{ tag: [ tags.definition( tags.variableName ) ], color: '#eeffff' },
	{
		tag: [ tags.operator, tags.operatorKeyword, tags.url, tags.escape ],
		color: '#89ddff',
	},
	{
		tag: [ tags.punctuation, tags.bracket, tags.angleBracket ],
		color: '#a6accd',
	},
	{ tag: [ tags.comment, tags.meta ], color: '#8b8f97', fontStyle: 'italic' },
	{ tag: tags.link, color: '#82aaff', textDecoration: 'underline' },
	{ tag: tags.heading, fontWeight: 'bold', color: '#f07178' },
	{ tag: tags.emphasis, fontStyle: 'italic' },
	{ tag: tags.strong, fontWeight: 'bold' },
	{ tag: tags.strikethrough, textDecoration: 'line-through' },
] );

const dark: Extension = [ darkView, syntaxHighlighting( darkSyntax ) ];

 
const themeSlot = new Compartment();

const currentTheme = (): Extension => ( isDarkTheme() ? dark : [] );

 
const followTheme = ViewPlugin.define( ( view ) => {
	const update = () =>
		view.dispatch( { effects: themeSlot.reconfigure( currentTheme() ) } );
	document.addEventListener( THEME_EVENT, update );
	return {
		destroy: () => document.removeEventListener( THEME_EVENT, update ),
	};
} );

export function createEditor(
	parent: HTMLElement,
	doc: string,
	language: Language,
	label: string,
	onChange: ( value: string ) => void
): EditorView {
	return new EditorView( {
		parent,
		doc,
		extensions: [
			basicSetup,
			
			keymap.of( [ indentWithTab ] ),
			LANGUAGES[ language ](),
			themeSlot.of( currentTheme() ),
			followTheme,
			EditorView.lineWrapping,
			EditorView.contentAttributes.of( { 'aria-label': label } ),
			EditorView.updateListener.of( ( update ) => {
				if ( update.docChanged ) {
					onChange( update.state.doc.toString() );
				}
			} ),
		],
	} );
}


















import { Button } from '@wordpress/components';
import { createElement, useState } from 'react';
import { __ } from '../i18n';

export interface EditWithConfig {
	 
	editorUrl: string;
	 
	defaultTitle: string;
	



	built?: boolean;
	




	icon?: string;
}

interface EditorSelectors {
	getCurrentPostAttribute: ( key: 'status' ) => string;
	getEditedPostAttribute: ( key: 'status' | 'title' ) => string | undefined;
	isEditedPostDirty: () => boolean;
	didPostSaveRequestSucceed: () => boolean;
}

interface EditorActions {
	editPost: ( edits: Record< string, string > ) => void;
	savePost: () => Promise< unknown >;
}

export interface WpEditorGlobals {
	data: {
		select: ( store: 'core/editor' ) => EditorSelectors;
		dispatch: ( store: 'core/editor' ) => EditorActions;
		subscribe: ( listener: () => void ) => unknown;
	};
	plugins?: {
		registerPlugin: (
			name: string,
			settings: { render: () => React.ReactNode }
		) => void;
	};
	editor?: {
		PluginPostStatusInfo?: React.ComponentType< {
			className?: string;
			children?: React.ReactNode;
		} >;
	};
}

declare global {
	interface Window {
		blubiqEditWith?: EditWithConfig;
	}
}

 
export const BUTTON_CLASS = 'zz-edit-with';

 
const TOOLBARS = [ '.editor-header__toolbar', '.edit-post-header-toolbar' ];

const label = () => __( 'Edit with blubiq', 'blubiq' );






export function pendingEdits(
	post: { savedStatus: string; status: string; title: string },
	defaultTitle: string
): Record< string, string > | null {
	const status =
		post.savedStatus === 'auto-draft' ? 'draft' : post.savedStatus;
	const edits: Record< string, string > = {};
	if ( post.status !== status ) {
		edits.status = status;
	}
	if (
		! post.title.trim() &&
		( status === 'draft' || status === 'pending' )
	) {
		edits.title = defaultTitle;
	}
	return Object.keys( edits ).length ? edits : null;
}





export async function openInBlubiq(
	wp: WpEditorGlobals,
	config: EditWithConfig,
	navigate: ( url: string ) => void = ( url ) => window.location.assign( url )
): Promise< boolean > {
	const editor = wp.data.select( 'core/editor' );
	const edits = pendingEdits(
		{
			savedStatus: editor.getCurrentPostAttribute( 'status' ),
			status: editor.getEditedPostAttribute( 'status' ) ?? '',
			title: editor.getEditedPostAttribute( 'title' ) ?? '',
		},
		config.defaultTitle
	);
	if ( edits || editor.isEditedPostDirty() ) {
		const actions = wp.data.dispatch( 'core/editor' );
		if ( edits ) {
			actions.editPost( edits );
		}
		await actions.savePost();
		if ( ! wp.data.select( 'core/editor' ).didPostSaveRequestSucceed() ) {
			return false;
		}
	}
	navigate( config.editorUrl );
	return true;
}





export function placeHeaderButton(
	doc: Document,
	open: () => Promise< boolean >
): HTMLButtonElement | null {
	const toolbar = TOOLBARS.map( ( selector ) =>
		doc.querySelector( selector )
	).find( ( element ) => element !== null );
	if ( ! toolbar ) {
		return null;
	}
	const existing = toolbar.querySelector< HTMLButtonElement >(
		`.${ BUTTON_CLASS }`
	);
	if ( existing ) {
		return existing;
	}
	const button = doc.createElement( 'button' );
	button.type = 'button';
	button.className = `components-button is-compact ${ BUTTON_CLASS }`;
	
	button.setAttribute( 'aria-label', label() );
	const icon = doc.createElement( 'span' );
	
	icon.className = `${ BUTTON_CLASS }__icon`;
	icon.setAttribute( 'aria-hidden', 'true' );
	const text = doc.createElement( 'span' );
	text.className = `${ BUTTON_CLASS }__label`;
	text.textContent = label();
	button.append( icon, text );
	button.addEventListener( 'click', () => {
		button.classList.add( 'is-busy' );
		button.setAttribute( 'aria-disabled', 'true' );
		void open().then( ( opened ) => {
			if ( ! opened ) {
				button.classList.remove( 'is-busy' );
				button.removeAttribute( 'aria-disabled' );
			}
		} );
	} );
	toolbar.append( button );
	return button;
}

 
export const BUILT_CLASS = 'zz-edit-with-built';







const builtCss = ( icon: string ) => `
${ icon ? `.${ BUILT_CLASS } { --zz-brand-submark: url("${ icon }"); }` : '' }
.is-root-container.wp-block-post-content { display: none !important; }
.${ BUILT_CLASS } { box-sizing: border-box; max-width: 640px; margin: 32px auto; padding: 32px; border: 1px solid #e3e7e3; border-radius: 16px; background: #f8f8f4; color: #31264b; text-align: center; font: 16px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
.${ BUILT_CLASS } p { margin: 0 0 20px; }
.${ BUILT_CLASS }__button { display: inline-flex; align-items: center; gap: 10px; min-height: 48px; padding: 0 24px; border: 0; border-radius: 12px; background: #d0ea63; color: #31264b; font: 600 16px/1 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; cursor: pointer; }
.${ BUILT_CLASS }__icon { flex: none; width: 12px; height: 22px; background: currentcolor; -webkit-mask: var(--zz-brand-submark) center / contain no-repeat; mask: var(--zz-brand-submark) center / contain no-repeat; }
.${ BUILT_CLASS }__button:hover { background: #8beaf1; color: #31264b; }
.${ BUILT_CLASS }__button:focus-visible { outline: 2px solid #31264b; outline-offset: 3px; }
.${ BUILT_CLASS }__button[aria-disabled="true"] { opacity: 0.6; cursor: progress; }
`;








export function placeBuiltPanel(
	doc: Document,
	open: () => Promise< boolean >,
	icon = ''
): HTMLElement | null {
	const frame = doc.querySelector< HTMLIFrameElement >(
		'iframe[name="editor-canvas"]'
	);
	const canvas = frame ? frame.contentDocument : doc;
	const title = canvas?.querySelector(
		'.editor-visual-editor__post-title-wrapper, .edit-post-visual-editor__post-title-wrapper'
	);
	if ( ! canvas || ! title ) {
		return null;
	}
	if ( ! canvas.getElementById( `${ BUILT_CLASS }-style` ) ) {
		const style = canvas.createElement( 'style' );
		style.id = `${ BUILT_CLASS }-style`;
		style.textContent = builtCss( icon );
		canvas.head.append( style );
	}
	const existing = canvas.querySelector< HTMLElement >( `.${ BUILT_CLASS }` );
	if ( existing ) {
		return existing;
	}
	const panel = canvas.createElement( 'div' );
	panel.className = BUILT_CLASS;
	const text = canvas.createElement( 'p' );
	text.textContent = __(
		'This page is built with blubiq: here you change the title, the content is edited in the builder.',
		'blubiq'
	);
	const button = canvas.createElement( 'button' );
	button.type = 'button';
	button.className = `${ BUILT_CLASS }__button`;
	const mark = canvas.createElement( 'span' );
	mark.className = `${ BUILT_CLASS }__icon`;
	mark.setAttribute( 'aria-hidden', 'true' );
	button.append( mark, label() );
	button.addEventListener( 'click', () => {
		button.setAttribute( 'aria-disabled', 'true' );
		void open().then( ( opened ) => {
			if ( ! opened ) {
				button.removeAttribute( 'aria-disabled' );
			}
		} );
	} );
	panel.append( text, button );
	title.after( panel );
	return panel;
}

 
function SummaryButton( { open }: { open: () => Promise< boolean > } ) {
	const [ busy, setBusy ] = useState( false );
	return createElement(
		Button,
		{
			variant: 'secondary',
			__next40pxDefaultSize: true,
			isBusy: busy,
			accessibleWhenDisabled: true,
			disabled: busy,
			onClick: () => {
				setBusy( true );
				void open().then( ( opened ) => {
					if ( ! opened ) {
						setBusy( false );
					}
				} );
			},
		},
		label()
	);
}

export function init( wp: WpEditorGlobals, config: EditWithConfig ): void {
	
	let running: Promise< boolean > | null = null;
	const open = (): Promise< boolean > => {
		running ??= openInBlubiq( wp, config )
			.catch( () => false )
			.then( ( opened ) => {
				if ( ! opened ) {
					running = null;
				}
				return opened;
			} );
		return running;
	};

	
	
	let scheduled = false;
	const place = () => {
		scheduled = false;
		placeHeaderButton( document, open );
		if ( config.built ) {
			placeBuiltPanel( document, open, config.icon );
		}
	};
	wp.data.subscribe( () => {
		if ( ! scheduled ) {
			scheduled = true;
			window.requestAnimationFrame( place );
		}
	} );
	place();

	const Info = wp.editor?.PluginPostStatusInfo;
	if ( wp.plugins && Info ) {
		wp.plugins.registerPlugin( 'blubiq-edit-with', {
			render: () =>
				createElement(
					Info,
					{ className: 'zz-edit-with-panel' },
					createElement( SummaryButton, { open } )
				),
		} );
	}
}

if ( typeof window !== 'undefined' && window.blubiqEditWith ) {
	const wp = ( window as unknown as { wp?: WpEditorGlobals } ).wp;
	if ( wp?.data ) {
		init( wp, window.blubiqEditWith );
	}
}

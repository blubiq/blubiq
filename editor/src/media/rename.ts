



























import { __, _n, sprintf } from '../i18n';
import { ArrowLeftRight, Pencil, Undo2, Unlink } from 'lucide-static';
import { setLoading } from '../ui/loading';
import { initTips } from '../admin/tips';
import { zzConfirm } from '../ui/confirm';
import './rename.css';

 
export interface RenameHistory {
	from: string;
	to: string;
	time: number;
	 
	redirect: boolean;
}

 
export interface RenameInfo {
	allowed: boolean;
	 
	reason: string;
	history: RenameHistory[];
	 
	original?: string;
	 
	redirects?: number;
	 
	redirectsUrl?: string;
	 
	canRemove?: boolean;
}

 
export interface EditScreen {
	id: number;
	filename: string;
	title: string;
	info: RenameInfo;
}

 
export interface MediaRenameConfig {
	restRoot: string;
	nonce: string;
	 
	rows?: Record< string, RenameInfo >;
	 
	edit?: EditScreen | null;
}

declare global {
	interface Window {
		blubiqMediaRename?: MediaRenameConfig;
	}
}

 
export interface RenamedAttachment {
	id: number;
	filename: string;
	url: string;
	title?: string;
	blubiqRenamed?: {
		file: string;
		urls: Record< string, string >;
		posts: number;
		 
		redirects: number;
		 
		taken?: boolean;
		 
		restored?: boolean;
		 
		retitled?: boolean;
		 
		removed?: number;
		 
		message?: string;
	};
	blubiqRename?: RenameInfo;
	[ key: string ]: unknown;
}

 
interface AttachmentModel {
	get: ( key: string ) => unknown;
	set: ( data: Record< string, unknown > ) => unknown;
}

 
interface DetailsView {
	model?: AttachmentModel;
	el?: HTMLElement;
	render: () => unknown;
}

interface DetailsPrototype {
	render: ( this: DetailsView, ...args: unknown[] ) => unknown;
	blubiqRename?: boolean;
}

interface MediaGlobals {
	media?: {
		view?: { Attachment?: { Details?: { prototype: DetailsPrototype } } };
	};
	a11y?: { speak?: ( message: string ) => void };
}

const wp = (): MediaGlobals | undefined =>
	( window as unknown as { wp?: MediaGlobals } ).wp;






export function splitName( filename: string ): { base: string; ext: string } {
	const dot = filename.lastIndexOf( '.' );
	return dot > 0
		? { base: filename.slice( 0, dot ), ext: filename.slice( dot + 1 ) }
		: { base: filename, ext: '' };
}








export function swapUrls(
	text: string,
	urls: Record< string, string >
): string {
	const keys = Object.keys( urls ).sort( ( a, b ) => b.length - a.length );
	if ( ! keys.length ) {
		return text;
	}
	const pattern = new RegExp(
		keys
			.map( ( key ) => key.replace( /[.*+?^${}()|[\]\\]/g, '\\$&' ) )
			.join( '|' ),
		'g'
	);
	return text.replace( pattern, ( match ) => urls[ match ] ?? match );
}









async function request(
	config: MediaRenameConfig,
	id: number,
	body: { name: string } | { original: true } | null,
	fallback: string
): Promise< RenamedAttachment > {
	const root = config.restRoot.endsWith( '/' )
		? config.restRoot
		: config.restRoot + '/';
	let response: Response;
	try {
		
		response = await window.fetch(
			`${ root }blubiq/v1/media/${ id }/${
				body ? 'rename' : 'redirects'
			}`,
			{
				method: body ? 'POST' : 'DELETE',
				credentials: 'same-origin',
				headers: {
					'Content-Type': 'application/json',
					'X-WP-Nonce': config.nonce,
				},
				...( body ? { body: JSON.stringify( body ) } : {} ),
			}
		);
	} catch {
		throw new Error(
			__(
				'The server is not responding: check the connection and try again.',
				'blubiq'
			)
		);
	}
	const data = ( await response.json().catch( () => null ) ) as
		( RenamedAttachment & { message?: string } ) | null;
	if ( ! response.ok || ! data || typeof data.id !== 'number' ) {
		throw new Error( data?.message || fallback );
	}
	return data;
}








export function renameFile(
	config: MediaRenameConfig,
	id: number,
	name: string
): Promise< RenamedAttachment > {
	return request(
		config,
		id,
		{ name },
		__( 'I couldn’t rename the file: try again.', 'blubiq' )
	);
}







export function restoreFile(
	config: MediaRenameConfig,
	id: number
): Promise< RenamedAttachment > {
	return request(
		config,
		id,
		{ original: true },
		__( 'I couldn’t restore the original name: try again.', 'blubiq' )
	);
}







export function removeRedirects(
	config: MediaRenameConfig,
	id: number
): Promise< RenamedAttachment > {
	return request(
		config,
		id,
		null,
		__( 'I couldn’t remove the redirects: try again.', 'blubiq' )
	);
}








function pillButton(
	className: string,
	icon: string,
	text: string
): HTMLButtonElement {
	const button = document.createElement( 'button' );
	button.type = 'button';
	button.className = className;
	button.innerHTML = icon;
	button.querySelector( 'svg' )?.setAttribute( 'aria-hidden', 'true' );
	const label = document.createElement( 'span' );
	label.textContent = text;
	button.append( label );
	return button;
}








function iconButton( className: string, icon: string ): HTMLButtonElement {
	const button = document.createElement( 'button' );
	button.type = 'button';
	button.className = `${ className } is-icon`;
	button.innerHTML = icon;
	button.querySelector( 'svg' )?.setAttribute( 'aria-hidden', 'true' );
	return button;
}






function renameButton( filename: string ): HTMLButtonElement {
	const button = pillButton(
		'zz-media-rename-btn',
		Pencil,
		__( 'Rename', 'blubiq' )
	);
	labelButton( button, filename );
	return button;
}







function labelButton( button: HTMLButtonElement, filename: string ): void {
	button.setAttribute(
		'aria-label',
		/* translators: %s: File name, e.g. photo.jpg. */
		sprintf( __( 'Rename the file %s', 'blubiq' ), filename )
	);
}







export function historyText( info: RenameInfo | undefined ): string {
	const last = info?.history?.[ 0 ];
	if ( ! last ) {
		return '';
	}
	return sprintf(
		/* translators: %s: Previous file name, e.g. photo.jpg. */
		__( 'It used to be called %s.', 'blubiq' ),
		last.from
	);
}







function historyNote(
	info: RenameInfo | undefined,
	text: string
): HTMLElement {
	const note = document.createElement( 'p' );
	note.className = 'zz-media-renamed';
	const from = info?.history?.[ 0 ]?.from ?? '';
	const at = from ? text.lastIndexOf( from ) : -1;
	if ( at < 0 ) {
		note.textContent = text;
		return note;
	}
	const name = document.createElement( 'code' );
	name.className = 'zz-media-renamed__from';
	name.textContent = from;
	note.append( text.slice( 0, at ), name, text.slice( at + from.length ) );
	return note;
}








export function canRestore(
	info: RenameInfo | undefined,
	filename: string
): boolean {
	return (
		!! info?.allowed &&
		!! info.original &&
		!! filename &&
		info.original !== filename
	);
}








function redirectBadge( info: RenameInfo, newTab: boolean ): HTMLElement {
	const count = info.redirects ?? 0;
	const detail = sprintf(
		/* translators: %d: Number of old file addresses (including sizes). */
		_n(
			'Redirect active: %d old address leads to this file.',
			'Redirect active: %d old addresses lead to this file.',
			count,
			'blubiq'
		),
		count
	);
	const url = info.redirectsUrl ?? '';
	const badge = document.createElement( url ? 'a' : 'span' );
	badge.className = 'zz-media-redirect-badge';
	badge.innerHTML = ArrowLeftRight;
	badge.querySelector( 'svg' )?.setAttribute( 'aria-hidden', 'true' );
	const text = document.createElement( 'span' );
	text.textContent = __( 'Redirect active', 'blubiq' );
	badge.append( text );
	if ( ! ( badge instanceof HTMLAnchorElement ) ) {
		badge.dataset.zzTip = detail;
		return badge;
	}
	badge.href = url;
	let label =
		detail + ' ' + __( 'Open the list in bqSEO › Redirects.', 'blubiq' );
	if ( newTab ) {
		badge.target = '_blank';
		badge.rel = 'noopener';
		label += ' ' + __( '(Opens in a new tab.)', 'blubiq' );
	}
	badge.dataset.zzTip = label;
	badge.setAttribute( 'aria-label', label );
	
	badge.addEventListener( 'click', ( event ) => event.stopPropagation() );
	return badge;
}






function restoreButton( original: string ): HTMLButtonElement {
	
	const button = iconButton( 'zz-media-restore-btn', Undo2 );
	const label = sprintf(
		/* translators: %s: Original file name, e.g. photo.jpg. */
		__( 'Go back to the original name: %s', 'blubiq' ),
		original
	);
	button.dataset.zzTip = label;
	button.setAttribute( 'aria-label', label );
	return button;
}









function unlinkButton(
	count: number,
	unlink: () => Promise< void >,
	status: HTMLElement
): HTMLButtonElement {
	
	const button = iconButton( 'zz-media-unlink-btn', Unlink );
	const label = __(
		'Remove the redirect: the file’s old addresses will return 404 again.',
		'blubiq'
	);
	button.dataset.zzTip = label;
	button.setAttribute( 'aria-label', label );
	button.addEventListener( 'click', async ( event ) => {
		event.preventDefault();
		event.stopPropagation();
		if ( button.getAttribute( 'aria-busy' ) === 'true' ) {
			return;
		}
		const ok = await zzConfirm( {
			title: __( 'Remove the redirect?', 'blubiq' ),
			text:
				count > 1
					? sprintf(
							/* translators: %d: Number of old file addresses. */
							__(
								'The file’s %d old addresses stop leading here and return 404 again: old links, even from other sites and from Google, break. The file stays as it is.',
								'blubiq'
							),
							count
						)
					: __(
							'The file’s old address stops leading here and returns 404 again: old links, even from other sites and from Google, break. The file stays as it is.',
							'blubiq'
						),
			confirmLabel: __( 'Remove the redirect', 'blubiq' ),
			tone: 'danger',
		} );
		if ( ! ok ) {
			return;
		}
		setLoading( button, true );
		unlink().catch( ( reason: unknown ) => {
			setLoading( button, false );
			status.textContent =
				reason instanceof Error
					? reason.message
					: __(
							'I couldn’t remove the redirects: try again.',
							'blubiq'
						);
			status.classList.add( 'is-error' );
			status.setAttribute( 'role', 'alert' );
			status.hidden = false;
		} );
	} );
	return button;
}

 
interface InfoOptions {
	info: RenameInfo | undefined;
	 
	filename: string;
	 
	restore?: () => Promise< void >;
	 
	unlink?: () => Promise< void >;
	 
	message?: string;
	 
	newTab?: boolean;
	 
	inside?: boolean;
}







function infoBox( anchor: HTMLElement, inside: boolean ): HTMLElement | null {
	const box = inside
		? Array.from( anchor.children ).find( ( child ) =>
				child.classList.contains( 'zz-media-rename-info' )
			)
		: anchor.nextElementSibling;
	return box instanceof HTMLElement &&
		box.classList.contains( 'zz-media-rename-info' )
		? box
		: null;
}









function showInfo( anchor: HTMLElement, options: InfoOptions ): void {
	const { info, filename, restore, unlink, message = '' } = options;
	const inside = !! options.inside;
	let box = infoBox( anchor, inside );
	const text = historyText( info );
	const badge = !! info && ( info.redirects ?? 0 ) > 0;
	const back = !! restore && canRestore( info, filename );
	if ( ! text && ! badge && ! back && ! message ) {
		box?.remove();
		return;
	}
	if ( ! box ) {
		box = document.createElement( 'div' );
		box.className = 'zz-media-rename-info';
		if ( inside ) {
			anchor.append( box );
		} else {
			anchor.after( box );
		}
	}
	box.replaceChildren();
	if ( text ) {
		box.append( historyNote( info, text ) );
	}
	const status = document.createElement( 'p' );
	status.className = 'zz-media-rename-msg';
	status.textContent = message;
	status.hidden = ! message;
	if ( info && ( badge || back ) ) {
		const tools = document.createElement( 'div' );
		tools.className = 'zz-media-rename-tools';
		if ( badge ) {
			tools.append( redirectBadge( info, !! options.newTab ) );
			if ( unlink && info.canRemove ) {
				tools.append(
					unlinkButton( info.redirects ?? 0, unlink, status )
				);
			}
		}
		if ( back && restore && info.original ) {
			const button = restoreButton( info.original );
			button.addEventListener( 'click', ( event ) => {
				event.preventDefault();
				event.stopPropagation();
				if ( button.getAttribute( 'aria-busy' ) === 'true' ) {
					return;
				}
				setLoading( button, true );
				status.hidden = true;
				restore().catch( ( reason: unknown ) => {
					setLoading( button, false );
					status.textContent =
						reason instanceof Error
							? reason.message
							: __(
									'I couldn’t restore the original name: try again.',
									'blubiq'
								);
					status.classList.add( 'is-error' );
					status.setAttribute( 'role', 'alert' );
					status.hidden = false;
				} );
			} );
			tools.append( button );
		}
		box.append( tools );
	}
	box.append( status );
}








function messageOf( data: RenamedAttachment, restored: boolean ): string {
	const done = data.blubiqRenamed;
	return done && ( restored || done.taken ) ? ( done.message ?? '' ) : '';
}







function disableButton( button: HTMLButtonElement, reason: string ): void {
	button.disabled = true;
	button.dataset.zzTip = reason;
	button.setAttribute( 'aria-label', reason );
}

 
let current: HTMLDialogElement | null = null;










export function openRenameDialog(
	filename: string,
	onRename: ( name: string ) => Promise< void >,
	opener?: HTMLElement | null | ( () => HTMLElement | null )
): void {
	if ( current ) {
		return;
	}
	const { base, ext } = splitName( filename );
	const dialog = document.createElement( 'dialog' );
	dialog.className = 'zz-media-rename';
	dialog.setAttribute( 'aria-labelledby', 'zz-media-rename-title' );
	dialog.setAttribute( 'aria-describedby', 'zz-media-rename-intro' );

	const form = document.createElement( 'form' );
	form.className = 'zz-media-rename__form';
	form.noValidate = true;

	const icon = document.createElement( 'div' );
	icon.className = 'zz-media-rename__icon';
	icon.setAttribute( 'aria-hidden', 'true' );
	icon.innerHTML = Pencil;

	const title = document.createElement( 'h2' );
	title.id = 'zz-media-rename-title';
	title.textContent = __( 'Rename the file', 'blubiq' );

	const intro = document.createElement( 'p' );
	intro.id = 'zz-media-rename-intro';
	intro.className = 'zz-media-rename__intro';
	intro.textContent = __(
		'The file and all its sizes change name on the server. Links in the site’s pages update by themselves.',
		'blubiq'
	);

	const label = document.createElement( 'label' );
	label.htmlFor = 'zz-media-rename-name';
	label.className = 'zz-media-rename__label';
	label.textContent = __( 'File name', 'blubiq' );

	const field = document.createElement( 'div' );
	field.className = 'zz-media-rename__field';
	const input = document.createElement( 'input' );
	input.type = 'text';
	input.id = 'zz-media-rename-name';
	input.value = base;
	input.maxLength = 150;
	input.autocomplete = 'off';
	input.spellcheck = false;
	input.setAttribute( 'aria-describedby', 'zz-media-rename-error' );
	field.append( input );
	if ( ext ) {
		const suffix = document.createElement( 'span' );
		suffix.className = 'zz-media-rename__ext';
		suffix.textContent = '.' + ext;
		field.append( suffix );
	}

	const error = document.createElement( 'p' );
	error.id = 'zz-media-rename-error';
	error.className = 'zz-media-rename__error';
	error.setAttribute( 'role', 'alert' );
	error.hidden = true;

	const actions = document.createElement( 'div' );
	actions.className = 'zz-media-rename__actions';
	const cancel = document.createElement( 'button' );
	cancel.type = 'button';
	cancel.className = 'zz-media-rename__button';
	cancel.textContent = __( 'Cancel', 'blubiq' );
	const submit = document.createElement( 'button' );
	submit.type = 'submit';
	submit.className = 'zz-media-rename__button is-primary';
	submit.textContent = __( 'Rename', 'blubiq' );
	actions.append( cancel, submit );

	form.append( icon, title, intro, label, field, error, actions );
	dialog.append( form );
	
	document.body.append( dialog );
	current = dialog;

	let busy = false;
	const showError = ( message: string ) => {
		error.textContent = message;
		error.hidden = ! message;
		input.setAttribute( 'aria-invalid', message ? 'true' : 'false' );
	};
	cancel.addEventListener( 'click', () => {
		if ( ! busy ) {
			dialog.close();
		}
	} );
	dialog.addEventListener( 'cancel', ( event ) => {
		if ( busy ) {
			event.preventDefault();
		}
	} );
	dialog.addEventListener( 'click', ( event ) => {
		if ( event.target === dialog && ! busy ) {
			dialog.close();
		}
	} );
	
	dialog.addEventListener( 'keydown', ( event ) => event.stopPropagation() );
	dialog.addEventListener( 'close', () => {
		dialog.remove();
		current = null;
		const target = typeof opener === 'function' ? opener() : opener;
		target?.focus();
	} );
	input.addEventListener( 'input', () => showError( '' ) );
	form.addEventListener( 'submit', ( event ) => {
		event.preventDefault();
		if ( busy ) {
			return;
		}
		const name = input.value.trim();
		if ( ! name ) {
			showError( __( 'Enter a name for the file.', 'blubiq' ) );
			input.focus();
			return;
		}
		if ( name === base ) {
			dialog.close();
			return;
		}
		busy = true;
		setLoading( submit, true );
		input.readOnly = true;
		cancel.disabled = true;
		onRename( name )
			.then( () => {
				busy = false;
				dialog.close();
			} )
			.catch( ( reason: unknown ) => {
				busy = false;
				setLoading( submit, false );
				input.readOnly = false;
				cancel.disabled = false;
				showError(
					reason instanceof Error
						? reason.message
						: __(
								'I couldn’t rename the file: try again.',
								'blubiq'
							)
				);
				input.focus();
			} );
	} );
	dialog.showModal();
	input.focus();
	input.select();
}






function announce( data: RenamedAttachment ): void {
	wp()?.a11y?.speak?.(
		data.blubiqRenamed?.message ||
			/* translators: %s: New file name. */
			sprintf( __( 'File renamed: %s', 'blubiq' ), data.filename )
	);
}








function swapUrlsIn( root: HTMLElement, urls: Record< string, string > ): void {
	if ( ! Object.keys( urls ).length ) {
		return;
	}
	const attributes = [ 'href', 'src', 'srcset', 'data-clipboard-text' ];
	root.querySelectorAll< HTMLElement >(
		'[href], [src], [srcset], [data-clipboard-text]'
	).forEach( ( el ) => {
		attributes.forEach( ( attr ) => {
			const before = el.getAttribute( attr );
			if ( ! before ) {
				return;
			}
			const after = swapUrls( before, urls );
			if ( after !== before ) {
				el.setAttribute( attr, after );
			}
		} );
	} );
	root.querySelectorAll< HTMLInputElement >(
		'input.urlfield, input[readonly]'
	).forEach( ( input ) => {
		const after = swapUrls( input.value, urls );
		if ( after !== input.value ) {
			input.value = after;
			input.setAttribute( 'value', after );
		}
	} );
}

 
const messages = new Map< number, string >();







function addDetailsButton(
	view: DetailsView,
	config: MediaRenameConfig
): void {
	const { model, el } = view;
	if ( ! model || ! el || model.get( 'uploading' ) ) {
		return;
	}
	const nonces = model.get( 'nonces' ) as { update?: string } | undefined;
	const filename = String( model.get( 'filename' ) ?? '' );
	const id = Number( model.get( 'id' ) );
	const target = el.querySelector< HTMLElement >( '.filename' );
	if (
		! nonces?.update ||
		! filename ||
		! id ||
		! target ||
		target.querySelector( '.zz-media-rename-btn' )
	) {
		return;
	}
	const info = model.get( 'blubiqRename' ) as RenameInfo | undefined;
	const apply = ( data: RenamedAttachment, restored: boolean ) => {
		const { blubiqRenamed, ...attachment } = data;
		messages.set( id, messageOf( data, restored ) );
		model.set( attachment );
		
		if ( el.isConnected ) {
			view.render();
		}
		announce( data );
	};
	const restore = async () => {
		apply( await restoreFile( config, id ), true );
		
		el.querySelector< HTMLElement >( '.zz-media-rename-btn' )?.focus();
	};
	const unlink = async () => {
		apply( await removeRedirects( config, id ), true );
		el.querySelector< HTMLElement >( '.zz-media-rename-btn' )?.focus();
	};
	showInfo( target, {
		info,
		filename,
		restore,
		unlink,
		message: messages.get( id ) ?? '',
		newTab: true,
	} );
	const button = renameButton( filename );
	if ( info && ! info.allowed ) {
		disableButton( button, info.reason );
		target.append( ' ', button );
		return;
	}
	button.addEventListener( 'click', ( event ) => {
		event.preventDefault();
		event.stopPropagation();
		openRenameDialog(
			filename,
			async ( name ) =>
				apply( await renameFile( config, id, name ), false ),
			() =>
				button.isConnected
					? button
					: el.querySelector< HTMLElement >( '.zz-media-rename-btn' )
		);
	} );
	target.append( ' ', button );
}








export function patchMediaViews( config: MediaRenameConfig ): boolean {
	const details = wp()?.media?.view?.Attachment?.Details;
	if ( ! details ) {
		return false;
	}
	const proto = details.prototype;
	if ( proto.blubiqRename ) {
		return true;
	}
	const render = proto.render;
	proto.render = function ( this: DetailsView, ...args: unknown[] ) {
		const out = render.apply( this, args );
		addDetailsButton( this, config );
		return out;
	};
	proto.blubiqRename = true;
	return true;
}







function textOf( holder: HTMLElement, last = false ): Text | null {
	const nodes = Array.from( holder.childNodes );
	if ( last ) {
		nodes.reverse();
	}
	for ( const node of nodes ) {
		if (
			node.nodeType === Node.TEXT_NODE &&
			( node.textContent ?? '' ).trim()
		) {
			return node as Text;
		}
	}
	return null;
}







function rowFilename( holder: HTMLElement ): Text | null {
	return textOf( holder );
}








function retitleRow( row: HTMLElement, title: string ): void {
	const holder =
		row.querySelector< HTMLElement >( '.column-title strong a' ) ??
		row.querySelector< HTMLElement >( '.column-title strong' );
	const text = holder ? textOf( holder, true ) : null;
	if ( ! holder || ! text || ! title ) {
		return;
	}
	const before = ( text.textContent ?? '' ).trim();
	text.textContent = ( text.textContent ?? '' ).replace( before, title );
	const label = holder.getAttribute( 'aria-label' );
	if ( label && before ) {
		holder.setAttribute( 'aria-label', label.replace( before, title ) );
	}
}







export function initListView( config: MediaRenameConfig ): void {
	document
		.querySelectorAll< HTMLTableRowElement >(
			'#the-list > tr[id^="post-"]'
		)
		.forEach( ( row ) => {
			const id = Number( row.id.replace( 'post-', '' ) );
			const holder = row.querySelector< HTMLElement >( 'p.filename' );
			if (
				! id ||
				! holder ||
				! rowFilename( holder ) ||
				! row.querySelector( '.row-actions .edit' ) ||
				holder.querySelector( '.zz-media-rename-btn' )
			) {
				return;
			}
			const name = () =>
				( rowFilename( holder )?.textContent ?? '' ).trim();
			let info = config.rows?.[ String( id ) ];
			const button = renameButton( name() );
			const apply = ( data: RenamedAttachment, restored: boolean ) => {
				const text = rowFilename( holder );
				if ( text ) {
					text.textContent = ' ' + data.filename + ' ';
				}
				labelButton( button, data.filename );
				swapUrlsIn( row, data.blubiqRenamed?.urls ?? {} );
				if ( data.blubiqRenamed?.retitled && data.title ) {
					retitleRow( row, data.title );
				}
				info = data.blubiqRename ?? info;
				render( messageOf( data, restored ) );
				announce( data );
			};
			const restore = async () => {
				apply( await restoreFile( config, id ), true );
				button.focus();
			};
			const unlink = async () => {
				apply( await removeRedirects( config, id ), true );
				button.focus();
			};
			const render = ( message = '' ) =>
				showInfo( holder, {
					info,
					filename: name(),
					restore,
					unlink,
					message,
				} );
			render();
			if ( info && ! info.allowed ) {
				disableButton( button, info.reason );
				holder.append( ' ', button );
				return;
			}
			button.addEventListener( 'click', ( event ) => {
				event.preventDefault();
				openRenameDialog(
					name(),
					async ( value ) =>
						apply( await renameFile( config, id, value ), false ),
					button
				);
			} );
			holder.append( ' ', button );
		} );
}










export function initEditPage( config: MediaRenameConfig ): void {
	const edit = config.edit;
	const box = document.querySelector< HTMLElement >( '.misc-pub-filename' );
	const strong = box?.querySelector< HTMLElement >( 'strong' );
	if (
		! edit?.id ||
		! box ||
		! strong ||
		box.querySelector( '.zz-media-rename-btn' )
	) {
		return;
	}
	const id = edit.id;
	const name = () => ( strong.textContent ?? '' ).trim() || edit.filename;
	let info: RenameInfo | undefined = edit.info;
	let title = edit.title;
	const button = renameButton( name() );
	const apply = ( data: RenamedAttachment, restored: boolean ) => {
		strong.textContent = data.filename;
		labelButton( button, data.filename );
		swapUrlsIn(
			document.getElementById( 'post-body' ) ?? document.body,
			data.blubiqRenamed?.urls ?? {}
		);
		
		document
			.querySelectorAll< HTMLAnchorElement >(
				'.misc-pub-original-image a[href]'
			)
			.forEach( ( link ) => {
				const file = link.href.split( /[?#]/ )[ 0 ].split( '/' ).pop();
				if ( file ) {
					try {
						link.textContent = decodeURIComponent( file );
					} catch {
						link.textContent = file;
					}
				}
			} );
		const field = document.getElementById( 'title' );
		if (
			data.blubiqRenamed?.retitled &&
			typeof data.title === 'string' &&
			field instanceof HTMLInputElement &&
			field.value === title
		) {
			field.value = data.title;
			title = data.title;
		}
		info = data.blubiqRename ?? info;
		render( messageOf( data, restored ) );
		announce( data );
	};
	const restore = async () => {
		apply( await restoreFile( config, id ), true );
		button.focus();
	};
	const unlink = async () => {
		apply( await removeRedirects( config, id ), true );
		button.focus();
	};
	const render = ( message = '' ) =>
		showInfo( box, {
			info,
			filename: name(),
			restore,
			unlink,
			message,
			inside: true,
		} );
	strong.after( ' ', button );
	render();
	if ( info && ! info.allowed ) {
		disableButton( button, info.reason );
		return;
	}
	button.addEventListener( 'click', ( event ) => {
		event.preventDefault();
		openRenameDialog(
			name(),
			async ( value ) =>
				apply( await renameFile( config, id, value ), false ),
			button
		);
	} );
}

const settings = window.blubiqMediaRename;
if ( settings ) {
	
	initTips();
	patchMediaViews( settings );
	const ready = () => {
		
		patchMediaViews( settings );
		initListView( settings );
		initEditPage( settings );
	};
	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', ready );
	} else {
		ready();
	}
}

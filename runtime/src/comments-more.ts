







import {
	load,
	mine,
	MINE,
	RATINGS,
	save,
	text,
	VOTES,
	type AreaContext,
	type Globals,
	type Item,
} from './comments';

const VOTER = 'blubiq-comments-voter';

 
const FALLBACK: Record< string, string > = {
	network: 'Connessione non riuscita: controlla la rete e riprova.',
	generic: 'Non è andata: riprova tra poco.',
	expired: 'La sessione è scaduta: ricarica la pagina e riprova.',
	published: 'Commento pubblicato.',
	pending:
		"Grazie! Il commento è in attesa di moderazione: comparirà dopo l'approvazione.",
	saved: 'Modifica salvata.',
	deleted: 'Commento eliminato.',
	confirmDel: 'Eliminare il commento? Non si può annullare.',
	reported: 'Grazie: la segnalazione arriva ai moderatori.',
	copied: 'Link copiato.',
	loading: 'Caricamento…',
	more: 'Carica altri commenti',
	newOne: '%d nuovo commento',
	newMany: '%d nuovi commenti',
	counter: '%1$d di %2$d caratteri',
	required: 'Scrivi il commento.',
	tooLong: 'Il commento è troppo lungo.',
	consent: "Per commentare devi accettare l'informativa sulla privacy.",
	followed: "Fatto: ti abbiamo scritto per confermare l'iscrizione.",
	following: "Fatto: riceverai un'email per ogni nuovo commento.",
	subscribed:
		"Iscrizione confermata: riceverai un'email per i nuovi commenti.",
	unsubscribed:
		'Iscrizione tolta: non riceverai più email da questa discussione.',
	invalidLink: 'Il link non è più valido.',
	moderated: 'Fatto.',
	pinned: 'Commento fissato in alto: lo vedrai lì ricaricando la pagina.',
	save: 'Salva',
	cancel: 'Annulla',
	editLabel: 'Modifica il commento',
	loginToVote: 'Accedi al sito per votare.',
	searchNone: 'Nessun commento trovato.',
	foundOne: '%d commento trovato',
	foundMany: '%d commenti trovati',
	sinceOne: '%d nuovo commento dalla tua ultima visita',
	sinceMany: '%d nuovi commenti dalla tua ultima visita',
	readMore: 'Leggi tutto',
	readLess: 'Mostra meno',
	closed: 'Discussione chiusa alle risposte.',
	reopened: 'Discussione riaperta.',
};



 
export function message(
	messages: Record< string, string >,
	key: string,
	...values: number[]
): string {
	return text( { ...FALLBACK, ...messages }, key, ...values );
}





export function wrapSelection(
	value: string,
	start: number,
	end: number,
	tag: string
): { value: string; start: number; end: number } {
	const open = `<${ tag }>`;
	const close = `</${ tag }>`;
	const selected = value.slice( start, end );
	return {
		value:
			value.slice( 0, start ) +
			open +
			selected +
			close +
			value.slice( end ),
		start: start + open.length,
		end: start + open.length + selected.length,
	};
}





export function toEditable( html: string ): string {
	const withBreaks = html
		.replace( /<br\s*\/?>\s*/gi, '\n' )
		.replace( /<\/p>\s*<p[^>]*>/gi, '\n\n' )
		.replace( /<\/?p[^>]*>/gi, '' );
	const area = document.createElement( 'textarea' );
	area.innerHTML = withBreaks;
	return area.value.trim();
}





export function endpoint( rest: string, path: string ): string {
	const at = path.indexOf( '?' );
	const route = at < 0 ? path : path.slice( 0, at );
	const url = new URL( rest, window.location.href );
	const current = url.searchParams.get( 'rest_route' );
	if ( current !== null ) {
		url.searchParams.set(
			'rest_route',
			current.replace( /\/$/, '' ) + route
		);
	} else if ( route ) {
		url.pathname = url.pathname.replace( /\/$/, '' ) + route;
	}
	if ( at >= 0 ) {
		new URLSearchParams( path.slice( at + 1 ) ).forEach( ( value, key ) =>
			url.searchParams.set( key, value )
		);
	}
	return url.toString();
}

 
export function collect( form: HTMLFormElement ): Record< string, string > {
	const out: Record< string, string > = {};
	new FormData( form ).forEach( ( value, key ) => {
		if ( typeof value === 'string' ) {
			out[ key ] = value;
		}
	} );
	return out;
}

 
export function voter(): string {
	let id = load< string >( VOTER, '' );
	if ( ! /^[A-Za-z0-9_-]{16,64}$/.test( id ) ) {
		const bytes = new Uint8Array( 16 );
		window.crypto.getRandomValues( bytes );
		id = Array.from( bytes, ( b ) =>
			b.toString( 16 ).padStart( 2, '0' )
		).join( '' );
		save( VOTER, id );
	}
	return id;
}





export function shareHref( base: string, url: string ): string {
	return base + encodeURIComponent( url );
}

 
function fragment( html: string ): DocumentFragment {
	const template = document.createElement( 'template' );
	template.innerHTML = html;
	return template.content;
}



 
export interface Handlers {
	 
	click: ( event: MouseEvent ) => void;
	key: ( event: KeyboardEvent ) => void;
	 
	submit: () => Promise< void >;
	 
	follow: ( followForm: HTMLFormElement ) => Promise< void >;
	 
	search: () => Promise< void >;
	loadPage: ( page: number, replace: boolean ) => Promise< void >;
	 
	openPara: ( para: HTMLElement ) => Promise< void >;
	 
	showNews: () => Promise< void >;
	 
	loadComment: ( id: number ) => void;
}

 
export function attach( ctx: AreaContext ): Handlers {
	const { area, config, globals, fetcher, list, respond, form, home } = ctx;
	const { notice, item, decorate, highlight, paint } = ctx;
	const t = ( key: string, ...values: number[] ) =>
		message( globals.messages, key, ...values );
	const $ = < T extends Element = HTMLElement >( selector: string ) =>
		area.querySelector< T >( selector );
	const live = $( '[data-zz-comments-live]' );
	let loading = false;

	const announce = ( note: string ) => {
		if ( live ) {
			live.textContent = '';
			window.setTimeout( () => ( live.textContent = note ), 50 );
		}
	};

	 
	const request = async (
		path: string,
		method = 'GET',
		body?: unknown
	): Promise< Record< string, unknown > > => {
		const headers: Record< string, string > = {};
		
		if ( body !== undefined && ! ( body instanceof FormData ) ) {
			headers[ 'Content-Type' ] = 'application/json';
		}
		if ( globals.wpNonce ) {
			headers[ 'X-WP-Nonce' ] = globals.wpNonce;
		}
		let response: Response;
		try {
			response = await fetcher( endpoint( config.rest, path ), {
				method,
				headers,
				credentials: 'same-origin',
				body:
					body === undefined || body instanceof FormData
						? ( body as FormData | undefined )
						: JSON.stringify( body ),
			} );
		} catch {
			throw new Error( t( 'network' ) );
		}
		const data = ( await response.json().catch( () => ( {} ) ) ) as Record<
			string,
			unknown
		>;
		if ( ! response.ok ) {
			const error = new Error(
				data.code === 'rest_cookie_invalid_nonce'
					? t( 'expired' )
					: String( data.message ?? t( 'generic' ) )
			) as Error & { errors?: Record< string, string > };
			error.errors = (
				data.data as { errors?: Record< string, string > }
			 )?.errors;
			throw error;
		}
		return data;
	};

	const query = ( params: Record< string, string | number > ) =>
		'?' +
		new URLSearchParams(
			Object.entries( { post: config.post, ...params } ).map(
				( [ k, v ] ) => [ k, String( v ) ]
			)
		).toString();

	const count = ( value: unknown ) => {
		const badge = $( '[data-zz-comments-count]' );
		if ( badge && typeof value === 'number' ) {
			badge.textContent = new Intl.NumberFormat(
				document.documentElement.lang || undefined
			).format( value );
		}
	};

	 
	const insert = ( items: Item[], top: boolean, flat = false ) => {
		const added: HTMLLIElement[] = [];
		items.forEach( ( entry ) => {
			if ( item( entry.id ) ) {
				return;
			}
			const node = fragment( entry.html ).firstElementChild;
			if ( ! ( node instanceof HTMLLIElement ) ) {
				return;
			}
			
			const parent = entry.parent && ! flat ? item( entry.parent ) : null;
			const replies = parent?.querySelector< HTMLOListElement >(
				':scope > [data-zz-comments-replies]'
			);
			if ( parent && Number( parent.dataset.zzDepth ) >= config.depth ) {
				
				
				const thread = new Set( [ parent.dataset.zzComment ] );
				let last: Element = parent;
				let next = parent.nextElementSibling as HTMLElement | null;
				while ( next && thread.has( next.dataset.zzParent ) ) {
					thread.add( next.dataset.zzComment );
					last = next;
					next = next.nextElementSibling as HTMLElement | null;
				}
				last.after( node );
			} else if ( replies ) {
				replies.hidden = false;
				replies.append( node );
			} else if ( top ) {
				list.prepend( node );
			} else {
				list.append( node );
			}
			added.push( node );
		} );
		const empty = $( '[data-zz-comments-empty]' );
		if ( empty && list.children.length ) {
			empty.hidden = true;
		}
		added.forEach( ( node ) => decorate( node.parentElement ?? list ) );
		return added;
	};

	

	const formStatus = ( note: string, error = false ) => {
		const status = form?.querySelector< HTMLElement >(
			'[data-zz-comments-status]'
		);
		if ( status ) {
			status.textContent = note;
			status.hidden = ! note;
			status.classList.toggle( 'is-error', error );
			if ( note ) {
				status.focus();
			}
		}
	};

	const fieldErrors = ( errors: Record< string, string > ) => {
		form?.querySelectorAll< HTMLElement >( '[data-zz-error]' ).forEach(
			( box ) => {
				const note = errors[ box.dataset.zzError ?? '' ] ?? '';
				box.textContent = note;
				box.hidden = ! note;
			}
		);
	};

	const textarea = () =>
		form?.querySelector< HTMLTextAreaElement >(
			'.zz-c-comments__textarea'
		) ?? null;

	 
	const paraText = ( para: HTMLElement ) =>
		Array.from( para.childNodes )
			.filter(
				( node ) =>
					! ( node instanceof HTMLElement ) ||
					! node.matches( '[data-zz-para-btn]' )
			)
			.map( ( node ) => node.textContent ?? '' )
			.join( '' )
			.trim()
			.slice( 0, 80 );

	 
	const setAnchor = ( para: HTMLElement | null ) => {
		const id = para?.dataset.zzPara ?? '';
		let input = form?.querySelector< HTMLInputElement >(
			'input[name="blubiq_anchor"]'
		);
		let note = form?.querySelector< HTMLElement >(
			'[data-zz-anchor-note]'
		);
		if ( ! form || ! para || ! id ) {
			input?.remove();
			note?.remove();
			return;
		}
		if ( ! input ) {
			input = document.createElement( 'input' );
			input.type = 'hidden';
			input.name = 'blubiq_anchor';
			form.append( input );
		}
		input.value = id;
		if ( ! note ) {
			note = document.createElement( 'p' );
			note.className = 'zz-c-comments__anchor-note';
			note.dataset.zzAnchorNote = '';
			form.prepend( note );
		}
		const cancel = document.createElement( 'button' );
		cancel.type = 'button';
		cancel.dataset.zzAnchorCancel = '';
		cancel.textContent = t( 'cancel' );
		note.replaceChildren(
			`${ t( 'paraOn' ) } «${ paraText( para ) }»`,
			cancel
		);
	};

	const replyTo = ( li: HTMLElement | null, name = '' ) => {
		if ( ! respond || ! form ) {
			return;
		}
		if ( li ) {
			
			setAnchor( null );
		}
		const parent = form.querySelector< HTMLInputElement >(
			'[data-zz-parent-field]'
		);
		const replying =
			form.querySelector< HTMLElement >( '[data-zz-replying]' );
		if ( li ) {
			li.insertBefore(
				respond,
				li.querySelector( ':scope > [data-zz-comments-toggle]' ) ??
					li.querySelector( ':scope > [data-zz-comments-replies]' )
			);
		} else if ( home?.parent ) {
			home.parent.insertBefore( respond, home.next );
		}
		
		void ctx.captcha.then( ( captcha ) => captcha?.resetCaptcha( form ) );
		if ( parent ) {
			parent.value = li ? ( li.dataset.zzComment ?? '0' ) : '0';
		}
		if ( replying ) {
			replying.hidden = ! li;
			const target = replying.querySelector( '[data-zz-replying-name]' );
			if ( target ) {
				target.textContent = name;
			}
		}
		if ( li ) {
			textarea()?.focus();
		}
	};

	const counter = () => {
		const field = textarea();
		const box = form?.querySelector< HTMLElement >(
			'[data-zz-comments-counter]'
		);
		if ( ! field || ! box ) {
			return;
		}
		const length = field.value.length;
		box.hidden = length < config.maxLength * 0.8;
		box.textContent = t( 'counter', length, config.maxLength );
		box.classList.toggle( 'is-over', length > config.maxLength );
	};

	

	 
	let chosen: File[] = [];
	const filesInput =
		form?.querySelector< HTMLInputElement >( '[data-zz-files]' );
	const filesList = form?.querySelector< HTMLElement >(
		'[data-zz-files-list]'
	);

	const showChosen = () => {
		if ( ! filesList ) {
			return;
		}
		filesList.hidden = ! chosen.length;
		filesList.replaceChildren(
			...chosen.map( ( file, index ) => {
				const entry = document.createElement( 'li' );
				const drop = document.createElement( 'button' );
				drop.type = 'button';
				drop.dataset.zzFileDrop = String( index );
				drop.textContent = '×';
				drop.setAttribute(
					'aria-label',
					t( 'fileRemove' ).replace( '%s', file.name )
				);
				entry.append( file.name, drop );
				return entry;
			} )
		);
	};

	const chooseFiles = () => {
		if ( ! filesInput ) {
			return;
		}
		const limits = config.attach;
		let error = '';
		for ( const file of Array.from( filesInput.files ?? [] ) ) {
			if ( ! limits || chosen.length >= limits.max ) {
				error = t( 'fileMax', limits?.max ?? 0 );
				break;
			}
			if ( file.type && ! limits.types.includes( file.type ) ) {
				error = t( 'fileType' ).replace( '%s', file.name );
			} else if ( file.size > limits.bytes ) {
				error = t( 'fileBig' ).replace( '%s', file.name );
			} else {
				chosen.push( file );
			}
		}
		filesInput.value = '';
		fieldErrors( error ? { attachments: error } : {} );
		showChosen();
	};

	const captchaToken = async (): Promise< string > => {
		const captcha = globals.captcha;
		const grecaptcha = window.grecaptcha;
		if ( captcha?.provider !== 'recaptcha' || ! grecaptcha ) {
			return '';
		}
		await new Promise< void >( ( resolve ) => grecaptcha.ready( resolve ) );
		return grecaptcha.execute( captcha.siteKey, { action: 'submit' } );
	};

	const submit = async () => {
		if ( ! form ) {
			return;
		}
		const field = textarea();
		const content = field?.value.trim() ?? '';
		fieldErrors( {} );
		if ( content.length < config.minLength ) {
			fieldErrors( { comment: t( 'required' ) } );
			field?.focus();
			return;
		}
		if ( content.length > config.maxLength ) {
			fieldErrors( { comment: t( 'tooLong' ) } );
			field?.focus();
			return;
		}
		const captcha = await ctx.captcha;
		if ( captcha?.missingCaptcha( form ) ) {
			formStatus( t( 'captcha' ), true );
			return;
		}
		const button =
			form.querySelector< HTMLButtonElement >( '[data-zz-submit]' );
		button?.setAttribute( 'disabled', '' );
		form.classList.add( 'is-sending' );
		try {
			
			await captcha?.captchaReady( form );
			const fields = collect( form );
			
			const v2 = captcha ? fields[ captcha.V2_FIELD ] : '';
			const token = v2 || ( await captchaToken() );
			if ( captcha ) {
				delete fields[ captcha.V2_FIELD ];
				delete fields[ captcha.HCAPTCHA_FIELD ];
			}
			if ( token ) {
				fields.blubiq_captcha = token;
			}
			let body: Record< string, string > | FormData = fields;
			if ( chosen.length ) {
				
				body = new FormData();
				Object.entries( fields ).forEach( ( [ key, value ] ) =>
					( body as FormData ).append( key, value )
				);
				chosen.forEach( ( file ) =>
					( body as FormData ).append(
						'blubiq_files[]',
						file,
						file.name
					)
				);
			}
			const result = await request( '', 'POST', body );
			const id = Number( result.id ?? 0 );
			const html = typeof result.html === 'string' ? result.html : '';
			if ( id && html ) {
				if ( result.key ) {
					const all = mine( Date.now() );
					all[ String( id ) ] = {
						key: String( result.key ),
						until: Number( result.until ?? 0 ),
					};
					save( MINE, all );
				}
				replyTo( null );
				const [ node ] = insert(
					[
						{
							id,
							parent: Number( result.parent ?? 0 ),
							depth: 0,
							html,
						},
					],
					config.sort !== 'oldest'
				);
				if ( node ) {
					node.scrollIntoView( { block: 'nearest' } );
					highlight( node );
				}
				count( result.count );
				config.latest = Math.max(
					config.latest,
					Number( result.latest ?? 0 )
				);
			} else {
				replyTo( null );
			}
			if ( field ) {
				field.value = '';
			}
			chosen = [];
			showChosen();
			const painted = result.para as
				{ id: string; count: number } | undefined;
			if ( painted ) {
				paint(
					document.querySelector< HTMLElement >(
						`[data-zz-para="${ painted.id }"]`
					),
					painted.count
				);
			}
			setAnchor( null );
			counter();
			const sel = form.querySelector< HTMLSelectElement >(
				'select[name="blubiq_subscribe"]'
			);
			if ( sel ) {
				sel.value = '';
			}
			formStatus(
				result.status === 'approved' ? t( 'published' ) : t( 'pending' )
			);
		} catch ( error ) {
			const failure = error as Error & {
				errors?: Record< string, string >;
			};
			fieldErrors( failure.errors ?? {} );
			formStatus( failure.message, true );
		} finally {
			
			captcha?.resetCaptcha( form );
			button?.removeAttribute( 'disabled' );
			form.classList.remove( 'is-sending' );
		}
	};

	

	const closeMenus = () => {
		area.querySelectorAll( '.zz-c-comments__menu' ).forEach( ( menu ) =>
			menu.remove()
		);
		area.querySelectorAll(
			':is([data-zz-menu], [data-zz-share])[aria-expanded="true"]'
		).forEach( ( button ) =>
			button.setAttribute( 'aria-expanded', 'false' )
		);
	};

	const commentUrl = ( li: HTMLElement ) =>
		`${ window.location.origin }${ window.location.pathname }#comment-${ li.dataset.zzComment }`;

	 
	const openShare = ( button: HTMLElement, li: HTMLElement ) => {
		const url = commentUrl( li );
		if ( typeof navigator.share === 'function' ) {
			void navigator
				.share( { url, title: document.title } )
				.catch( () => undefined );
			return;
		}
		const open = button.getAttribute( 'aria-expanded' ) === 'true';
		closeMenus();
		const menu = $< HTMLTemplateElement >(
			'template[data-zz-comments-share]'
		)?.content.firstElementChild?.cloneNode( true ) as
			HTMLElement | undefined;
		if ( open || ! menu ) {
			return;
		}
		menu.querySelectorAll< HTMLAnchorElement >(
			'a[data-zz-share-to]'
		).forEach(
			( link ) =>
				( link.href = shareHref(
					link.getAttribute( 'href' ) ?? '',
					url
				) )
		);
		if ( ! navigator.clipboard ) {
			menu.querySelector( '[data-zz-share-to="copy"]' )?.remove();
		}
		button.after( menu );
		button.setAttribute( 'aria-expanded', 'true' );
		menu.querySelector< HTMLElement >( '[data-zz-share-to]' )?.focus();
	};

	const openMenu = ( button: HTMLElement, li: HTMLElement ) => {
		const open = button.getAttribute( 'aria-expanded' ) === 'true';
		closeMenus();
		if ( open ) {
			return;
		}
		const template = $< HTMLTemplateElement >(
			'template[data-zz-comments-menu]'
		);
		const menu = template?.content.firstElementChild?.cloneNode( true ) as
			HTMLElement | undefined;
		if ( ! menu ) {
			return;
		}
		const allowed = ctx.actions( li );
		menu.querySelectorAll< HTMLElement >( '[data-zz-action]' ).forEach(
			( entry ) => {
				if ( ! allowed.includes( entry.dataset.zzAction ?? '' ) ) {
					entry.remove();
				}
			}
		);
		button.after( menu );
		button.setAttribute( 'aria-expanded', 'true' );
		menu.querySelector< HTMLElement >( '[data-zz-action]' )?.focus();
	};

	const replaceBody = ( li: HTMLElement, html: string ) => {
		const node = fragment( html ).firstElementChild;
		const body = node?.querySelector( ':scope > article' );
		const current = li.querySelector( ':scope > article' );
		if ( ! node || ! body || ! current ) {
			return;
		}
		current.replaceWith( body );
		li.className = node.className;
		decorate( li.parentElement ?? li );
	};

	const keyOf = ( li: HTMLElement ) =>
		mine( Date.now() )[ li.dataset.zzComment ?? '' ]?.key ?? '';

	const edit = ( li: HTMLElement ) => {
		const content = li.querySelector< HTMLElement >(
			':scope > article [data-zz-comment-content]'
		);
		if (
			! content ||
			li.querySelector( '.zz-c-comments__editor-inline' )
		) {
			return;
		}
		const editor = document.createElement( 'form' );
		editor.className = 'zz-c-comments__editor-inline';
		const field = document.createElement( 'textarea' );
		field.className = 'zz-form__input';
		field.rows = 4;
		field.maxLength = config.maxLength;
		field.value = toEditable( content.innerHTML );
		field.setAttribute( 'aria-label', t( 'editLabel' ) );
		const actionsRow = document.createElement( 'div' );
		actionsRow.className = 'zz-c-comments__submit';
		const saveButton = document.createElement( 'button' );
		saveButton.className = 'zz-button zz-button--s';
		saveButton.type = 'submit';
		saveButton.textContent = t( 'save' );
		const cancel = document.createElement( 'button' );
		cancel.className = 'zz-button zz-button--ghost zz-button--s';
		cancel.type = 'button';
		cancel.textContent = t( 'cancel' );
		const status = document.createElement( 'p' );
		status.className = 'zz-c-comments__status is-error';
		status.hidden = true;
		status.setAttribute( 'role', 'status' );
		actionsRow.append( saveButton, cancel );
		editor.append( field, actionsRow, status );
		content.hidden = true;
		content.after( editor );
		field.focus();
		const close = () => {
			editor.remove();
			content.hidden = false;
		};
		cancel.addEventListener( 'click', close );
		editor.addEventListener( 'submit', async ( event ) => {
			event.preventDefault();
			saveButton.disabled = true;
			try {
				const result = await request(
					`/${ li.dataset.zzComment }`,
					'PATCH',
					{ content: field.value, key: keyOf( li ) }
				);
				close();
				replaceBody( li, String( result.html ?? '' ) );
				announce(
					result.status === 'pending' ? t( 'pending' ) : t( 'saved' )
				);
			} catch ( error ) {
				status.textContent = ( error as Error ).message;
				status.hidden = false;
			} finally {
				saveButton.disabled = false;
			}
		} );
	};

	const remove = async ( li: HTMLElement ) => {
		// eslint-disable-next-line no-alert -- Conferma semplice prima di un'azione che non si annulla.
		if ( ! window.confirm( t( 'confirmDel' ) ) ) {
			return;
		}
		try {
			const result = await request(
				`/${ li.dataset.zzComment }`,
				'DELETE',
				{
					key: keyOf( li ),
				}
			);
			if ( result.result === 'cleared' && result.html ) {
				replaceBody( li, String( result.html ) );
			} else {
				li.remove();
			}
			count( result.count );
			announce( t( 'deleted' ) );
		} catch ( error ) {
			notice( ( error as Error ).message );
		}
	};

	 
	const dropAttachment = async ( li: HTMLElement, index: string ) => {
		// eslint-disable-next-line no-alert -- Conferma semplice prima di un'azione che non si annulla.
		if ( ! window.confirm( t( 'confirmFile' ) ) ) {
			return;
		}
		try {
			const result = await request(
				`/${ li.dataset.zzComment }/attachments/${ index }`,
				'DELETE'
			);
			replaceBody( li, String( result.html ?? '' ) );
			announce( t( 'fileGone' ) );
		} catch ( error ) {
			notice( ( error as Error ).message );
		}
	};

	const report = ( li: HTMLElement ) => {
		const template = $< HTMLTemplateElement >(
			'template[data-zz-comments-report]'
		);
		const box = template?.content.firstElementChild?.cloneNode( true ) as
			HTMLFormElement | undefined;
		if ( ! box || li.querySelector( '[data-zz-report-form]' ) ) {
			return;
		}
		li.querySelector( ':scope > article' )?.append( box );
		box.querySelector< HTMLInputElement >( 'input' )?.focus();
		box.querySelector( '[data-zz-report-cancel]' )?.addEventListener(
			'click',
			() => box.remove()
		);
		box.addEventListener( 'submit', async ( event ) => {
			event.preventDefault();
			const reason =
				new FormData( box ).get( 'reason' )?.toString() ?? 'other';
			try {
				await request( `/${ li.dataset.zzComment }/report`, 'POST', {
					reason,
					voter: voter(),
				} );
				box.remove();
				announce( t( 'reported' ) );
				notice( t( 'reported' ) );
			} catch ( error ) {
				notice( ( error as Error ).message );
			}
		} );
	};

	const moderate = async ( li: HTMLElement, action: string ) => {
		try {
			const result = await request(
				`/${ li.dataset.zzComment }/moderate`,
				'POST',
				{ action }
			);
			if ( result.status === 'spam' || result.status === 'trash' ) {
				li.remove();
			} else if ( result.html ) {
				replaceBody( li, String( result.html ) );
			}
			count( result.count );
			announce(
				{
					pin: t( 'pinned' ),
					close: t( 'closed' ),
					reopen: t( 'reopened' ),
				}[ action ] ?? t( 'moderated' )
			);
		} catch ( error ) {
			notice( ( error as Error ).message );
		}
	};

	const vote = async ( button: HTMLButtonElement, li: HTMLElement ) => {
		const id = li.dataset.zzComment ?? '';
		const votes = load< Record< string, number > >( VOTES, {} );
		const wanted = Number( button.dataset.zzVote );
		const value = votes[ id ] === wanted ? 0 : wanted;
		button.disabled = true;
		try {
			const result = await request( `/${ id }/vote`, 'POST', {
				value,
				voter: voter(),
			} );
			const up = li.querySelector(
				':scope > article [data-zz-votes-up]'
			);
			const down = li.querySelector(
				':scope > article [data-zz-votes-down]'
			);
			if ( up ) {
				up.textContent = String( result.up ?? 0 );
			}
			if ( down ) {
				down.textContent = String( result.down ?? 0 );
			}
			if ( value ) {
				votes[ id ] = value;
			} else {
				delete votes[ id ];
			}
			save( VOTES, votes );
			decorate( li.parentElement ?? li );
		} catch ( error ) {
			notice( ( error as Error ).message );
		} finally {
			button.disabled = false;
		}
	};

	

	const moreLink = () => $< HTMLAnchorElement >( '[data-zz-comments-more]' );

	const loadPage = async ( page: number, replace: boolean ) => {
		if ( loading ) {
			return;
		}
		loading = true;
		const more = moreLink();
		if ( more ) {
			more.textContent = t( 'loading' );
		}
		try {
			const result = await request(
				query( {
					page,
					sort: config.sort,
					...( config.perPage ? { perPage: config.perPage } : {} ),
				} )
			);
			if ( replace ) {
				list.replaceChildren();
			}
			insert( ( result.items as Item[] ) ?? [], false );
			config.page = Number( result.page ?? page );
			config.pages = Number( result.pages ?? config.page );
			config.latest = Math.max(
				config.latest,
				Number( result.latest ?? 0 )
			);
			count( result.count );
		} catch ( error ) {
			notice( ( error as Error ).message );
		} finally {
			loading = false;
			const link = moreLink();
			const wrap = link?.closest< HTMLElement >( 'p' );
			if ( link && wrap ) {
				link.textContent = t( 'more' );
				wrap.hidden = config.page >= config.pages;
				
				if ( ctx.scroller && ! wrap.hidden ) {
					ctx.scroller.unobserve( wrap );
					ctx.scroller.observe( wrap );
				}
			}
		}
	};

	

	const searchForm = $< HTMLFormElement >( '[data-zz-comments-search]' );
	const searchToggle = $< HTMLButtonElement >( '[data-zz-search-toggle]' );
	const searchClear = searchForm?.querySelector< HTMLButtonElement >(
		'[data-zz-search-clear]'
	);

	const search = async () => {
		if ( ! searchForm ) {
			return;
		}
		const q = String( new FormData( searchForm ).get( 'q' ) ?? '' ).trim();
		if ( q.length < 2 ) {
			return;
		}
		try {
			const result = await request( query( { search: q } ) );
			const items = ( result.items as Item[] ) ?? [];
			ctx.searching = true;
			list.replaceChildren();
			insert( items, false, true );
			const wrap = moreLink()?.closest< HTMLElement >( 'p' );
			if ( wrap ) {
				wrap.hidden = true;
			}
			if ( searchClear ) {
				searchClear.hidden = false;
			}
			const found = items.length;
			notice(
				found
					? t( found === 1 ? 'foundOne' : 'foundMany', found )
					: t( 'searchNone' )
			);
		} catch ( error ) {
			notice( ( error as Error ).message );
		}
	};

	const endSearch = () => {
		ctx.searching = false;
		$( '[data-zz-para-bar]' )?.remove();
		searchForm?.reset();
		if ( searchClear ) {
			searchClear.hidden = true;
		}
		notice( '' );
		void loadPage( 1, true );
	};

	const toggleSearch = () => {
		if ( ! searchForm || ! searchToggle ) {
			return;
		}
		const open = searchForm.hidden;
		searchForm.hidden = ! open;
		searchToggle.setAttribute( 'aria-expanded', String( open ) );
		if ( open ) {
			searchForm.querySelector< HTMLInputElement >( 'input' )?.focus();
		} else if ( ctx.searching ) {
			endSearch();
		}
	};

	

	const openPara = async ( para: HTMLElement ) => {
		const inline = config.inline;
		if ( ! inline ) {
			return;
		}
		const total = Number( para.dataset.zzCount ?? 0 );
		if ( inline.canComment ) {
			setAnchor( para );
		} else if ( ! total ) {
			notice( t( 'paraLogin' ) );
		}
		if ( total ) {
			try {
				const result = await request(
					query( { anchor: para.dataset.zzPara ?? '' } )
				);
				ctx.searching = true;
				$( '[data-zz-para-bar]' )?.remove();
				list.replaceChildren();
				insert( ( result.items as Item[] ) ?? [], false, true );
				const wrap = moreLink()?.closest< HTMLElement >( 'p' );
				if ( wrap ) {
					wrap.hidden = true;
				}
				const bar = document.createElement( 'p' );
				const all = document.createElement( 'button' );
				all.type = 'button';
				all.dataset.zzParaAll = '';
				all.textContent = t( 'paraAll' );
				bar.className = 'zz-c-comments__para-bar';
				bar.dataset.zzParaBar = '';
				bar.append(
					`${ t( 'paraShowing' ) }: «${ paraText( para ) }»`,
					all
				);
				list.before( bar );
				bar.scrollIntoView( { block: 'nearest' } );
			} catch ( error ) {
				notice( ( error as Error ).message );
			}
		} else {
			( respond ?? area ).scrollIntoView( { block: 'center' } );
			textarea()?.focus();
		}
	};

	const sortBy = ( link: HTMLAnchorElement ) => {
		config.sort = link.dataset.zzSort ?? config.sort;
		area.querySelectorAll( '[data-zz-sort]' ).forEach( ( other ) =>
			other.toggleAttribute( 'aria-current', other === link )
		);
		if ( respond && list.contains( respond ) ) {
			replyTo( null );
		}
		if ( ctx.searching ) {
			endSearch();
		} else {
			void loadPage( 1, true );
		}
	};

	const newButton = $< HTMLButtonElement >( '[data-zz-comments-new]' );
	const showNews = async () => {
		try {
			const result = await request(
				`/news${ query( { after: config.latest } ) }`
			);
			const total = Number( result.count ?? 0 );
			if ( newButton && total > 0 ) {
				newButton.textContent =
					total === 1 ? t( 'newOne', total ) : t( 'newMany', total );
				newButton.hidden = false;
			}
		} catch {
			
		}
	};

	const loadNews = async () => {
		try {
			const result = await request( query( { after: config.latest } ) );
			const items = ( result.items as Item[] ) ?? [];
			const added = insert( items, config.sort !== 'oldest' );
			config.latest = Math.max(
				config.latest,
				Number( result.latest ?? 0 ),
				...items.map( ( entry ) => entry.id )
			);
			count( result.count );
			if ( newButton ) {
				newButton.hidden = true;
			}
			added.forEach( highlight );
		} catch ( error ) {
			notice( ( error as Error ).message );
		}
	};

	const loadComment = ( id: number ) => {
		void request( query( { comment: id } ) )
			.then( ( result ) => {
				insert( ( result.items as Item[] ) ?? [], true );
				const found = item( id );
				if ( found ) {
					found.scrollIntoView( { block: 'center' } );
					highlight( found );
				}
			} )
			.catch( () => undefined );
	};

	const follow = async ( followForm: HTMLFormElement ) => {
		const status = followForm.querySelector< HTMLElement >(
			'[data-zz-follow-status]'
		);
		try {
			const result = await request( '/subscriptions', 'POST', {
				post: config.post,
				email: String(
					new FormData( followForm ).get( 'email' ) ?? ''
				),
			} );
			if ( status ) {
				status.textContent =
					result.status === 'pending'
						? t( 'followed' )
						: t( 'following' );
				status.classList.remove( 'is-error' );
			}
		} catch ( error ) {
			if ( status ) {
				status.textContent = ( error as Error ).message;
				status.classList.add( 'is-error' );
			}
		}
		if ( status ) {
			status.hidden = false;
		}
	};

	

	 
	const click = ( event: MouseEvent ) => {
		const target = event.target as HTMLElement;
		const li = target.closest< HTMLLIElement >( '[data-zz-comment]' );
		const replyLink =
			target.closest< HTMLAnchorElement >( '[data-zz-reply]' );
		if ( replyLink && li && respond ) {
			event.preventDefault();
			replyTo( li, replyLink.dataset.zzReplyName ?? '' );
			return;
		}
		if ( target.closest( '[data-zz-reply-cancel]' ) ) {
			event.preventDefault();
			replyTo( null );
			return;
		}
		if ( target.closest( '[data-zz-anchor-cancel]' ) ) {
			setAnchor( null );
			return;
		}
		if ( target.closest( '[data-zz-para-all]' ) ) {
			endSearch();
			return;
		}
		if ( target.closest( '[data-zz-search-toggle]' ) ) {
			toggleSearch();
			return;
		}
		if ( target.closest( '[data-zz-search-clear]' ) ) {
			endSearch();
			return;
		}
		const drop = target.closest< HTMLElement >( '[data-zz-file-drop]' );
		if ( drop ) {
			chosen.splice( Number( drop.dataset.zzFileDrop ), 1 );
			showChosen();
			return;
		}
		const unattach = target.closest< HTMLElement >(
			'[data-zz-attachment-remove]'
		);
		if ( unattach && li ) {
			void dropAttachment(
				li,
				unattach.dataset.zzAttachmentRemove ?? '0'
			);
			return;
		}
		const voteButton =
			target.closest< HTMLButtonElement >( '[data-zz-vote]' );
		if ( voteButton && li ) {
			void vote( voteButton, li );
			return;
		}
		const menuButton = target.closest< HTMLElement >( '[data-zz-menu]' );
		if ( menuButton && li ) {
			openMenu( menuButton, li );
			return;
		}
		const action = target.closest< HTMLElement >( '[data-zz-action]' );
		if ( action && li ) {
			closeMenus();
			const name = action.dataset.zzAction ?? '';
			if ( name === 'edit' ) {
				edit( li );
			} else if ( name === 'delete' ) {
				void remove( li );
			} else if ( name === 'report' ) {
				report( li );
			} else {
				void moderate( li, name );
			}
			return;
		}
		const share = target.closest< HTMLElement >( '[data-zz-share]' );
		if ( share && li ) {
			openShare( share, li );
			return;
		}
		const shareTo = target.closest< HTMLElement >( '[data-zz-share-to]' );
		if ( shareTo && li ) {
			if ( shareTo.dataset.zzShareTo === 'copy' ) {
				void navigator.clipboard
					?.writeText( commentUrl( li ) )
					.then( () => announce( t( 'copied' ) ) );
			}
			
			window.setTimeout( closeMenus );
			return;
		}
		const sort = target.closest< HTMLAnchorElement >( '[data-zz-sort]' );
		if ( sort ) {
			event.preventDefault();
			sortBy( sort );
			return;
		}
		if ( target.closest( '[data-zz-comments-more]' ) ) {
			event.preventDefault();
			void loadPage( config.page + 1, false );
			return;
		}
		if ( target.closest( '[data-zz-comments-new]' ) ) {
			void loadNews();
			return;
		}
		const format = target.closest< HTMLElement >( '[data-zz-format]' );
		const field = textarea();
		if ( format && field ) {
			const next = wrapSelection(
				field.value,
				field.selectionStart,
				field.selectionEnd,
				format.dataset.zzFormat ?? 'strong'
			);
			field.value = next.value;
			field.focus();
			field.setSelectionRange( next.start, next.end );
			counter();
			return;
		}
		if ( ! target.closest( '.zz-c-comments__menu' ) ) {
			closeMenus();
		}
	};

	const key = ( event: KeyboardEvent ) => {
		if ( event.key === 'Escape' ) {
			const open = area.querySelector< HTMLElement >(
				':is([data-zz-menu], [data-zz-share])[aria-expanded="true"]'
			);
			closeMenus();
			open?.focus();
		}
	};

	if ( form ) {
		form.addEventListener( 'input', counter );
		ctx.cleanups.push( () => form.removeEventListener( 'input', counter ) );
	}
	if ( filesInput ) {
		filesInput.addEventListener( 'change', chooseFiles );
		ctx.cleanups.push( () =>
			filesInput.removeEventListener( 'change', chooseFiles )
		);
		
		if ( filesInput.files?.length ) {
			chooseFiles();
		}
	}

	return {
		click,
		key,
		submit,
		follow,
		search,
		loadPage,
		openPara,
		showNews,
		loadComment,
	};
}








export async function rate(
	box: HTMLElement,
	post: number,
	wanted: number,
	globals: Globals,
	fetcher: typeof fetch,
	show: ( value: number, average: number ) => void
): Promise< void > {
	const rest = box.dataset.zzRest ?? '';
	if ( ! rest || box.classList.contains( 'is-sending' ) ) {
		return;
	}
	const summary = box.querySelector< HTMLElement >(
		'[data-zz-rating-summary]'
	);
	const ratings = load< Record< string, number > >( RATINGS, {} );
	const value = ratings[ String( post ) ] === wanted ? 0 : wanted;
	const headers: Record< string, string > = {
		'Content-Type': 'application/json',
	};
	if ( globals.wpNonce ) {
		headers[ 'X-WP-Nonce' ] = globals.wpNonce;
	}
	box.classList.add( 'is-sending' );
	try {
		const response = await fetcher( rest, {
			method: 'POST',
			headers,
			credentials: 'same-origin',
			body: JSON.stringify( { post, value, voter: voter() } ),
		} );
		const data = ( await response.json().catch( () => ( {} ) ) ) as Record<
			string,
			unknown
		>;
		if ( ! response.ok ) {
			throw new Error(
				String( data.message ?? message( globals.messages, 'generic' ) )
			);
		}
		if ( value ) {
			ratings[ String( post ) ] = value;
		} else {
			delete ratings[ String( post ) ];
		}
		save( RATINGS, ratings );
		show( value, Number( data.average ?? 0 ) );
		if ( summary ) {
			summary.textContent = String( data.text ?? '' );
		}
	} catch ( error ) {
		if ( summary ) {
			summary.textContent =
				error instanceof TypeError
					? message( globals.messages, 'network' )
					: ( error as Error ).message;
		}
	} finally {
		box.classList.remove( 'is-sending' );
	}
}
